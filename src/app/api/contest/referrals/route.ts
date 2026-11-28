// src/app/api/contest/referrals/route.ts
import { NextResponse } from 'next/server';
import { getContestParticipantById, listContestParticipants } from '@/lib/contest-store';

/**
 * GET /api/contest/referrals
 * - If ?refId=<id> is provided, returns the referrer's name, phone, and school for display.
 * - Also returns top referrers ranked by CONFIRMED & PAID referrals only.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const refId = searchParams.get('refId');

  let referrerInfo: { id: string; name: string; phone: string; school: string } | null = null;
  if (refId) {
    const p = await getContestParticipantById(refId);
    if (p) {
      referrerInfo = { id: p.id, name: p.name, phone: p.phone, school: p.school };
    }
  }

  const all = await listContestParticipants();
  const confirmedPaid = all.filter((p) => p.status === 'confirmed');

  const tally = new Map<
    string,
    { name: string; phone: string; school: string; confirmedReferrals: number }
  >();

  for (const p of confirmedPaid) {
    const phone = (p.referred_by_phone || '').trim();
    const name = (p.referred_by_name || '').trim();
    const school = (p.referred_by_school || '').trim();
    if (!phone && !p.referred_by_id) continue;

    const key = phone || String(p.referred_by_id);
    const existing = tally.get(key);
    if (existing) {
      existing.confirmedReferrals += 1;
    } else {
      tally.set(key, {
        name: name || 'Learner',
        phone: phone || '-',
        school: school || '-',
        confirmedReferrals: 1,
      });
    }
  }

  const topReferrers = Array.from(tally.values()).sort(
    (a, b) => b.confirmedReferrals - a.confirmedReferrals
  );

  return NextResponse.json({
    referrerInfo,
    topReferrers,
  });
}
