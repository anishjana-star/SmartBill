'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { calculateSplit, ParticipantInput } from '@/lib/calculations';

export async function addExpense(data: {
  fundId: string;
  title: string;
  amount: number; // in paise
  paidById: string;
  participants: ParticipantInput[];
  notes?: string;
}) {
  const { allocations, totalAllocated } = calculateSplit(data.amount, data.participants);

  if (totalAllocated !== data.amount) {
    throw new Error('Calculation error: allocated amount does not match total amount.');
  }

  const result = await prisma.$transaction(async (tx) => {
    // 0. Find or create current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const monthName = now.toLocaleString('default', { month: 'long', year: 'numeric' });

    let currentMonth = await tx.monthRecord.findFirst({
      where: {
        fundId: data.fundId,
        startDate: startOfMonth,
      }
    });

    if (!currentMonth) {
      currentMonth = await tx.monthRecord.create({
        data: {
          fundId: data.fundId,
          name: monthName,
          startDate: startOfMonth,
          endDate: endOfMonth,
        }
      });
    }

    // 1. Create the expense
    const expense = await tx.expense.create({
      data: {
        fundId: data.fundId,
        monthId: currentMonth.id,
        title: data.title,
        amount: data.amount,
        paidById: data.paidById,
        notes: data.notes,
        participants: {
          create: allocations.map(a => ({
            personId: a.personId,
            shareWeight: a.share,
            amount: a.amount,
          }))
        }
      },
      include: {
        participants: true,
      }
    });

    // 2. Update the payer's totalPaid
    await tx.fundMember.update({
      where: { id: data.paidById },
      data: {
        totalPaid: {
          increment: data.amount
        }
      }
    });

    // 3. Update each participant's totalAllocated
    for (const alloc of allocations) {
      await tx.fundMember.update({
        where: { id: alloc.personId },
        data: {
          totalAllocated: {
            increment: alloc.amount
          }
        }
      });
    }

    // 4. Create Audit Log
    await tx.auditLog.create({
      data: {
        entityType: 'Expense',
        entityId: expense.id,
        action: 'CREATE',
        changes: JSON.stringify({ amount: data.amount, allocations }) // JSON as string for SQLite
      }
    });

    return expense;
  });

  revalidatePath(`/fund/${data.fundId}`);
  return result;
}

export async function voidExpense(expenseId: string, fundId: string) {
  await prisma.$transaction(async (tx) => {
    const expense = await tx.expense.findUnique({
      where: { id: expenseId },
      include: { participants: true }
    });

    if (!expense || expense.isVoided) {
      throw new Error("Expense not found or already voided");
    }

    // 1. Mark as voided
    await tx.expense.update({
      where: { id: expenseId },
      data: { isVoided: true }
    });

    // 2. Revert payer's totalPaid
    await tx.fundMember.update({
      where: { id: expense.paidById },
      data: {
        totalPaid: { decrement: expense.amount }
      }
    });

    // 3. Revert participants' totalAllocated
    for (const p of expense.participants) {
      await tx.fundMember.update({
        where: { id: p.personId },
        data: {
          totalAllocated: { decrement: p.amount }
        }
      });
    }

    // 4. Audit Log
    await tx.auditLog.create({
      data: {
        entityType: 'Expense',
        entityId: expense.id,
        action: 'VOID',
        changes: JSON.stringify({ previousAmount: expense.amount })
      }
    });
  });

  revalidatePath(`/fund/${fundId}`);
}

export async function addContribution(fundId: string, personId: string, amount: number, notes?: string) {
  const result = await prisma.$transaction(async (tx) => {
    const contribution = await tx.contribution.create({
      data: {
        fundId,
        personId,
        amount, // in paise
        type: 'CONTRIBUTION',
        notes
      }
    });

    await tx.fundMember.update({
      where: { id: personId },
      data: {
        totalPaid: { increment: amount }
      }
    });

    await tx.auditLog.create({
      data: {
        entityType: 'Contribution',
        entityId: contribution.id,
        action: 'CREATE',
        changes: JSON.stringify({ amount, personId })
      }
    });

    return contribution;
  });

  revalidatePath(`/fund/${fundId}`);
  return result;
}

export async function editExpense(expenseId: string, data: {
  fundId: string;
  title: string;
  amount: number; // in paise
  paidById: string;
  participants: ParticipantInput[];
  notes?: string;
}) {
  const { allocations, totalAllocated } = calculateSplit(data.amount, data.participants);

  if (totalAllocated !== data.amount) {
    throw new Error('Calculation error: allocated amount does not match total amount.');
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Find the old expense
    const oldExpense = await tx.expense.findUnique({
      where: { id: expenseId },
      include: { participants: true }
    });

    if (!oldExpense) {
      throw new Error("Expense not found");
    }

    if (oldExpense.isVoided) {
      throw new Error("Cannot edit a voided expense");
    }

    // 2. Revert old payer
    await tx.fundMember.update({
      where: { id: oldExpense.paidById },
      data: { totalPaid: { decrement: oldExpense.amount } }
    });

    // 3. Revert old participants
    for (const p of oldExpense.participants) {
      await tx.fundMember.update({
        where: { id: p.personId },
        data: { totalAllocated: { decrement: p.amount } }
      });
    }

    // 4. Delete old participants
    await tx.expenseParticipant.deleteMany({
      where: { expenseId }
    });

    // 5. Update expense details & create new participants
    const updatedExpense = await tx.expense.update({
      where: { id: expenseId },
      data: {
        title: data.title,
        amount: data.amount,
        paidById: data.paidById,
        notes: data.notes,
        participants: {
          create: allocations.map(a => ({
            personId: a.personId,
            shareWeight: a.share,
            amount: a.amount,
          }))
        }
      },
      include: { participants: true }
    });

    // 6. Apply new payer
    await tx.fundMember.update({
      where: { id: data.paidById },
      data: { totalPaid: { increment: data.amount } }
    });

    // 7. Apply new participants
    for (const alloc of allocations) {
      await tx.fundMember.update({
        where: { id: alloc.personId },
        data: { totalAllocated: { increment: alloc.amount } }
      });
    }

    // 8. Audit Log
    await tx.auditLog.create({
      data: {
        entityType: 'Expense',
        entityId: expenseId,
        action: 'UPDATE',
        changes: JSON.stringify({ oldAmount: oldExpense.amount, newAmount: data.amount, newAllocations: allocations })
      }
    });

    return updatedExpense;
  });

  revalidatePath(`/fund/${data.fundId}`);
  return result;
}
