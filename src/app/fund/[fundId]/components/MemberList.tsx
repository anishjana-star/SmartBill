import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import AddMemberForm from './AddMemberForm';
import MemberActions from './MemberActions';
import { IndianRupee } from 'lucide-react';

interface Person {
  id: string;
  memberId: string;
  name: string;
  phone: string | null;
  email: string | null;
  totalPaid: number;
  totalAllocated: number;
}

export default function MemberList({ fundId, members }: { fundId: string, members: Person[] }) {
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
          <CardTitle>Members</CardTitle>
          <CardDescription>People participating in this fund</CardDescription>
        </div>
        <AddMemberForm fundId={fundId} currentMemberIds={members.map(m => m.memberId)} />
      </CardHeader>
      <CardContent>
        {members.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-md">
            No members added yet. Add someone to get started.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Consumed</TableHead>
                <TableHead className="text-right">Net Balance</TableHead>
                <TableHead className="w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => {
                const netBalance = member.totalPaid - member.totalAllocated;
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.name}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatMoney(member.totalPaid)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatMoney(member.totalAllocated)}
                    </TableCell>
                    <TableCell className={`text-right font-semibold ${netBalance > 0 ? 'text-green-600' : netBalance < 0 ? 'text-red-500' : ''}`}>
                      <span className="flex items-center justify-end">
                        <IndianRupee className="h-3 w-3 mr-1" />
                        {formatMoney(netBalance)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <MemberActions member={{ ...member, fundId }} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
