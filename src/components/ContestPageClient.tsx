// src/components/ContestPageClient.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ContestAnthemPlayer from '@/components/ContestAnthemPlayer';
import { ContestFirst100Banner } from '@/components/ContestFirst100Widget';

const JUNIOR_GRADES = ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9'] as const;
const PRIMARY_GRADES = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6'] as const;
const SENIOR_GRADES = ['Grade 10', 'Grade 11', 'Grade 12'] as const;

const JUNIOR_SUBJECTS = [
  { name: 'Mathematics', icon: '📐' },
  { name: 'English', icon: '📖' },
  { name: 'Kiswahili', icon: '🗣️' },
  { name: 'Integrated Science', icon: '🔬' },
  { name: 'Social Studies', icon: '🌍' },
  { name: 'Pre-Technical Studies', icon: '🛠️' },
  { name: 'Agriculture & Nutrition', icon: '🌱' },
  { name: 'Creative Arts & Sports', icon: '🎨' },
  { name: 'CRE', icon: '✝️' },
  { name: 'IRE', icon: '☪️' },
];

const PRIMARY_SUBJECTS = [
  { name: 'Mathematics', icon: '📐' },
  { name: 'English', icon: '📖' },
  { name: 'Kiswahili', icon: '🗣️' },
  { name: 'Science & Technology', icon: '🔬' },
  { name: 'Social Studies', icon: '🌍' },
  { name: 'Agriculture & Nutrition', icon: '🌱' },
  { name: 'Creative Arts', icon: '🎨' },
  { name: 'CRE', icon: '✝️' },
  { name: 'IRE', icon: '☪️' },
];

const SENIOR_SUBJECTS = [
  { name: 'Core Mathematics', icon: '📐' },
  { name: 'English', icon: '📖' },
  { name: 'Kiswahili', icon: '🗣️' },
  { name: 'Biology', icon: '🧬' },
  { name: 'Chemistry', icon: '⚗️' },
  { name: 'Physics', icon: '⚡' },
  { name: 'History & Citizenship', icon: '🏛️' },
  { name: 'Geography', icon: '🌍' },
  { name: 'Business Studies', icon: '💼' },
  { name: 'Computer Science', icon: '💻' },
  { name: 'Agriculture', icon: '🌱' },
  { name: 'CRE', icon: '✝️' },
  { name: 'IRE', icon: '☪️' },
];

