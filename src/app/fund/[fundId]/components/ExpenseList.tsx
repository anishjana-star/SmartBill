import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { IndianRupee } from 'lucide-react';
import { format } from 'date-fns';
import AddExpenseForm from './AddExpenseForm';
import EditExpenseForm from './EditExpenseForm';

interface Expense {
  id: string;
  title: string;
  amount: number; // in paise
  date: Date;
  paidBy: {
    name: string;
  };
  paidById: string;
  isVoided: boolean;
  participants: {
    personId: string;
    shareWeight: number;
    amount: number;
  }[];
}

export default function ExpenseList({ expenses, fundId, members }: { expenses: Expense[], fundId: string, members: { id: string; name: string }[] }) {
  const formatMoney = (amount: number) => {
    return (amount / 100).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Recent Expenses</CardTitle>
          <CardDescription>Latest transactions in this fund</CardDescription>
        </div>
        <AddExpenseForm fundId={fundId} members={members} />
      </CardHeader>
      <CardContent>
        {expenses.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-md">
            No expenses logged yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Paid By</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id} className={expense.isVoided ? 'opacity-50 line-through' : ''}>
                  <TableCell className="text-muted-foreground">
                    {format(new Date(expense.date), 'MMM d, yyyy')}
                  </TableCell>
                  <TableCell className="font-medium">{expense.title}</TableCell>
                  <TableCell>{expense.paidBy.name}</TableCell>
                  <TableCell className="text-right font-semibold">
                    <div className="flex items-center justify-end gap-2">
                      <span className="flex items-center">
                        <IndianRupee className="h-3 w-3 mr-1" />
                        {formatMoney(expense.amount)}
                      </span>
                      {!expense.isVoided && (
                        <EditExpenseForm fundId={fundId} members={members} expense={expense as any} />
                      )}
                    </div>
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
