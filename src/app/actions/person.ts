'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function addPerson(fundId: string, name: string, phone?: string, email?: string) {
  // First, check if the member already exists globally by email or phone
  let member = await prisma.member.findFirst({
    where: {
      OR: [
        email ? { email } : undefined,
        phone ? { mobile: phone } : undefined,
      ].filter(Boolean) as any
    }
  });

  if (!member) {
    member = await prisma.member.create({
      data: {
        name,
        mobile: phone || null,
        email: email || null,
      }
    });
  }

  // Check if they are already in the fund
  const existingFundMember = await prisma.fundMember.findFirst({
    where: {
      fundId,
      memberId: member.id,
    }
  });

  if (!existingFundMember) {
    await prisma.fundMember.create({
      data: {
        fundId,
        memberId: member.id,
      }
    });
  }

  revalidatePath(`/fund/${fundId}`);
  return member;
}

export async function getPeople(fundId: string) {
  // Returns the FundMembers mapped nicely
  const fundMembers = await prisma.fundMember.findMany({
    where: { fundId },
    include: {
      member: true,
    }
  });
  
  // Return mapped data so components don't break, or return raw
  return fundMembers.map(fm => ({
    id: fm.id,
    fundId: fm.fundId,
    memberId: fm.memberId,
    name: fm.member.name,
    phone: fm.member.mobile,
    email: fm.member.email,
    isActive: fm.isActive,
    totalPaid: fm.totalPaid,
    totalAllocated: fm.totalAllocated,
  })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function searchGlobalMembers(query: string) {
  if (!query || query.length < 2) return [];
  return prisma.member.findMany({
    where: {
      OR: [
        { name: { contains: query } },
        { mobile: { contains: query } },
        { email: { contains: query } }
      ]
    },
    take: 10
  });
}

export async function getGlobalMembers() {
  return prisma.member.findMany({
    orderBy: { name: 'asc' },
  });
}

export async function addExistingMember(fundId: string, memberId: string) {
  const existing = await prisma.fundMember.findFirst({
    where: { fundId, memberId }
  });

  if (!existing) {
    await prisma.fundMember.create({
      data: { fundId, memberId }
    });
  }

  revalidatePath(`/fund/${fundId}`);
}

export async function updateMember(memberId: string, data: { name: string; email?: string; mobile?: string }) {
  await prisma.member.update({
    where: { id: memberId },
    data: {
      name: data.name,
      email: data.email || null,
      mobile: data.mobile || null,
    }
  });
  revalidatePath('/');
}

export async function removeMemberFromFund(fundMemberId: string, fundId: string) {
  // Delete related expense participants first
  await prisma.expenseParticipant.deleteMany({ where: { personId: fundMemberId } });
  // Delete contributions
  await prisma.contribution.deleteMany({ where: { personId: fundMemberId } });
  // Remove the FundMember record
  await prisma.fundMember.delete({ where: { id: fundMemberId } });
  revalidatePath(`/fund/${fundId}`);
}
