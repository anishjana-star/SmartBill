'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { addPerson, addExistingMember, getGlobalMembers } from '@/app/actions/person';
import { toast } from 'sonner';
import { UserPlus, Search, Users, UserRoundPlus, Check } from 'lucide-react';

interface GlobalMember {
  id: string;
  name: string;
  email: string | null;
  mobile: string | null;
}

export default function AddMemberForm({ fundId, currentMemberIds }: { fundId: string; currentMemberIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'existing' | 'new'>('existing');

  // New member fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Existing member selection
  const [allMembers, setAllMembers] = useState<GlobalMember[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExisting, setSelectedExisting] = useState<GlobalMember | null>(null);
  const [loadingMembers, setLoadingMembers] = useState(false);

  useEffect(() => {
    if (open && tab === 'existing') {
      setLoadingMembers(true);
      getGlobalMembers().then(members => {
        setAllMembers(members as GlobalMember[]);
        setLoadingMembers(false);
      });
    }
  }, [open, tab]);

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (!v) {
      // Reset all state on close
      setTab('existing');
      setName(''); setPhone(''); setEmail('');
      setSearchQuery(''); setSelectedExisting(null);
    }
  };

  const handleAddExisting = async () => {
    if (!selectedExisting) return;
    setLoading(true);
    try {
      await addExistingMember(fundId, selectedExisting.id);
      toast.success(`${selectedExisting.name} added to fund!`);
      setOpen(false);
    } catch {
      toast.error('Failed to add member.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await addPerson(fundId, name, phone, email);
      toast.success('New member created and added!');
      setOpen(false);
    } catch {
      toast.error('Failed to add member.');
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = allMembers.filter(m => {
    const q = searchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      (m.email?.toLowerCase().includes(q) ?? false) ||
      (m.mobile?.includes(q) ?? false)
    );
  });

  // Members already in the fund
  const availableMembers = filteredMembers.filter(m => !currentMemberIds.includes(m.id));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" size="sm" className="gap-2" />}>
        <UserPlus size={16} />
        Add Member
      </DialogTrigger>

      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Add Member</DialogTitle>
        </DialogHeader>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-muted rounded-lg mt-2">
          <button
            type="button"
            onClick={() => setTab('existing')}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
              tab === 'existing'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users size={15} />
            Existing Member
          </button>
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-sm font-medium transition-all ${
              tab === 'new'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <UserRoundPlus size={15} />
            New Member
          </button>
        </div>

        {/* Existing Member Tab */}
        {tab === 'existing' && (
          <div className="mt-2 flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email or phone..."
                className="pl-9"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="border rounded-lg overflow-hidden max-h-[280px] overflow-y-auto">
              {loadingMembers ? (
                <div className="text-center py-8 text-muted-foreground text-sm">Loading members...</div>
              ) : availableMembers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  {allMembers.length === 0
                    ? 'No members in the system yet. Create a new member first.'
                    : searchQuery
                    ? 'No members match your search.'
                    : 'All existing members are already in this fund.'}
                </div>
              ) : (
                availableMembers.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedExisting(prev => prev?.id === m.id ? null : m)}
                    className={`w-full flex items-center justify-between p-3 text-left hover:bg-muted transition-colors border-b last:border-b-0 ${
                      selectedExisting?.id === m.id ? 'bg-primary/10 border-l-2 border-l-primary' : ''
                    }`}
                  >
                    <div>
                      <p className="font-medium text-sm">{m.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {m.email || 'No email'}{m.mobile ? ` · ${m.mobile}` : ''}
                      </p>
                    </div>
                    {selectedExisting?.id === m.id && (
                      <Check size={16} className="text-primary flex-shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>

            <Button
              onClick={handleAddExisting}
              disabled={!selectedExisting || loading}
              className="w-full"
            >
              {loading ? 'Adding...' : selectedExisting ? `Add ${selectedExisting.name}` : 'Select a member above'}
            </Button>
          </div>
        )}

        {/* New Member Tab */}
        {tab === 'new' && (
          <form onSubmit={handleAddNew} className="mt-2 flex flex-col gap-3">
            <div className="grid gap-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Anish Jana"
                required
                autoComplete="off"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="anish@example.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Mobile Number</Label>
              <Input
                id="phone"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
              />
            </div>
            <Button type="submit" disabled={loading || !name.trim()} className="w-full mt-1">
              {loading ? 'Creating...' : 'Create & Add Member'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
