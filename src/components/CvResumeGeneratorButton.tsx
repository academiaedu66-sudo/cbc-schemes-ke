'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Link2,
  Loader2,
  Lock,
  Printer,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { formatCvPromoRemaining, isCvFreePromoActive } from '@/lib/cv-promo';

interface PreviewBundle {
  previewId: string;
  jobTitle: string;
  companyName: string;
  keyRequirementsMatched: string[];
  cvPreview: string;
  resumePreview: string;
}

interface FullBundle {
  jobTitle: string;
  companyName: string;
  keyRequirementsMatched: string[];
  cvMarkdown: string;
  resumeMarkdown: string;
  coverPitch: string;
}

function renderColouredMarkdown(md: string) {
  return md.split('\n').map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    if (trimmed.startsWith('# ')) {
      return (
        <h2 key={idx} className="text-lg font-black text-indigo-900 tracking-tight border-b-2 border-indigo-500 pb-1">
          {trimmed.slice(2)}
        </h2>
      );
    }
    if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
      const heading = trimmed.replace(/^#{2,3}\s+/, '');
      return (
        <h3
          key={idx}
          className="text-xs font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 border-l-4 border-emerald-500 px-2.5 py-1 rounded-r-md mt-2"
        >
          {heading}
        </h3>
      );
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={idx} className="flex items-start gap-2 text-xs text-slate-800 pl-1">
          <span className="text-indigo-600 font-black mt-0.5">•</span>
          <span>{trimmed.slice(2).replace(/\*\*/g, '')}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="text-xs text-slate-700 leading-relaxed">
        {trimmed.replace(/\*\*/g, '')}
      </p>
    );
  });
}

