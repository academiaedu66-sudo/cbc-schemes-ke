import { NextResponse } from 'next/server';
import { getWhatsAppPhone, initiateStkPush, toLocalKenyanFormat } from '@/lib/mpesa';
import {
  createContestParticipant,
  getContestParticipantById,
  updateContestParticipant,
  type ContestType,
} from '@/lib/contest-store';
import { triggerAutomaticBackup } from '@/lib/security';
import { v4 as uuidv4 } from 'uuid';

const ALLOWED_GRADES = [
  'Grade 1',
  'Grade 2',
  'Grade 3',
  'Grade 4',
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
];

function parseContestType(raw: unknown): ContestType {
  if (raw === 'weekly' || raw === 'primary' || raw === 'senior') return raw;
  return 'national';
}

/**
 * Register a learner (Grade 6, 7, 8, or 9) for National Contest (KSh 500) or Weekly Challenge (KSh 50).
 * Captures optional referral details (referred_by_id, referred_by_name, referred_by_phone, referred_by_school).
 */
export async function POST(req: Request) {
  try {
    const {
      name,
      school,
      phoneNumber,
      grade,
      subject,
      contestType,
      refId,
      refName,
      refPhone,
      refSchool,
    } = await req.json();

    if (!name || !school || !phoneNumber || !grade) {
      return NextResponse.json(
        { success: false, message: 'Please provide name, school, grade, and phone number' },
        { status: 400 }
      );
    }
    const type: ContestType = parseContestType(contestType);
    const feeKes = type === 'weekly' ? 50 : 500;
    const label =
      type === 'weekly'
        ? 'Weekly Test Challenge'
        : type === 'primary'
          ? 'Primary National Contest'
          : type === 'senior'
            ? 'Senior School National Contest'
            : 'National Contest';

    const chosenGrade = ALLOWED_GRADES.includes(String(grade).trim())
      ? String(grade).trim()
      : 'Grade 7';
    const chosenSubject = String(subject || 'Mathematics').trim();
    const participantId = uuidv4();

    // Resolve referrer details from participant ID if available
    const resolvedRefId: string | null = refId ? String(refId).trim() : null;
    let resolvedRefName: string | null = refName ? String(refName).trim() : null;
    let resolvedRefPhone: string | null = refPhone ? String(refPhone).trim() : null;
    let resolvedRefSchool: string | null = refSchool ? String(refSchool).trim() : null;

    if (resolvedRefId) {
      const referrer = await getContestParticipantById(resolvedRefId);
      if (referrer) {
        resolvedRefName = referrer.name;
        resolvedRefPhone = toLocalKenyanFormat(referrer.phone) || referrer.phone;
        resolvedRefSchool = referrer.school;
      }
    }

    await createContestParticipant({
      id: participantId,
      name: String(name).trim(),
      school: String(school).trim(),
      phone: String(phoneNumber).trim(),
      grade: chosenGrade,
      subject: chosenSubject,
      contest_type: type,
      status: 'pending',
      referred_by_id: resolvedRefId,
      referred_by_name: resolvedRefName,
      referred_by_phone: resolvedRefPhone,
      referred_by_school: resolvedRefSchool,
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
      referredBy: resolvedRefPhone
        ? { name: resolvedRefName, phone: resolvedRefPhone, school: resolvedRefSchool }
        : null,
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
