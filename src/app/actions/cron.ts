'use server';

import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';

export async function processReminders() {
  const now = new Date();
  
  // Find unpaid bills past due date
  const overdueBills = await prisma.fundBill.findMany({
    where: {
      status: 'PENDING',
      dueDate: { lt: now }
    },
    include: {
      member: true,
      fund: true,
      reminders: {
        where: { notificationType: 'REMINDER' },
        orderBy: { sentAt: 'desc' },
        take: 1
      }
    }
  });

  const results = [];

  for (const bill of overdueBills) {
    if (!bill.member.email) continue;

    // Check if we already sent a reminder recently (e.g. in the last 3 days)
    const lastReminder = bill.reminders[0];
    if (lastReminder) {
      const daysSinceLastReminder = (now.getTime() - lastReminder.sentAt.getTime()) / (1000 * 3600 * 24);
      if (daysSinceLastReminder < 3) {
        continue; // Skip, sent recently
      }
    }

    const formattedAmount = (bill.amount / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
    const daysOverdue = Math.floor((now.getTime() - bill.dueDate.getTime()) / (1000 * 3600 * 24));

    const emailResult = await sendEmail({
      to: bill.member.email,
      subject: `URGENT: Overdue Bill for ${bill.fund.name}`,
      html: `
        <h2>Overdue Bill Reminder</h2>
        <p>Dear ${bill.member.name},</p>
        <p>This is a reminder that your bill in <strong>${bill.fund.name}</strong> is currently <strong>${daysOverdue} days overdue</strong>.</p>
        <ul>
          <li><strong>Outstanding Amount:</strong> ${formattedAmount}</li>
          <li><strong>Original Bill Date:</strong> ${bill.billDate.toLocaleDateString()}</li>
          <li><strong>Due Date:</strong> ${bill.dueDate.toLocaleDateString()}</li>
          <li><strong>Bill Reference:</strong> ${bill.id}</li>
        </ul>
        <p>Please clear your dues as soon as possible.</p>
        <p>Thank you.</p>
      `
    });

    const log = await prisma.reminderLog.create({
      data: {
        memberId: bill.memberId,
        fundBillId: bill.id,
        notificationType: 'REMINDER',
        recipientEmail: bill.member.email,
        status: emailResult.success ? 'SUCCESS' : 'FAILED',
        errorMessage: emailResult.error || null,
      }
    });

    results.push(log);
  }

  return { processed: results.length, details: results };
}
