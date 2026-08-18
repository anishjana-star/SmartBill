'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { addExpense } from '@/app/actions/expense';
import { toast } from 'sonner';
import { PlusCircle, IndianRupee } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Person {
  id: string;
  name: string;
}

export default function AddExpenseForm({ fundId, members }: { fundId: string, members: Person[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidById, setPaidById] = useState('');
  const [splitMode, setSplitMode] = useState<'EQUAL' | 'CUSTOM'>('EQUAL');
  
  // State for participants (who is involved in the expense)
  // For EQUAL split, we just need a list of boolean selections
  const [selectedMembers, setSelectedMembers] = useState<Record<string, boolean>>({});
  // For CUSTOM split, we need the specific weight/share per person
  const [customWeights, setCustomWeights] = useState<Record<string, string>>({});

  // Initialize selected members when opened
  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen && Object.keys(selectedMembers).length === 0) {
      const initialSelection: Record<string, boolean> = {};
      const initialWeights: Record<string, string> = {};
      members.forEach(m => {
        initialSelection[m.id] = true;
        initialWeights[m.id] = '1';
      });
      setSelectedMembers(initialSelection);
      setCustomWeights(initialWeights);
    }
  };

  const parsedAmount = parseFloat(amount) || 0;

  // Calculate preview
  const preview = useMemo(() => {
    if (parsedAmount <= 0) return [];
    
    if (splitMode === 'EQUAL') {
      const activeIds = Object.keys(selectedMembers).filter(id => selectedMembers[id]);
      if (activeIds.length === 0) return [];
      const amountPerPerson = parsedAmount / activeIds.length;
      return activeIds.map(id => ({ id, amount: amountPerPerson }));
    } else {
      const totalWeight = Object.keys(customWeights).reduce((sum, id) => sum + (parseFloat(customWeights[id]) || 0), 0);
      if (totalWeight <= 0) return [];
      return Object.keys(customWeights).map(id => {
        const weight = parseFloat(customWeights[id]) || 0;
        return { id, amount: (weight / totalWeight) * parsedAmount };
      });
    }
  }, [parsedAmount, splitMode, selectedMembers, customWeights]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || parsedAmount <= 0 || !paidById) {
      toast.error('Please fill all required fields correctly.');
      return;
    }

    // Prepare participants array
    const participants = [];
    if (splitMode === 'EQUAL') {
      const activeIds = Object.keys(selectedMembers).filter(id => selectedMembers[id]);
      if (activeIds.length === 0) {
        toast.error('Select at least one person to split the expense with.');
        return;
      }
      for (const id of activeIds) {
        participants.push({ personId: id, share: 1 });
      }
    } else {
      let hasValidWeight = false;
      for (const id of Object.keys(customWeights)) {
        const weight = parseFloat(customWeights[id]) || 0;
        if (weight > 0) {
          participants.push({ personId: id, share: weight });
          hasValidWeight = true;
        }
      }
      if (!hasValidWeight) {
        toast.error('Enter valid split weights/shares.');
        return;
      }
    }

    setLoading(true);
    try {
      await addExpense({
        fundId,
        title,
        amount: Math.round(parsedAmount * 100), // convert to paise
        paidById,
        participants
      });
      
      toast.success('Expense added successfully!');
      setOpen(false);
      // Reset form
      setTitle('');
      setAmount('');
      setPaidById('');
      setSplitMode('EQUAL');
    } catch (error: any) {
      toast.error(error.message || 'Failed to add expense.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button className="gap-2" size="sm" variant="secondary" />}>
        <PlusCircle size={16} />
        Add Expense
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
            <DialogDescription>
              Log a new expense and split it among members.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4 overflow-x-hidden">
            <div className="grid gap-2">
              <Label htmlFor="title">What was this for?</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dinner, Groceries, Rent"
                required
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="amount">Amount (₹)</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Input
                    id="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              
              <div className="grid gap-2">
                <Label>Paid By</Label>
                <Select value={paidById} onValueChange={(val) => setPaidById(val || '')} required>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select member">
                      {members.find(m => m.id === paidById)?.name || 'Select member'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {members.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Split Details</Label>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant={splitMode === 'EQUAL' ? 'default' : 'outline'} 
                    size="sm"
                    onClick={() => setSplitMode('EQUAL')}
                  >
                    Equally
                  </Button>
                  <Button 
                    type="button" 
                    variant={splitMode === 'CUSTOM' ? 'default' : 'outline'} 
                    size="sm"
                    onClick={() => setSplitMode('CUSTOM')}
                  >
                    Custom
                  </Button>
                </div>
              </div>

              <div className="space-y-2 mt-4 bg-muted/30 p-3 rounded-lg border">
                {members.map(member => {
                  const pPreview = preview.find(p => p.id === member.id);
                  const previewAmount = pPreview ? pPreview.amount : 0;
                  
                  return (
                    <div key={member.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {splitMode === 'EQUAL' ? (
                          <input 
                            type="checkbox" 
                            id={`person-${member.id}`}
                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            checked={!!selectedMembers[member.id]}
                            onChange={(e) => setSelectedMembers({...selectedMembers, [member.id]: e.target.checked})}
                          />
                        ) : null}
                        <Label 
                          htmlFor={`person-${member.id}`}
                          className={`font-medium ${!selectedMembers[member.id] && splitMode === 'EQUAL' ? 'text-muted-foreground line-through' : ''}`}
                        >
                          {member.name}
                        </Label>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        {splitMode === 'CUSTOM' && (
                          <Input 
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Share/Weight"
                            className="w-24 h-8 text-right"
                            value={customWeights[member.id] || ''}
                            onChange={(e) => setCustomWeights({...customWeights, [member.id]: e.target.value})}
                          />
                        )}
                        <span className="text-sm font-semibold w-16 text-right tabular-nums">
                          ₹{previewAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={loading || !title || parsedAmount <= 0 || !paidById}>
              {loading ? 'Saving...' : 'Save Expense'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
