'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { generateBill, markBillPaid } from '@/app/actions/bill';
import { toast } from 'sonner';
import { processReminders } from '@/app/actions/cron';
import { Badge } from '@/components/ui/badge';

interface FundBill {
  id: string;
  amount: number;
  billDate: Date;
  dueDate: Date;
  status: string;
  member: {
    name: string;
  };
}

export default function FundBills({ fundId, members, bills }: { fundId: string, members: any[], bills: FundBill[] }) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleGenerate = async (memberId: string) => {
    // Generate a default bill of 1000 for demonstration. In a real app, calculate from expenses.
    const amount = 100000; // 1000 INR in paise
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7); // Due in 7 days
    
    setLoading(`gen-${memberId}`);
    try {
      await generateBill(fundId, memberId, amount, dueDate);
      toast.success('Bill generated and email sent!');
    } catch (e: any) {
      toast.error(e.message || 'Error generating bill');
    }
    setLoading(null);
  };

  const handlePay = async (billId: string) => {
    setLoading(`pay-${billId}`);
    try {
      await markBillPaid(billId, fundId);
      toast.success('Bill marked as paid. Email confirmation sent!');
    } catch (e: any) {
      toast.error(e.message || 'Error paying bill');
    }
    setLoading(null);
  };

  const handleTriggerReminders = async () => {
    setLoading('cron');
    try {
      const res = await processReminders();
      toast.success(`Processed ${res.processed} overdue reminders.`);
    } catch (e) {
      toast.error('Error triggering reminders');
    }
    setLoading(null);
  };

  const formatMoney = (amount: number) => {
    return (amount / 100).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  };

  return (
    <Card className="mt-8">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Fund Bills</CardTitle>
          <CardDescription>Manage bills and payment notifications</CardDescription>
        </div>
        <Button 
          variant="outline" 
          onClick={handleTriggerReminders} 
          disabled={loading === 'cron'}
        >
          {loading === 'cron' ? 'Checking...' : 'Trigger Reminders'}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-6 flex gap-2 overflow-x-auto">
          {members.map(m => (
            <Button 
              key={m.id} 
              size="sm" 
              variant="secondary"
              disabled={loading === `gen-${m.memberId}`}
              onClick={() => handleGenerate(m.memberId)}
            >
              Generate Bill for {m.name}
            </Button>
          ))}
        </div>

        {bills.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-md">
            No bills generated yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bills.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell className="font-medium">{bill.member.name}</TableCell>
                  <TableCell>₹{formatMoney(bill.amount)}</TableCell>
                  <TableCell>{new Date(bill.dueDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Badge variant={bill.status === 'PAID' ? 'default' : 'destructive'}>
                      {bill.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {bill.status === 'PENDING' && (
                      <Button 
                        size="sm" 
                        onClick={() => handlePay(bill.id)}
                        disabled={loading === `pay-${bill.id}`}
                      >
                        Mark Paid
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
