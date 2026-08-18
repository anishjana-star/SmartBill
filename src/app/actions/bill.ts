'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { sendEmail } from '@/lib/email';

export async function generateBill(fundId: string, memberId: string, amount: number, dueDate: Date) {
  const fund = await prisma.fund.findUnique({ where: { id: fundId } });
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  
  if (!fund || !member) throw new Error("Fund or Member not found");

  const bill = await prisma.fundBill.create({
    data: {
      fundId,
      memberId,
      amount,
      billDate: new Date(),
      dueDate,
      status: 'PENDING',
    }
  });

  if (member.email) {
    const formattedAmount = (amount / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
    const emailResult = await sendEmail({
      to: member.email,
      subject: `New Bill Generated for ${fund.name}`,
      html: `
        <h2>New Bill Notification</h2>
        <p>Dear ${member.name},</p>
        <p>A new bill has been generated for you in the fund <strong>${fund.name}</strong>.</p>
        <ul>
          <li><strong>Amount:</strong> ${formattedAmount}</li>
          <li><strong>Due Date:</strong> ${dueDate.toLocaleDateString()}</li>
          <li><strong>Bill Reference:</strong> ${bill.id}</li>
        </ul>
        <p>Please log in to SmartBill to view and pay your bill.</p>
        <p>Thank you!</p>
      `
    });

    await prisma.reminderLog.create({
      data: {
        memberId,
        fundBillId: bill.id,
        notificationType: 'BILL_GENERATED',
        recipientEmail: member.email,
        status: emailResult.success ? 'SUCCESS' : 'FAILED',
        errorMessage: emailResult.error || null,
      }
    });
  }

  revalidatePath(`/fund/${fundId}`);
  return bill;
}

export async function markBillPaid(billId: string, fundId: string) {
  const bill = await prisma.fundBill.update({
    where: { id: billId },
    data: {
      status: 'PAID',
      paymentDate: new Date(),
    },
    include: {
      member: true,
      fund: true,
    }
  });

  if (bill.member.email) {
    const formattedAmount = (bill.amount / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
    const emailResult = await sendEmail({
      to: bill.member.email,
      subject: `Payment Confirmed: ${bill.fund.name}`,
      html: `
        <h2>Payment Confirmed</h2>
        <p>Dear ${bill.member.name},</p>
        <p>We have received your payment of <strong>${formattedAmount}</strong> for your bill in <strong>${bill.fund.name}</strong>.</p>
        <p><strong>Payment Date:</strong> ${bill.paymentDate?.toLocaleDateString()}</p>
        <p><strong>Bill Reference:</strong> ${bill.id}</p>
        <p>Thank you for clearing your dues!</p>
      `
    });

    await prisma.reminderLog.create({
      data: {
        memberId: bill.memberId,
        fundBillId: bill.id,
        notificationType: 'PAYMENT_CLEARED',
        recipientEmail: bill.member.email,
        status: emailResult.success ? 'SUCCESS' : 'FAILED',
        errorMessage: emailResult.error || null,
      }
    });
  }

  revalidatePath(`/fund/${fundId}`);
  return bill;
}
