// src/app/api/contest/certificate/[id]/route.ts
import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb, type PDFPage } from 'pdf-lib';
import { getContestParticipantById, listContestParticipants } from '@/lib/contest-store';

function drawVectorStar(
  page: PDFPage,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: ReturnType<typeof rgb>
) {
  // Draw a 5-pointed star using 10 vertices connected by thick lines + inner fill approximation
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 2) + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
  }
  for (let i = 0; i < 10; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 10];
    page.drawLine({ start: a, end: b, thickness: 2.2, color });
  }
  page.drawCircle({ x: cx, y: cy, size: innerR * 0.95, color });
}

export async function GET(req: Request) {
  try {
    const id = new URL(req.url).pathname.split('/').pop() || '';
    if (!id) {
      return NextResponse.json({ error: 'Missing participant ID' }, { status: 400 });
    }

    const participant = await getContestParticipantById(id);
    if (!participant) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
    }

    const contestType = participant.contest_type === 'weekly' ? 'weekly' : 'national';
    const peers = await listContestParticipants(participant.subject, participant.grade, contestType);
    const ranked = peers
      .filter((p) => p.status === 'confirmed' && typeof p.marks === 'number')
      .sort((a, b) => (b.marks ?? 0) - (a.marks ?? 0));

    const rankIdx = ranked.findIndex((p) => p.id === participant.id);
    const rank = rankIdx >= 0 ? rankIdx + 1 : null;

    // Determine tier: 1st (Gold), 2nd (Silver), 3rd (Bronze), else Participation (Emerald)
    const isTop1 = rank === 1;
    const isTop2 = rank === 2;
    const isTop3 = rank === 3;
    const isTopThree = isTop1 || isTop2 || isTop3;

    const theme = isTop1
      ? {
          bg: rgb(1, 0.985, 0.92),
          outerBorder: rgb(0.78, 0.56, 0.06),
          innerBorder: rgb(0.1, 0.16, 0.36),
          accent: rgb(0.82, 0.58, 0.04),
          badgeBg: rgb(0.85, 0.62, 0.06),
          badgeText: rgb(0.1, 0.1, 0.12),
          heading: 'CERTIFICATE OF EXCELLENCE',
          subBadge: '1ST PLACE CHAMPION - GOLD STAR AWARD',
          starCount: 5,
        }
      : isTop2
        ? {
            bg: rgb(0.96, 0.975, 0.995),
            outerBorder: rgb(0.45, 0.52, 0.62),
            innerBorder: rgb(0.12, 0.25, 0.52),
            accent: rgb(0.36, 0.45, 0.58),
            badgeBg: rgb(0.75, 0.8, 0.86),
            badgeText: rgb(0.08, 0.12, 0.22),
            heading: 'CERTIFICATE OF EXCELLENCE',
            subBadge: '2ND PLACE RUNNER-UP - SILVER STAR AWARD',
            starCount: 4,
          }
        : isTop3
          ? {
              bg: rgb(0.99, 0.96, 0.93),
              outerBorder: rgb(0.68, 0.38, 0.16),
              innerBorder: rgb(0.42, 0.18, 0.1),
              accent: rgb(0.72, 0.41, 0.18),
              badgeBg: rgb(0.78, 0.49, 0.26),
              badgeText: rgb(1, 1, 1),
              heading: 'CERTIFICATE OF EXCELLENCE',
              subBadge: '3RD PLACE HONOREE - BRONZE STAR AWARD',
              starCount: 3,
            }
          : {
              bg: rgb(0.96, 0.995, 0.975),
              outerBorder: rgb(0.04, 0.45, 0.28),
              innerBorder: rgb(0.08, 0.3, 0.2),
              accent: rgb(0.05, 0.52, 0.32),
              badgeBg: rgb(0.06, 0.48, 0.3),
              badgeText: rgb(1, 1, 1),
              heading: 'CERTIFICATE OF PARTICIPATION',
              subBadge: 'OFFICIAL CBCMATERIALS CONTEST PARTICIPANT',
              starCount: 1,
            };

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]); // A4 Landscape
    const { width, height } = page.getSize();

    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
    const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Background
    page.drawRectangle({ x: 0, y: 0, width, height, color: theme.bg });

    // Double ceremonial borders
    page.drawRectangle({
      x: 24,
      y: 24,
      width: width - 48,
      height: height - 48,
      borderColor: theme.outerBorder,
      borderWidth: 6,
    });
    page.drawRectangle({
      x: 38,
      y: 38,
      width: width - 76,
      height: height - 76,
      borderColor: theme.innerBorder,
      borderWidth: 2,
    });

    const centerText = (text: string, y: number, font: typeof fontBold, size: number, color = rgb(0.1, 0.12, 0.18)) => {
      const safe = text.replace(/[^\x20-\x7E]/g, ' ');
      const tw = font.widthOfTextAtSize(safe, size);
      page.drawText(safe, { x: (width - tw) / 2, y, size, font, color });
    };

    // Header
    centerText('CBCMATERIALS.SHOP KENYA', height - 82, fontBold, 14, theme.innerBorder);
    centerText(
      contestType === 'weekly'
        ? 'WEEKLY FRIDAY NIGHT TEST CHALLENGE'
        : 'NATIONAL JUNIOR SCHOOL & GRADE 6 CONTEST',
      height - 104,
      fontBold,
      12,
      rgb(0.35, 0.38, 0.45)
    );

    // Stars row
    const starSpacing = 36;
    const startX = width / 2 - ((theme.starCount - 1) * starSpacing) / 2;
    for (let i = 0; i < theme.starCount; i++) {
      drawVectorStar(page, startX + i * starSpacing, height - 138, 12, 5, theme.accent);
    }

    // Main Certificate Title
    centerText(theme.heading, height - 190, fontSerifBold, 34, theme.innerBorder);

    // Tier Badge Pill
    const badgeW = 420;
    const badgeH = 26;
    page.drawRectangle({
      x: (width - badgeW) / 2,
      y: height - 230,
      width: badgeW,
      height: badgeH,
      color: theme.badgeBg,
    });
    centerText(theme.subBadge, height - 222, fontBold, 11, theme.badgeText);

    // Body
    centerText('This certificate is proudly presented to', height - 270, fontSerif, 16, rgb(0.25, 0.25, 0.3));
    centerText(participant.name.toUpperCase(), height - 315, fontSerifBold, 30, rgb(0.05, 0.08, 0.18));

    // Underline for name
    page.drawLine({
      start: { x: 180, y: height - 325 },
      end: { x: width - 180, y: height - 325 },
      thickness: 1.5,
      color: theme.outerBorder,
    });

    centerText(`School: ${participant.school}`, height - 355, fontBold, 15, rgb(0.18, 0.2, 0.26));

    const scoreText =
      typeof participant.marks === 'number'
        ? `Grade: ${participant.grade || 'Grade 7'}   |   Subject: ${participant.subject}   |   Score: ${participant.marks} / 100${rank ? `   |   Position: #${rank}` : ''}`
        : `Grade: ${participant.grade || 'Grade 7'}   |   Subject: ${participant.subject}`;
    centerText(scoreText, height - 388, fontBold, 13, theme.innerBorder);

    const citation = isTopThree
      ? 'For outstanding academic excellence, top-tier performance, and distinction.'
      : 'For active participation, dedication, and academic commitment.';
    centerText(citation, height - 425, fontSerif, 14, rgb(0.25, 0.25, 0.3));

    // Footer signatures & date
    const dateStr = new Date().toLocaleDateString('en-KE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    page.drawLine({ start: { x: 95, y: 95 }, end: { x: 285, y: 95 }, thickness: 1, color: rgb(0.3, 0.3, 0.3) });
    page.drawText(`Issued: ${dateStr}`, { x: 120, y: 78, size: 10, font: fontReg, color: rgb(0.3, 0.3, 0.35) });

    page.drawLine({ start: { x: width - 285, y: 95 }, end: { x: width - 95, y: 95 }, thickness: 1, color: rgb(0.3, 0.3, 0.3) });
    page.drawText('CBCMaterials.shop Director', { x: width - 260, y: 78, size: 10, font: fontReg, color: rgb(0.3, 0.3, 0.35) });

    centerText(`Certificate ID: ${participant.id.slice(0, 8).toUpperCase()}`, 54, fontReg, 9, rgb(0.45, 0.45, 0.5));

    const pdfBytes = await pdfDoc.save();
    const safeFile = participant.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'participant';

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="cbcmaterials-certificate-${safeFile}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e: unknown) {
    console.error('Certificate generation error', e);
    const msg = e instanceof Error ? e.message : 'Failed to generate certificate';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
