'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Edit2, Trash2 } from 'lucide-react';
import { updateFund, deleteFund } from '../actions/fund';
import { toast } from 'sonner';

export default function EditFundForm({ fund }: { fund: { id: string, name: string } }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(fund.name);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      await updateFund(fund.id, name);
      toast.success("Fund updated successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error("Could not update fund.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this fund?')) return;
    try {
      setIsSubmitting(true);
      await deleteFund(fund.id);
      toast.success("Fund deleted successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error("Could not delete fund.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" />}>
        <Edit2 size={16} />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Fund</DialogTitle>
            <DialogDescription>
              Update fund name or delete it entirely.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. August Trip, Flatmates"
                className="col-span-3"
                autoFocus
              />
            </div>
          </div>
          <DialogFooter className="flex justify-between items-center sm:justify-between">
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={isSubmitting}>
              <Trash2 size={16} className="mr-2" />
              Delete
            </Button>
            <Button type="submit" disabled={isSubmitting || !name.trim()}>
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
