import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IndianRupee, TrendingDown, Wallet, CreditCard } from 'lucide-react';

interface FundSummaryProps {
  totalContributions: number; // in paise
  totalExpenses: number; // in paise
}

export default function FundSummary({ totalContributions, totalExpenses }: FundSummaryProps) {
  const remainingBalance = totalContributions - totalExpenses;
  
  const formatMoney = (amount: number) => {
    return (amount / 100).toLocaleString('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  };

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Collected</CardTitle>
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold flex items-center">
            <IndianRupee className="h-5 w-5 mr-1" />
            {formatMoney(totalContributions)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Total contributions to the fund
          </p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
          <TrendingDown className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold flex items-center">
            <IndianRupee className="h-5 w-5 mr-1" />
            {formatMoney(totalExpenses)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Total expenses incurred
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Remaining Balance</CardTitle>
          <CreditCard className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold flex items-center ${remainingBalance < 0 ? 'text-red-500' : 'text-green-600'}`}>
            <IndianRupee className="h-5 w-5 mr-1" />
            {formatMoney(remainingBalance)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Currently available in fund
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
