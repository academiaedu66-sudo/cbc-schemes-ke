// src/app/api/contest/leaderboard/route.ts
import { NextResponse } from 'next/server';
import { listContestParticipants, type ContestType } from '@/lib/contest-store';

/**
 * Public leaderboard – returns confirmed participants sorted by marks descending.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get('subject');
  const grade = searchParams.get('grade');
  const rawType = searchParams.get('type');
  const contestType: ContestType =
    rawType === 'weekly' || rawType === 'primary' || rawType === 'senior' ? rawType : 'national';

  const participants = await listContestParticipants(subject, grade, contestType);
  const leaderboard = participants
    .filter((p) => p.status === 'confirmed')
    .sort((a, b) => (b.marks ?? -1) - (a.marks ?? -1))
    .map((p) => ({
      id: p.id,
      name: p.name,
      school: p.school,
      grade: p.grade || 'Grade 7',
      subject: p.subject,
      contestType,
      marks: p.marks ?? null,
      referredByName: p.referred_by_name || null,
      referredByPhone: p.referred_by_phone || null,
      referredBySchool: p.referred_by_school || null,
    }));

  return NextResponse.json({ leaderboard });
}
