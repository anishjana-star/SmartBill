export type ParticipantInput = {
  personId: string;
  share: number;
};

export type AllocationOutput = {
  personId: string;
  share: number;
  amount: number; // in paise
};

export function calculateSplit(
  totalAmountInPaise: number,
  participants: ParticipantInput[]
): { allocations: AllocationOutput[]; totalShares: number; totalAllocated: number } {
  if (totalAmountInPaise < 0) {
    throw new Error("Amount cannot be negative");
  }
  
  if (participants.length === 0) {
    return { allocations: [], totalShares: 0, totalAllocated: 0 };
  }

  const totalShares = participants.reduce((sum, p) => sum + p.share, 0);
  
  if (totalShares <= 0) {
    throw new Error("Total shares must be greater than zero");
  }

  let totalAllocated = 0;
  
  // We use an internal structure to keep track of the exact float amount for remainder distribution
  const internalAllocations = participants.map((p) => {
    const exactAmount = (totalAmountInPaise * p.share) / totalShares;
    const amount = Math.floor(exactAmount);
    totalAllocated += amount;
    return {
      personId: p.personId,
      share: p.share,
      amount,
      exactAmount
    };
  });

  let remainder = totalAmountInPaise - totalAllocated;

  if (remainder > 0) {
    // Sort by largest fractional difference to be fair, then deterministically by ID
    const sortedForRemainder = [...internalAllocations].sort((a, b) => {
      const diffA = a.exactAmount - a.amount;
      const diffB = b.exactAmount - b.amount;
      if (Math.abs(diffA - diffB) > 1e-9) {
        return diffB - diffA; 
      }
      return a.personId.localeCompare(b.personId); 
    });

    for (let i = 0; i < remainder; i++) {
      sortedForRemainder[i % sortedForRemainder.length].amount += 1;
      totalAllocated += 1;
    }
  }

  // Map back to original order and format
  const allocations: AllocationOutput[] = participants.map(p => {
    const allocated = internalAllocations.find(a => a.personId === p.personId)!;
    return {
      personId: p.personId,
      share: p.share,
      amount: allocated.amount
    };
  });

  return {
    allocations,
    totalShares,
    totalAllocated
  };
}
