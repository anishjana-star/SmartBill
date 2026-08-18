'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function createFund(name: string) {
  const fund = await prisma.fund.create({
    data: { name },
  });
  
  // Create an initial month record
  const now = new Date();
  await prisma.monthRecord.create({
    data: {
      fundId: fund.id,
      name: `${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`,
      startDate: new Date(now.getFullYear(), now.getMonth(), 1),
      endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    }
  });

  revalidatePath('/');
  return fund;
}

export async function getFunds() {
  return prisma.fund.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function getFundDetails(id: string) {
  return prisma.fund.findUnique({
    where: { id },
    include: {
      people: true,
      months: { orderBy: { startDate: 'desc' } },
    }
  });
}

export async function updateFund(id: string, name: string) {
  const fund = await prisma.fund.update({
    where: { id },
    data: { name },
  });
  revalidatePath('/');
  return fund;
}

export async function deleteFund(id: string) {
  await prisma.$transaction(async (tx) => {
    // 1. Delete ReminderLogs linked to FundBills of this fund
    const fundBills = await tx.fundBill.findMany({ where: { fundId: id }, select: { id: true } });
    const fundBillIds = fundBills.map(b => b.id);
    if (fundBillIds.length > 0) {
      await tx.reminderLog.deleteMany({ where: { fundBillId: { in: fundBillIds } } });
    }

    // 2. Delete FundBills
    await tx.fundBill.deleteMany({ where: { fundId: id } });

    // 3. Delete ExpenseParticipants (linked via Expense → fund)
    const expenses = await tx.expense.findMany({ where: { fundId: id }, select: { id: true } });
    const expenseIds = expenses.map(e => e.id);
    if (expenseIds.length > 0) {
      await tx.expenseParticipant.deleteMany({ where: { expenseId: { in: expenseIds } } });
    }

    // 4. Delete Expenses
    await tx.expense.deleteMany({ where: { fundId: id } });

    // 5. Delete Contributions
    await tx.contribution.deleteMany({ where: { fundId: id } });

    // 6. Delete FundMembers (Person table)
    await tx.fundMember.deleteMany({ where: { fundId: id } });

    // 7. Delete MonthRecords
    await tx.monthRecord.deleteMany({ where: { fundId: id } });

    // 8. Finally delete the Fund
    await tx.fund.delete({ where: { id } });
  });

  revalidatePath('/');
}
