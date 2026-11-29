// src/app/api/contest/activate/route.ts
import { NextResponse } from 'next/server';
import { listContestParticipants, setContestActiveFlag, type ContestType } from '@/lib/contest-store';
import { triggerAutomaticBackup } from '@/lib/security';

/**
 * Admin endpoint to activate National Contest (1,000+) or Weekly Challenge (500+).
 */
export async function POST(req: Request) {
  let contestType: ContestType = 'national';
  try {
    const body = await req.json();
    if (body?.contestType === 'weekly' || body?.contestType === 'primary' || body?.contestType === 'senior') {
      contestType = body.contestType;
    }
  } catch {}

  const threshold = contestType === 'weekly' ? 500 : 1000;
  const label =
    contestType === 'weekly'
      ? 'Weekly Test Challenge'
      : contestType === 'primary'
        ? 'Primary National Contest'
        : contestType === 'senior'
          ? 'Senior School National Contest'
          : 'National Contest';

  const participants = await listContestParticipants(null, null, contestType);
  const confirmedCount = participants.filter((p) => p.status === 'confirmed').length;

  if (confirmedCount < threshold) {
    return NextResponse.json(
      {
        success: false,
        message: `${label} threshold not met yet (${confirmedCount}/${threshold} confirmed participants).`,
      },
      { status: 400 }
    );
  }

  await setContestActiveFlag(true, contestType);
  void triggerAutomaticBackup(`${label} activated (${confirmedCount} confirmed)`);
  return NextResponse.json({
    success: true,
    message: `${label} activated (${confirmedCount} confirmed participants)`,
  });
}
