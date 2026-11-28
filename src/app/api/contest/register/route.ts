import { NextResponse } from 'next/server';
import { getWhatsAppPhone, initiateStkPush } from '@/lib/mpesa';
import { createContestParticipant, updateContestParticipant, type ContestType } from '@/lib/contest-store';
import { triggerAutomaticBackup } from '@/lib/security';
import { v4 as uuidv4 } from 'uuid';

const ALLOWED_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'];

/**
 * Register a learner (Grade 6, 7, 8, or 9) for National Contest (KSh 500) or Weekly Challenge (KSh 50).
 */
export async function POST(req: Request) {
  try {
    const { name, school, phoneNumber, grade, subject, contestType } = await req.json();
    if (!name || !school || !phoneNumber || !grade) {
      return NextResponse.json(
        { success: false, message: 'Please provide name, school, grade, and phone number' },
        { status: 400 }
      );
    }
    const type: ContestType = contestType === 'weekly' ? 'weekly' : 'national';
    const feeKes = type === 'weekly' ? 50 : 500;
    const label = type === 'weekly' ? 'Weekly Test Challenge' : 'National Contest';

    const chosenGrade = ALLOWED_GRADES.includes(String(grade).trim())
      ? String(grade).trim()
      : 'Grade 7';
    const chosenSubject = String(subject || 'Mathematics').trim();
    const participantId = uuidv4();

    await createContestParticipant({
      id: participantId,
      name: String(name).trim(),
      school: String(school).trim(),
      phone: String(phoneNumber).trim(),
      grade: chosenGrade,
      subject: chosenSubject,
      contest_type: type,
      status: 'pending',
      created_at: new Date().toISOString(),
    });

    const stkResult = await initiateStkPush({
      phoneNumber,
      amount: feeKes,
      accountReference: `${type === 'weekly' ? 'WEEKLY' : 'CONTEST'}-${participantId.slice(0, 8)}`,
      transactionDesc: `${chosenGrade} ${chosenSubject}`.slice(0, 24),
    });

    const checkoutId = stkResult?.CheckoutRequestID ?? null;
    if (checkoutId) {
      await updateContestParticipant(participantId, { checkout_request_id: checkoutId });
    }

    const whatsappPhone = getWhatsAppPhone();
    void triggerAutomaticBackup(`${label} registration: ${chosenGrade} ${chosenSubject}`);
    return NextResponse.json({
      success: true,
      message: `STK push sent for ${label}: ${chosenGrade} ${chosenSubject} (KSh ${feeKes}) – please complete payment`,
      participantId,
      contestType: type,
      grade: chosenGrade,
      subject: chosenSubject,
      stkResult,
      whatsappUrl: `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
        `I am registered for the ${label} (${chosenGrade} - ${chosenSubject}) #${participantId}`
      )}`,
    });
  } catch (e: unknown) {
    console.error('Contest registration error', e);
    const msg = e instanceof Error ? e.message : 'Server error';
    return NextResponse.json({ success: false, message: msg }, { status: 500 });
  }
}
