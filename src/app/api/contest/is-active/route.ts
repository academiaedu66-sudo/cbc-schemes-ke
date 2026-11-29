// src/app/api/contest/is-active/route.ts
import { NextResponse } from 'next/server';
import { getContestActiveFlag, listContestParticipants, type ContestType } from '@/lib/contest-store';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get('subject');
  const rawType = searchParams.get('type');
  const contestType: ContestType =
    rawType === 'weekly' || rawType === 'primary' || rawType === 'senior' ? rawType : 'national';
  const threshold = contestType === 'weekly' ? 500 : 1000;

  // Enforce the silent threshold (500 for Weekly Challenge, 1000 for National Contest)
  const allParticipants = await listContestParticipants(null, null, contestType);
  const totalConfirmed = allParticipants.filter((p) => p.status === 'confirmed').length;
  const adminActive = await getContestActiveFlag(contestType);

  const active = totalConfirmed >= threshold && adminActive;
  return NextResponse.json({
    active,
    contestType,
    subject: subject || 'ALL',
  });
}
