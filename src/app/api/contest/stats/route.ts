import { NextResponse } from 'next/server';
import { listContestParticipants } from '@/lib/contest-store';

export async function GET() {
  try {
    const [primaryList, juniorList, seniorList] = await Promise.all([
      listContestParticipants(null, null, 'primary').catch(() => []),
      listContestParticipants(null, null, 'national').catch(() => []),
      listContestParticipants(null, null, 'senior').catch(() => []),
    ]);

    const all = [...primaryList, ...juniorList, ...seniorList];
    const totalRegistered = all.length;
    const totalConfirmed = all.filter((p) => p.status === 'confirmed').length;
    const targetSeats = 100;
    const claimed = Math.min(targetSeats, totalConfirmed > 0 ? totalConfirmed : totalRegistered);
    const seatsLeft = Math.max(0, targetSeats - claimed);

    return NextResponse.json(
      {
        ok: true,
        targetSeats,
        totalRegistered,
        totalConfirmed,
        claimed,
        seatsLeft,
        byLevel: {
          primary: primaryList.length,
          junior: juniorList.length,
          senior: seniorList.length,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      {
        ok: true,
        targetSeats: 100,
        totalRegistered: 0,
        totalConfirmed: 0,
        claimed: 0,
        seatsLeft: 100,
        byLevel: { primary: 0, junior: 0, senior: 0 },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
