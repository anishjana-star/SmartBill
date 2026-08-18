import { getFunds } from '@/app/actions/fund';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import CreateFundForm from './components/CreateFundForm';
import EditFundForm from './components/EditFundForm';
import DeleteFundButton from './components/DeleteFundButton';

export default async function Home() {
  const funds = await getFunds();

  return (
    <main className="container mx-auto py-10 px-4 md:px-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">SmartBill</h1>
          <p className="text-muted-foreground mt-2">Shared Fund & Bill Splitting</p>
        </div>
        <CreateFundForm />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {funds.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
            No funds created yet. Create one to get started!
          </div>
        ) : (
          funds.map((fund) => (
            <Card key={fund.id} className="hover:shadow-lg transition-shadow h-full border-primary/20 flex flex-col">
              <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-xl">{fund.name}</CardTitle>
                  <CardDescription>
                    Created on {new Date(fund.createdAt).toLocaleDateString()}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  <EditFundForm fund={fund} />
                  <DeleteFundButton fundId={fund.id} fundName={fund.name} />
                </div>
              </CardHeader>
              <CardContent className="mt-auto">
                <Link href={`/fund/${fund.id}`} className="w-full">
                  <Button variant="outline" className="w-full">
                    View Dashboard
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </main>
  );
}