export default function ContestPageClient({
  mode,
}: {
  mode: 'national' | 'weekly' | 'primary' | 'senior';
}) {
  const router = useRouter();
  const [schoolLevel, setSchoolLevel] = useState<'primary' | 'junior' | 'senior'>(
    mode === 'primary' ? 'primary' : mode === 'senior' ? 'senior' : 'junior'
  );
  const [isWeekly, setIsWeekly] = useState<boolean>(mode === 'weekly');

  const isPrimary = schoolLevel === 'primary';
  const isSenior = schoolLevel === 'senior';
  const activeContestType: 'national' | 'weekly' | 'primary' | 'senior' = isWeekly
    ? 'weekly'
    : isPrimary
      ? 'primary'
      : isSenior
        ? 'senior'
        : 'national';

  const CONTEST_GRADES = isPrimary
    ? PRIMARY_GRADES
    : isSenior
      ? SENIOR_GRADES
      : JUNIOR_GRADES;
  const CONTEST_SUBJECTS = isPrimary
    ? PRIMARY_SUBJECTS
    : isSenior
      ? SENIOR_SUBJECTS
      : JUNIOR_SUBJECTS;

  const feeKes = isWeekly ? 50 : 500;
  const levelLabel = isPrimary
    ? 'PRIMARY SCHOOL (GRADES 1–6)'
    : isSenior
      ? 'SENIOR SCHOOL (GRADES 10–12)'
      : 'JUNIOR SCHOOL (GRADES 6–9)';
  const pageTitle = isWeekly
    ? `WEEKLY TEST CHALLENGE – ${levelLabel}`
    : `NATIONAL CONTEST – ${levelLabel}`;
  const pagePath = isWeekly
    ? '/weekly-challenge'
    : isPrimary
      ? '/primary-contest'
      : isSenior
        ? '/senior-contest'
        : '/contest';
  const storagePidKey = `${activeContestType}_contest_participant_id`;

  const [selectedGrade, setSelectedGrade] = useState<string>(CONTEST_GRADES[0]);
  const [selectedSubject, setSelectedSubject] = useState<string>(CONTEST_SUBJECTS[0].name);
  const [form, setForm] = useState({ name: '', school: '', phone: '' });
  const [message, setMessage] = useState('');
  const [participantId, setParticipantId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [contestActive, setContestActive] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [referrer, setReferrer] = useState<{
    id?: string;
    name: string;
    phone: string;
    school: string;
  } | null>(null);
  const [myRefInput, setMyRefInput] = useState({ name: '', phone: '', school: '' });

  // Build unique personal referral link for this learner
  const uniqueInviteUrl = (() => {
    const base = `https://www.cbcmaterials.shop${pagePath}`;
    if (participantId) {
      return `${base}?ref=${encodeURIComponent(participantId)}`;
    }
    if (myRefInput.phone.trim() && myRefInput.school.trim()) {
      const qs = new URLSearchParams({
        refName: myRefInput.name.trim() || 'Friend',
        refPhone: myRefInput.phone.trim(),
        refSchool: myRefInput.school.trim(),
      });
      return `${base}?${qs.toString()}`;
    }
    return base;
  })();

  const shareText = isWeekly
    ? `🌙 WEEKLY TEST CHALLENGE (Every Friday Night · Grades 6, 7, 8 & 9) on CBCMaterials.shop!\n🥇 1st Place Gift: KSh 1,500 Shopping Voucher!\n🏅 Top Referrer: KSh 1,000!\nEntry Fee: Only KSh 50! Register for ${selectedGrade} ${selectedSubject} using my invite link:`
    : `🏆 NATIONAL CONTEST (Grades 6, 7, 8 & 9) on CBCMaterials.shop!\n🥇 1st: Brand New Laptop + KSh 20,000 School Fee + Uniform\n🥈 2nd: KSh 10,000 + Uniform\n🥉 3rd: KSh 5,000 + Uniform\nRegister for ${selectedGrade} ${selectedSubject} (KSh 500) using my invite link:`;
  const shareUrl = uniqueInviteUrl;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const subj = params.get('subject');
    const grd = params.get('grade');
    const savedPid = window.localStorage.getItem(storagePidKey);
    const refIdParam = params.get('ref');
    const refPhoneParam = params.get('refPhone');
    const refSchoolParam = params.get('refSchool');
    const refNameParam = params.get('refName');

    queueMicrotask(() => {
      if (subj && CONTEST_SUBJECTS.some((s) => s.name === subj)) {
        setSelectedSubject(subj);
      }
      if (grd && (CONTEST_GRADES as readonly string[]).includes(grd)) {
        setSelectedGrade(grd);
      }
      if (savedPid) {
        setParticipantId(savedPid);
      }
      if (refPhoneParam || refSchoolParam) {
        setReferrer({
          id: refIdParam || undefined,
          name: refNameParam || 'Fellow Learner',
          phone: refPhoneParam || '',
          school: refSchoolParam || '',
        });
      }
    });

    if (refIdParam) {
      fetch(`/api/contest/referrals?refId=${encodeURIComponent(refIdParam)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.referrerInfo) {
            setReferrer(d.referrerInfo);
          }
        })
        .catch(() => {});
    }
  }, [storagePidKey]);

  useEffect(() => {
    if (!participantId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/contest/status/${participantId}`);
        const data = await res.json();
        setPaymentStatus(data.status || '');
      } catch {}
    }, 5000);
    return () => clearInterval(interval);
  }, [participantId]);

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(
          `/api/contest/is-active?type=${activeContestType}&subject=${encodeURIComponent(selectedSubject)}&grade=${encodeURIComponent(selectedGrade)}`
        );
        const data = await res.json();
        setContestActive(Boolean(data.active));
      } catch {}
    };
    poll();
    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, [activeContestType, selectedSubject, selectedGrade]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const register = async () => {
    if (!form.name.trim() || !form.school.trim() || !form.phone.trim() || !selectedGrade) {
      setMessage('❌ Please enter your full name, school name, grade (6–9), and M-Pesa phone number.');
      return;
    }
    setIsSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/contest/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          school: form.school.trim(),
          phoneNumber: form.phone.trim(),
          grade: selectedGrade,
          subject: selectedSubject,
          contestType: activeContestType,
          refId: referrer?.id,
          refName: referrer?.name,
          refPhone: referrer?.phone,
          refSchool: referrer?.school,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setParticipantId(data.participantId);
        window.localStorage.setItem(storagePidKey, data.participantId);
        setPaymentStatus('pending');
        setMessage(
          `✅ STK push sent for ${selectedGrade} ${selectedSubject} (KSh ${feeKes})! Check your phone, enter your M-Pesa PIN, and wait for confirmation.`
        );
        if (data.whatsappUrl) setWhatsappUrl(data.whatsappUrl);
      } else {
        setMessage(`❌ ${data.message || 'Registration failed. Please try again.'}`);
      }
    } catch {
      setMessage('❌ Network error. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const startContest = () => {
    const query = `type=${activeContestType}&subject=${encodeURIComponent(selectedSubject)}&grade=${encodeURIComponent(selectedGrade)}`;
    const url = participantId ? `/contest/test?pid=${participantId}&${query}` : `/contest/test?${query}`;
    router.push(url);
  };

  const activateContest = async () => {
    const res = await fetch('/api/contest/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contestType: activeContestType }),
    });
    const r = await res.json();
    alert(r.message || r.error || 'Done');
  };

  return (
    <div className="max-w-4xl mx-auto p-4">
      <ContestAnthemPlayer autoStart={true} />

      {/* ── TEST TYPE & LEVEL SWITCHER (NATIONAL KSh 500 vs WEEKLY KSh 50) ── */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-slate-100 border rounded-xl p-2.5">
        <div className="flex flex-wrap gap-1.5">
          {(['primary', 'junior', 'senior'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setSchoolLevel(lvl);
                const grades = lvl === 'primary' ? PRIMARY_GRADES : lvl === 'senior' ? SENIOR_GRADES : JUNIOR_GRADES;
                const subjs = lvl === 'primary' ? PRIMARY_SUBJECTS : lvl === 'senior' ? SENIOR_SUBJECTS : JUNIOR_SUBJECTS;
                setSelectedGrade(grades[0]);
                setSelectedSubject(subjs[0].name);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
                schoolLevel === lvl ? 'bg-blue-700 text-white' : 'bg-white border text-slate-800'
              }`}
            >
              {lvl === 'primary' ? '🎒 Primary (1–6)' : lvl === 'senior' ? '🎓 Senior (10–12)' : '📘 Junior (6–9)'}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setIsWeekly(false)}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              !isWeekly ? 'bg-amber-400 text-slate-950' : 'bg-white border text-slate-800'
            }`}
          >
            🏆 National Contest (KSh 500)
          </button>
          <button
            type="button"
            onClick={() => setIsWeekly(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${
              isWeekly ? 'bg-purple-700 text-white' : 'bg-white border text-slate-800'
            }`}
          >
            🌙 Weekly Friday Test (KSh 50 • 1st: KSh 1,500 Voucher)
          </button>
        </div>
      </div>

      {/* ── FIRST 100 FOUNDING STUDENTS LIVE PROGRESS + VIRAL GROUP BLAST ── */}
      {!isWeekly && (
        <div className="mb-5">
          <ContestFirst100Banner inviteUrl={uniqueInviteUrl} />
        </div>
      )}

      {/* ── TOP HERO ── */}
      <div
        className="mb-6 rounded-2xl text-white text-center p-6"
        style={{
          background: isWeekly
            ? 'linear-gradient(135deg, #311b92 0%, #4a148c 50%, #6a1b9a 100%)'
            : 'linear-gradient(135deg, #1a237e 0%, #0d47a1 50%, #1565c0 100%)',
        }}
      >
        <div className="text-4xl mb-2">{isWeekly ? '🌙' : '🏆'}</div>
        <h1 className="text-3xl font-extrabold mb-1 tracking-tight">{pageTitle}</h1>
        <p className="text-blue-200 mb-4 text-sm">
          {isWeekly
            ? 'Held Every Friday at Night · Grades 6, 7, 8 & 9 · All Subjects · KSh 50 per Test · 100 Marks · 2 Hours'
            : isPrimary
              ? 'Primary School (Grades 1–6 Levels) · All Subjects · KSh 500 per Subject Test · 100 Marks · 2 Hours'
              : isSenior
                ? 'Senior School (Grades 10–12 Levels) · All Subjects · KSh 500 per Subject Test · 100 Marks · 2 Hours'
                : 'All Subjects (Grade 6, 7, 8 & 9 Levels) · KSh 500 per Subject Test · 100 Marks · 2 Hours'}
        </p>

        {/* Rewards */}
        {isWeekly ? (
          <div className="max-w-md mx-auto mb-5 text-sm">
            <div className="bg-yellow-400 text-gray-900 rounded-xl p-4 shadow">
              <div className="text-2xl">🥇</div>
              <div className="font-extrabold text-base">1st Place Winner Gift</div>
              <div className="text-lg font-black">KSh 1,500 Shopping Voucher!</div>
              <div className="text-xs font-semibold mt-1">Held Every Friday Night · Top Referrer Wins KSh 1,000</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5 text-sm">
            <div className="bg-yellow-400 text-gray-900 rounded-xl p-3">
              <div className="text-2xl">🥇</div>
              <div className="font-bold">1st Place</div>
              <div>Brand-new Laptop</div>
              <div>KSh 20,000 School Fee</div>
              <div>New School Uniform</div>
            </div>
            <div className="bg-gray-200 text-gray-900 rounded-xl p-3">
              <div className="text-2xl">🥈</div>
              <div className="font-bold">2nd Place</div>
              <div>KSh 10,000</div>
              <div>School Uniform</div>
            </div>
            <div className="bg-orange-300 text-gray-900 rounded-xl p-3">
              <div className="text-2xl">🥉</div>
              <div className="font-bold">3rd Place</div>
              <div>KSh 5,000</div>
              <div>School Uniform</div>
            </div>
          </div>
        )}

        {contestActive ? (
          <button
            onClick={startContest}
            className="w-full text-xl font-extrabold py-4 px-8 rounded-xl cursor-pointer"
            style={{ background: '#00e676', color: '#000' }}
          >
            🚀 {isWeekly ? 'WEEKLY CHALLENGE' : 'NATIONAL CONTEST'} – START {selectedGrade.toUpperCase()} {selectedSubject.toUpperCase()} TEST NOW
          </button>
        ) : (
          <div className="bg-black bg-opacity-30 rounded-xl py-3 px-4">
            <p className="text-blue-100 font-semibold">
              ⏳ The <strong>{selectedGrade} {selectedSubject}</strong> {isWeekly ? 'Weekly Friday Night Challenge' : 'National Contest'} test is almost here!
            </p>
            <p className="text-blue-200 text-sm mt-1">
              Register and complete your KSh {feeKes} payment below — the test will open {isWeekly ? 'on Friday night once set' : 'soon'}.
            </p>
          </div>
        )}
      </div>

      {/* ── GRADE & SUBJECT SELECTION ── */}
      <section className="mb-6 p-4 border rounded-xl bg-white shadow-sm space-y-4">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <h2 className="text-lg font-bold">🎓 Step 1: Select Your Grade Level</h2>
            <span className="inline-block bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
              {CONTEST_GRADES[0]} – {CONTEST_GRADES[CONTEST_GRADES.length - 1]} Supported
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CONTEST_GRADES.map((g) => {
              const active = selectedGrade === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSelectedGrade(g)}
                  className={`py-2.5 px-3 rounded-xl border font-bold text-sm transition cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                      : 'border-gray-200 bg-gray-50 text-gray-800 hover:border-blue-400'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <h2 className="text-lg font-bold">
              📚 Step 2: Select Subject {isWeekly ? 'Weekly Challenge' : 'National Contest'} Test ({selectedGrade})
            </h2>
            <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">
              Each Subject Test: KSh {feeKes}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {CONTEST_SUBJECTS.map((subj) => {
              const isSelected = selectedSubject === subj.name;
              return (
                <button
                  key={subj.name}
                  type="button"
                  onClick={() => setSelectedSubject(subj.name)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50 ring-2 ring-blue-600'
                      : 'border-gray-200 hover:border-blue-400 bg-gray-50'
                  }`}
                >
                  <div className="text-xl mb-1">{subj.icon}</div>
                  <div className="font-bold text-xs sm:text-sm leading-tight text-gray-900">{subj.name}</div>
                  <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                    {selectedGrade} • KSh {feeKes}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Instructions ── */}
      <section className="mb-6 p-4 border rounded-xl bg-gray-50">
        <h2 className="text-lg font-bold mb-2">
          📋 {isWeekly ? 'Weekly Friday Night Challenge Instructions' : 'Contest Instructions'}
        </h2>
        <ul className="list-disc ml-5 space-y-1 text-sm">
          {isWeekly && (
            <li>Held <strong>every Friday at night</strong>. Number 1 wins a <strong>KSh 1,500 Shopping Voucher</strong>!</li>
          )}
          <li>Select your <strong>Grade ({CONTEST_GRADES.join(', ')})</strong> and subject test above and pay <strong>KSh {feeKes}</strong> via M-Pesa STK Push to be placed into the right test.</li>
          <li>Immediately after payment, you will be notified that the test is almost here and will open soon.</li>
          <li>The test is timed at <strong>2 hours</strong> and is worth <strong>100 marks</strong>.</li>
          <li>For structured questions, write your answers clearly in your exercise book, take clear photos, and upload them for auto-marking.</li>
          <li>Public positions and marks scored by each student will be posted on the leaderboard.</li>
        </ul>
      </section>

      {/* ── Registration Form ── */}
      <section className="mb-6 p-4 border rounded-xl bg-white">
        <h2 className="text-lg font-bold mb-3">
          📝 Register &amp; Pay — <span className="text-blue-700">{selectedGrade} {selectedSubject} (KSh {feeKes})</span>
        </h2>
        {referrer && (
          <div className="mb-3 p-3 rounded-lg bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-950 font-semibold">
            🤝 Referred by: <strong>{referrer.name}</strong>
            {referrer.phone ? ` (${referrer.phone})` : ''}
            {referrer.school ? ` — ${referrer.school}` : ''}
          </div>
        )}
        <div className="grid gap-3">
          <input
            name="name"
            placeholder="Full Learner Name"
            className="border p-3 rounded-lg w-full"
            value={form.name}
            onChange={handleChange}
          />
          <input
            name="school"
            placeholder="School Name"
            className="border p-3 rounded-lg w-full"
            value={form.school}
            onChange={handleChange}
          />
          <select
            name="grade"
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            className="border p-3 rounded-lg w-full bg-white"
          >
            {CONTEST_GRADES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <input
            name="phone"
            placeholder="M-Pesa Phone (e.g. 0712345678)"
            className="border p-3 rounded-lg w-full"
            value={form.phone}
            onChange={handleChange}
          />
          <button
            onClick={register}
            disabled={isSubmitting}
            className="w-full bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold py-3 rounded-lg text-lg cursor-pointer"
          >
            {isSubmitting
              ? `⏳ Sending M-Pesa STK Push for ${selectedGrade} ${selectedSubject}...`
              : `💳 Register for ${selectedGrade} ${selectedSubject} & Pay KSh ${feeKes} via M-Pesa`}
          </button>
        </div>

        {message && (
          <p className={`mt-3 p-3 rounded-lg text-sm font-medium ${message.startsWith('✅') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {message}
          </p>
        )}

        {paymentStatus && (
          <div className="mt-2 p-3 rounded-lg border bg-amber-50 text-sm">
            Payment status: <strong className={paymentStatus === 'confirmed' ? 'text-green-700' : 'text-orange-600'}>{paymentStatus}</strong>
            {paymentStatus === 'confirmed' && ` ✅ – Payment confirmed for ${selectedGrade} ${selectedSubject}! The test is almost here — stay ready, it will open soon.`}
            {paymentStatus === 'pending' && ' – ⏳ Waiting for M-Pesa confirmation… Please enter your M-Pesa PIN on your phone and wait.'}
            {paymentStatus === 'failed' && ' ❌ – Payment was not completed. Please try again.'}
            {paymentStatus === 'confirmed' && (
              <div className="mt-2">
                <a
                  href={`/api/contest/certificate/${participantId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2 rounded-lg text-xs"
                >
                  🏅 Download My Certificate (PDF)
                </a>
              </div>
            )}
          </div>
        )}

        {whatsappUrl && (
          <div className="mt-3 p-3 bg-green-50 rounded-lg">
            <p className="text-sm font-medium text-green-800 mb-1">After payment, send your WhatsApp registration message:</p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              📱 Send WhatsApp Registration
            </a>
          </div>
        )}

        <div className="mt-4 pt-3 border-t flex flex-wrap gap-2">
          <button
            onClick={activateContest}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm py-2 px-4 rounded-lg cursor-pointer"
          >
            ⚡ Activate {isWeekly ? 'Weekly Challenge' : 'Contest'} (Admin)
          </button>
          <button
            onClick={() => router.push(`/contest/leaderboard?type=${activeContestType}`)}
            className="bg-gray-800 hover:bg-gray-900 text-white text-sm py-2 px-4 rounded-lg cursor-pointer"
          >
            🏅 View Public Leaderboard
          </button>
        </div>
      </section>

      {/* ── VIRAL REFERRAL REWARD ── */}
      <section className="mb-6 p-4 border-2 border-emerald-500 rounded-xl bg-emerald-50 space-y-3">
        <div>
          <span className="inline-block bg-amber-400 text-slate-950 text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full mb-1">
            {isWeekly
              ? '🎁 TOP REFERRER REWARD: KSh 1,000!'
              : '👟 TOP REFERRER REWARD: KSh 2,000 + BRAND NEW SHOES!'}
          </span>
          <h2 className="text-lg font-bold text-emerald-950">
            📣 Invite Fellow Learners With Your Unique Referral Link
          </h2>
          <p className="text-sm text-emerald-900">
            The learner who refers the most fellow learners who <strong>pay and are confirmed</strong> wins{' '}
            <strong>{isWeekly ? 'KSh 1,000' : 'KSh 2,000 + Brand New Shoes'}</strong>! Every friend who registers via your link automatically records your <strong>Phone Number &amp; School</strong>.
          </p>
        </div>

        {!participantId && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-3 rounded-lg border border-emerald-200">
            <input
              type="text"
              placeholder="Your Name (for referral link)"
              value={myRefInput.name}
              onChange={(e) => setMyRefInput({ ...myRefInput, name: e.target.value })}
              className="border rounded px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Your Phone (e.g. 0712345678)"
              value={myRefInput.phone}
              onChange={(e) => setMyRefInput({ ...myRefInput, phone: e.target.value })}
              className="border rounded px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Your School Name"
              value={myRefInput.school}
              onChange={(e) => setMyRefInput({ ...myRefInput, school: e.target.value })}
              className="border rounded px-2.5 py-1.5 text-xs"
            />
          </div>
        )}

        <div className="bg-white border border-emerald-300 rounded-lg p-2.5 text-xs font-mono break-all text-slate-800">
          Your Unique Link: <strong>{shareUrl}</strong>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-green-600 hover:bg-green-700 text-white text-sm font-bold py-2 px-4 rounded-lg"
          >
            💬 Share on WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold py-2 px-4 rounded-lg"
          >
            📘 Share on Facebook
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-black hover:bg-gray-800 text-white text-sm font-bold py-2 px-4 rounded-lg"
          >
            𝕏 Share on X
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(shareUrl);
              setCopiedInvite(true);
              setTimeout(() => setCopiedInvite(false), 3000);
            }}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold py-2 px-4 rounded-lg cursor-pointer"
          >
            {copiedInvite ? '✅ Invite Link Copied!' : '🔗 Copy Invite Link'}
          </button>
        </div>
      </section>
    </div>
  );
}