function openColouredPdfPrint(title: string, candidateName: string, contactLine: string, markdown: string) {
  const win = window.open('', '_blank', 'width=900,height=1050');
  if (!win) {
    window.print();
    return;
  }
  const htmlLines = markdown
    .split('\n')
    .map((line) => {
      const t = line.trim();
      if (!t) return '<div style="height:8px"></div>';
      if (t.startsWith('# ')) return `<h1 style="margin:0 0 6px;font-size:22px;color:#1e1b4b;">${t.slice(2)}</h1>`;
      if (t.startsWith('## ') || t.startsWith('### ')) {
        return `<h2 style="margin:14px 0 6px;padding:5px 10px;background:#ecfdf5;border-left:4px solid #059669;color:#065f46;font-size:12px;text-transform:uppercase;letter-spacing:0.06em;">${t.replace(/^#{2,3}\s+/, '')}</h2>`;
      }
      if (t.startsWith('- ') || t.startsWith('* ')) {
        return `<div style="display:flex;gap:8px;margin:3px 0;font-size:12.5px;color:#1e293b;"><span style="color:#4f46e5;font-weight:900;">•</span><span>${t.slice(2).replace(/\*\*/g, '')}</span></div>`;
      }
      return `<p style="margin:4px 0;font-size:12.5px;line-height:1.55;color:#334155;">${t.replace(/\*\*/g, '')}</p>`;
    })
    .join('');

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${candidateName} - ${title}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 24px; background: #f8fafc; }
    .sheet { max-width: 820px; margin: 0 auto; background: #fff; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; }
    .banner { background: linear-gradient(135deg, #312e81 0%, #065f46 100%); color: #fff; padding: 22px 28px; }
    .banner h1 { margin: 0; font-size: 22px; letter-spacing: 0.02em; }
    .banner p { margin: 6px 0 0; font-size: 12px; color: #d1fae5; }
    .content { padding: 22px 28px; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="banner">
      <h1>${candidateName}</h1>
      <p>${contactLine}</p>
    </div>
    <div class="content">${htmlLines}</div>
  </div>
  <script>setTimeout(() => { window.print(); }, 350);</script>
</body>
</html>`);
  win.document.close();
}

export default function CvResumeGeneratorButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Nairobi, Kenya');
  const [headline, setHeadline] = useState('');
  const [skills, setSkills] = useState('');
  const [education, setEducation] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');

  const [step, setStep] = useState<'FORM' | 'PREVIEW' | 'PAYING' | 'DONE'>('FORM');
  const [busyPreview, setBusyPreview] = useState(false);
  const [preview, setPreview] = useState<PreviewBundle | null>(null);
  const [bundle, setBundle] = useState<FullBundle | null>(null);
  const [checkoutRequestId, setCheckoutRequestId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeDoc, setActiveDoc] = useState<'CV' | 'RESUME' | 'PITCH'>('CV');
  const [copiedDoc, setCopiedDoc] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const freePromo = isCvFreePromoActive(nowMs);
  const promoLeft = formatCvPromoRemaining(nowMs);

  const unlockFullPdf = async (paidCheckoutId: string) => {
    if (!preview) return;
    setStatusMsg('Payment verified! Unlocking your full coloured CV & Resume PDF...');
    try {
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'unlock',
          previewId: preview.previewId,
          checkoutRequestId: paidCheckoutId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Payment not confirmed yet. Please enter your M-Pesa PIN and retry.');
        return;
      }
      setBundle(data);
      setStep('DONE');
      setStatusMsg('');
      setErrorMsg('');
    } catch {
      setErrorMsg('Network error unlocking full coloured PDF.');
    }
  };

  useEffect(() => {
    if (step !== 'PAYING' || !checkoutRequestId) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/cv-generator', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'check_payment', checkoutRequestId }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data?.paid) {
          clearInterval(timer);
          void unlockFullPdf(checkoutRequestId);
        } else if (data?.status === 'FAILED' || data?.status === 'CANCELLED' || data?.status === 'CANCELED') {
          clearInterval(timer);
          setErrorMsg('M-Pesa payment was cancelled or failed. Try again to unlock the full coloured PDF.');
          setStep('PREVIEW');
        }
      } catch {
        // retry on next tick
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, checkoutRequestId]);

  const handleGeneratePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!jobUrl.trim() && !jobDescription.trim()) {
      setErrorMsg('Please paste the job link (or job requirements).');
      return;
    }
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg('Please enter your Full Name, Email, and Phone Number first.');
      return;
    }

    setBusyPreview(true);
    try {
      try {
        window.localStorage.setItem(
          'cbc_lead_profile',
          JSON.stringify({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim() })
        );
      } catch { }
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'preview',
          jobUrl: jobUrl.trim(),
          jobDescription: jobDescription.trim(),
          profile: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            location: location.trim(),
            headline: headline.trim(),
            skills: skills.trim(),
            education: education.trim(),
            experienceSummary: experienceSummary.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate preview from that job link.');
        return;
      }
      if (data?.unlocked && data?.cvMarkdown && data?.resumeMarkdown) {
        setBundle(data);
        setStep('DONE');
        return;
      }
      setPreview(data);
      setStep('PREVIEW');
    } catch {
      setErrorMsg('Network error reading job link.');
    } finally {
      setBusyPreview(false);
    }
  };

  const handleStartStkPayment = async () => {
    setErrorMsg('');
    setStep('PAYING');
    setStatusMsg(`Sending KSh 1,500 M-Pesa STK Push to ${phone.trim()}...`);
    try {
      const res = await fetch('/api/mpesa/stkpush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phone.trim(),
          serviceType: 'CV_RESUME_GENERATOR',
          buyerName: fullName.trim(),
          bookTitle: `Coloured CV & Resume PDF (${fullName.trim()}) — KSh 1,500`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.checkoutRequestId) {
        setErrorMsg(data?.error || 'Could not initiate M-Pesa STK Push. Check your Safaricom number.');
        setStep('PREVIEW');
        return;
      }
      setCheckoutRequestId(data.checkoutRequestId);
      setStatusMsg(
        `Check your phone (${phone.trim()}) and enter your M-Pesa PIN for KSh 1,500 to unlock the full coloured CV & Resume PDF!`
      );
    } catch {
      setErrorMsg('Network error initiating M-Pesa STK Push.');
      setStep('PREVIEW');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMsg('');
          setOpen(true);
        }}
        className={
          compact
            ? 'inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer'
            : 'w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 hover:from-indigo-700 hover:via-purple-700 hover:to-fuchsia-700 text-white font-black text-sm px-5 py-3.5 rounded-2xl shadow-lg transition cursor-pointer'
        }
      >
        <Sparkles className="w-4 h-4 shrink-0" />
        <span suppressHydrationWarning>
          {freePromo
            ? 'Paste Job Link → Generate Best CV & Resume (FREE Today — 24h Offer)'
            : 'Paste Job Link → Generate Best CV & Resume (KSh 1,500)'}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] overflow-y-auto text-slate-900">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-700 via-purple-700 to-emerald-700 text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Coloured AI Job-Link CV &amp; Resume Generator
                </h3>
                <p className="text-xs text-indigo-100 mt-0.5" suppressHydrationWarning>
                  {freePromo
                    ? `🎉 FREE for 24 hours (${promoLeft}) • Full coloured CV + 1-Page Resume PDF free today (normally KSh 1,500)`
                    : 'Preview 25% free • Unlock & download the full coloured CV + Resume PDF for KSh 1,500'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                  {errorMsg}
                </div>
              )}

              {step === 'FORM' && (
                <form onSubmit={handleGeneratePreview} className="space-y-4">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 space-y-2.5">
                    <label className="block text-xs font-black text-indigo-950 uppercase tracking-wide">
                      1. Paste the Job Link You Are Applying For
                    </label>
                    <div className="relative">
                      <Link2 className="w-4 h-4 text-indigo-500 absolute left-3 top-3" />
                      <input
                        type="url"
                        value={jobUrl}
                        onChange={(e) => setJobUrl(e.target.value)}
                        placeholder="https://company.com/careers/job-opening..."
                        className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Optional: paste job requirements if the link requires login..."
                      className="w-full px-3 py-2 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                    <p className="text-xs font-black text-slate-900 uppercase tracking-wide" suppressHydrationWarning>
                      {freePromo
                        ? '2. Your Contact Information (Used on Your CV & Resume)'
                        : '2. Your Contact Information (Used on Your CV, Resume & M-Pesa)'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Full Name *"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email Address *"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={
                          freePromo
                            ? 'Phone Number (e.g. 0712345678) *'
                            : 'M-Pesa Phone (e.g. 0712345678) *'
                        }
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Target Country / City (e.g. Nairobi, Kenya)"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>

                    <p className="text-[11px] text-slate-600">
                      We automatically read the job link and draft your tailored Headline, Skills, Experience &amp; Education for your target country.
                    </p>

                    <details className="text-xs text-slate-700">
                      <summary className="cursor-pointer font-bold text-indigo-700 hover:underline">
                        Optional: Add your own Education, Skills or Experience
                      </summary>
                      <div className="mt-2.5 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={headline}
                            onChange={(e) => setHeadline(e.target.value)}
                            placeholder="Current Role (optional)"
                            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                          />
                          <input
                            type="text"
                            value={education}
                            onChange={(e) => setEducation(e.target.value)}
                            placeholder="Your School / University (optional)"
                            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                          />
                        </div>
                        <input
                          type="text"
                          value={skills}
                          onChange={(e) => setSkills(e.target.value)}
                          placeholder="Key Skills (optional)"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <textarea
                          rows={2}
                          value={experienceSummary}
                          onChange={(e) => setExperienceSummary(e.target.value)}
                          placeholder="Your experience / achievements (optional)..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                      </div>
                    </details>
                  </div>

                  <button
                    type="submit"
                    disabled={busyPreview}
                    className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white font-black text-sm py-3.5 px-5 rounded-xl shadow-md transition cursor-pointer disabled:opacity-60"
                  >
                    {busyPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span suppressHydrationWarning>
                      {busyPreview
                        ? 'Reading Job Link & Drafting...'
                        : freePromo
                          ? 'Generate Full Coloured CV & Resume PDF (FREE Today)'
                          : 'Generate Coloured CV & Resume Preview (Free)'}
                    </span>
                  </button>
                </form>
              )}

              {(step === 'PREVIEW' || step === 'PAYING') && preview && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(['CV', 'RESUME'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveDoc(tab)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                          activeDoc === tab ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tab === 'CV' ? 'Full Coloured CV (25% Preview)' : '1-Page Coloured Resume (25% Preview)'}
                      </button>
                    ))}
                  </div>

                  {/* Coloured Quarter-Way Preview Card */}
                  <div className="rounded-2xl overflow-hidden border-2 border-indigo-200 shadow-md bg-white">
                    <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-emerald-800 text-white px-5 py-4">
                      <h4 className="font-black text-base tracking-wide">{fullName}</h4>
                      <p className="text-[11px] text-emerald-200 mt-0.5">
                        {location} • {phone} • {email}
                      </p>
                    </div>
                    <div className="p-4 space-y-2">
                      {renderColouredMarkdown(activeDoc === 'RESUME' ? preview.resumePreview : preview.cvPreview)}

                      {/* Blurred 75% Locked Section */}
                      <div className="relative mt-3 rounded-xl border border-indigo-100 bg-slate-50 p-4 overflow-hidden">
                        <div className="blur-xs select-none opacity-45 space-y-2 pointer-events-none">
                          <div className="h-3 bg-emerald-200 rounded w-1/3" />
                          <div className="h-2.5 bg-slate-300 rounded w-full" />
                          <div className="h-2.5 bg-slate-300 rounded w-5/6" />
                          <div className="h-3 bg-indigo-200 rounded w-1/4 mt-3" />
                          <div className="h-2.5 bg-slate-300 rounded w-11/12" />
                          <div className="h-2.5 bg-slate-300 rounded w-4/5" />
                        </div>
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center space-y-2.5">
                          <Lock className="w-6 h-6 text-indigo-700" />
                          <p className="text-xs font-black text-slate-900">
                            75% Remaining Locked — Unlock Full Coloured CV &amp; Resume PDF (KSh 1,500)
                          </p>
                          {step === 'PREVIEW' ? (
                            <button
                              type="button"
                              onClick={() => void handleStartStkPayment()}
                              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-5 py-2.5 rounded-xl shadow cursor-pointer"
                            >
                              <Smartphone className="w-4 h-4" />
                              <span>Pay KSh 1,500 via M-Pesa STK Push to View Whole PDF</span>
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{statusMsg}</span>
                              </div>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => void unlockFullPdf(checkoutRequestId)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2 rounded-xl cursor-pointer"
                                >
                                  I&apos;ve Entered PIN — Unlock Whole PDF
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 'DONE' && bundle && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 space-y-1">
                      <p className="font-black">
                        Unlocked Full Coloured CV &amp; Resume for {bundle.jobTitle} ({bundle.companyName})
                      </p>
                      {bundle.keyRequirementsMatched.length > 0 && (
                        <p>
                          <span className="font-bold">Matched requirements:</span>{' '}
                          {bundle.keyRequirementsMatched.join(' • ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['CV', 'RESUME', 'PITCH'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveDoc(tab)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                          activeDoc === tab ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {tab === 'CV' ? '1. Full Coloured CV' : tab === 'RESUME' ? '2. 1-Page Coloured Resume' : '3. Cover Pitch'}
                      </button>
                    ))}
                  </div>

                  {(() => {
                    const currentText =
                      activeDoc === 'CV'
                        ? bundle.cvMarkdown
                        : activeDoc === 'RESUME'
                          ? bundle.resumeMarkdown
                          : bundle.coverPitch;
                    const filename =
                      activeDoc === 'CV'
                        ? `${fullName.replace(/\s+/g, '_') || 'Candidate'}_CV.md`
                        : activeDoc === 'RESUME'
                          ? `${fullName.replace(/\s+/g, '_') || 'Candidate'}_Resume.md`
                          : `${fullName.replace(/\s+/g, '_') || 'Candidate'}_Cover_Pitch.txt`;

                    return (
                      <div className="space-y-3">
                        <div className="rounded-2xl overflow-hidden border-2 border-indigo-200 shadow-sm bg-white">
                          <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-emerald-800 text-white px-5 py-4">
                            <h4 className="font-black text-base">{fullName}</h4>
                            <p className="text-[11px] text-emerald-200 mt-0.5">
                              {location} • {phone} • {email}
                            </p>
                          </div>
                          <div className="p-4 max-h-80 overflow-y-auto space-y-2">
                            {renderColouredMarkdown(currentText)}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openColouredPdfPrint(
                                activeDoc === 'RESUME' ? 'Resume' : 'Curriculum Vitae',
                                fullName,
                                `${location} • ${phone} • ${email}`,
                                currentText
                              )
                            }
                            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 text-white text-xs font-black px-4 py-2 rounded-xl cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Save / Print Coloured PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(currentText);
                              setCopiedDoc(activeDoc);
                              setTimeout(() => setCopiedDoc(''), 2000);
                            }}
                            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedDoc === activeDoc ? 'Copied!' : 'Copy Text'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const blob = new Blob([currentText], { type: 'text/markdown;charset=utf-8' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = filename;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
