'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Edit2, Trash2 } from 'lucide-react';
import { updateMember, removeMemberFromFund } from '@/app/actions/person';
import { toast } from 'sonner';

interface Member {
  id: string;          // FundMember id
  memberId: string;    // Global Member id
  name: string;
  phone: string | null;
  email: string | null;
  fundId: string;
}

export default function MemberActions({ member }: { member: Member }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState(member.name);
  const [email, setEmail] = useState(member.email || '');
  const [phone, setPhone] = useState(member.phone || '');

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await updateMember(member.memberId, { name, email, mobile: phone });
      toast.success('Member updated!');
      setEditOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update member.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    setLoading(true);
    try {
      await removeMemberFromFund(member.id, member.fundId);
      toast.success(`${member.name} removed from this fund.`);
      setDeleteOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to remove member.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(v) => { setEditOpen(v); if (v) { setName(member.name); setEmail(member.email || ''); setPhone(member.phone || ''); } }}>
        <DialogTrigger render={
          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-foreground" aria-label="Edit member" />
        }>
          <Edit2 size={13} />
        </DialogTrigger>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Edit Member</DialogTitle>
            <DialogDescription>Update this member's details across the entire system.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="flex flex-col gap-3 mt-2">
            <div className="grid gap-1.5">
              <Label htmlFor="m-name">Full Name *</Label>
              <Input id="m-name" value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-email">Email Address</Label>
              <Input id="m-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@example.com" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="m-phone">Mobile Number</Label>
              <Input id="m-phone" value={phone} onChange={e => setPhone(e.target.value)} placeholder="9876543210" />
            </div>
            <DialogFooter className="mt-2">
              <Button variant="ghost" type="button" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading || !name.trim()}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Remove from Fund Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogTrigger render={
          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10" aria-label="Remove member" />
        }>
          <Trash2 size={13} />
        </DialogTrigger>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Remove Member</DialogTitle>
            <DialogDescription>
              Remove <span className="font-semibold text-foreground">{member.name}</span> from this fund? Their expense history will also be removed. This does <span className="font-semibold text-destructive">not</span> delete them from the global member list.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-4">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={loading}>Cancel</Button>
            <Button variant="destructive" onClick={handleRemove} disabled={loading}>
              {loading ? 'Removing...' : 'Remove from Fund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
