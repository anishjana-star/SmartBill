import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { notFound } from 'next/navigation';
import FundSummary from './components/FundSummary';
import MemberList from './components/MemberList';
import ExpenseList from './components/ExpenseList';
import FundBills from './components/FundBills';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default async function FundDashboard(props: { params: Promise<{ fundId: string }> }) {
  const params = await props.params;
  const { fundId } = params;

  const fund = await prisma.fund.findUnique({
    where: { id: fundId },
    include: {
      people: {
        include: { member: true }
      },
      expenses: {
        orderBy: { date: 'desc' },
        take: 10,
        include: { participants: true }
      },
      fundBills: {
        include: { member: true },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!fund) {
    notFound();
  }

  const mappedMembers = fund.people.map(p => ({
    id: p.id,
    memberId: p.memberId,
    name: p.member?.name || 'Unknown',
    phone: p.member?.mobile || null,
    email: p.member?.email || null,
    totalPaid: p.totalPaid,
    totalAllocated: p.totalAllocated,
  })).sort((a, b) => a.name.localeCompare(b.name));

  const totalContributions = mappedMembers.reduce((sum, person) => sum + person.totalPaid, 0);
  const totalExpenses = mappedMembers.reduce((sum, person) => sum + person.totalAllocated, 0);

  // Format the expenses list for the component
  const recentExpenses = fund.expenses.map(expense => ({
    id: expense.id,
    title: expense.title,
    amount: expense.amount,
    date: expense.date,
    paidById: expense.paidById,
    isVoided: expense.isVoided,
    paidBy: {
      name: mappedMembers.find(p => p.id === expense.paidById)?.name || 'Unknown'
    },
    participants: expense.participants.map(p => ({
      personId: p.personId,
      shareWeight: p.shareWeight,
      amount: p.amount
    }))
  }));

  return (
    <main className="container mx-auto py-8 px-4 md:px-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon-sm">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{fund.name}</h1>
            <p className="text-muted-foreground text-sm mt-1">Dashboard & Accounting</p>
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <FundSummary 
        totalContributions={totalContributions} 
        totalExpenses={totalExpenses} 
      />

      {/* Two Column Layout for Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <ExpenseList expenses={recentExpenses} fundId={fundId} members={mappedMembers} />
          <FundBills fundId={fundId} members={mappedMembers} bills={fund.fundBills} />
        </div>
        <div>
          <MemberList fundId={fundId} members={mappedMembers} />
        </div>
      </div>
    </main>
  );
}
