'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Link2,
  Loader2,
  Printer,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';

interface GeneratedBundle {
  provider: string;
  jobTitle: string;
  companyName: string;
  keyRequirementsMatched: string[];
  cvMarkdown: string;
  resumeMarkdown: string;
  coverPitch: string;
  fetchNote?: string;
}

export default function CvResumeGeneratorButton({
  compact = false,
}: {
  compact?: boolean;
}) {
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

  const [step, setStep] = useState<'FORM' | 'PAYING' | 'GENERATING' | 'DONE'>('FORM');
  const [checkoutRequestId, setCheckoutRequestId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [bundle, setBundle] = useState<GeneratedBundle | null>(null);
  const [activeDoc, setActiveDoc] = useState<'CV' | 'RESUME' | 'PITCH'>('CV');
  const [copiedDoc, setCopiedDoc] = useState<string>('');

  const runGenerate = async (paidCheckoutId: string) => {
    setStep('GENERATING');
    setErrorMsg('');
    setStatusMsg('Reading job requirements from your link and crafting your tailored CV & Resume...');
    try {
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          checkoutRequestId: paidCheckoutId,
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
        setErrorMsg(data.error || 'Failed to generate CV & Resume.');
        setStep('PAYING');
        return;
      }
      setBundle(data);
      setStep('DONE');
      setStatusMsg('');
    } catch {
      setErrorMsg('Network error while generating your CV & Resume.');
      setStep('PAYING');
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
          void runGenerate(checkoutRequestId);
        } else if (
          data?.status === 'FAILED' ||
          data?.status === 'CANCELLED' ||
          data?.status === 'CANCELED'
        ) {
          clearInterval(timer);
          setErrorMsg('M-Pesa payment was cancelled or failed. Please try again.');
          setStep('FORM');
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

  const handleStartCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!jobUrl.trim() && !jobDescription.trim()) {
      setErrorMsg('Please paste the job link (or job requirements).');
      return;
    }
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg('Please enter your Full Name, Email, and M-Pesa Phone Number first.');
      return;
    }

    setStep('PAYING');
    setStatusMsg('Sending KSh 1,500 M-Pesa STK Push to your phone...');
    try {
      const res = await fetch('/api/mpesa/stkpush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phone.trim(),
          serviceType: 'CV_RESUME_GENERATOR',
          buyerName: fullName.trim(),
          bookTitle: `AI Tailored CV & Resume (${fullName.trim()}) — KSh 1,500`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.checkoutRequestId) {
        setErrorMsg(data?.error || 'Could not start M-Pesa STK Push. Check your Safaricom number.');
        setStep('FORM');
        return;
      }
      setCheckoutRequestId(data.checkoutRequestId);
      setStatusMsg(
        `Check your phone (${phone.trim()}) and enter your M-Pesa PIN for KSh 1,500. Both your CV & Resume will generate automatically!`
      );
    } catch {
      setErrorMsg('Network error starting M-Pesa STK Push.');
      setStep('FORM');
    }
  };

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedDoc(label);
    setTimeout(() => setCopiedDoc(''), 2000);
  };

  const handleDownloadText = (filename: string, text: string) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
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
        <span>Paste Job Link → Generate Best CV &amp; Resume (KSh 1,500)</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] overflow-y-auto text-slate-900">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-700 via-purple-700 to-fuchsia-700 text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  AI Job-Link CV &amp; Resume Generator
                </h3>
                <p className="text-xs text-indigo-100 mt-0.5">
                  Reads your target job link &amp; generates BOTH an ATS Full CV + 1-Page Executive Resume (KSh 1,500)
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
                <form onSubmit={handleStartCheckout} className="space-y-4">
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
                      placeholder="Optional: paste key job requirements if the job page requires login..."
                      className="w-full px-3 py-2 text-xs bg-white border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                    <p className="text-xs font-black text-slate-900 uppercase tracking-wide">
                      2. Your Contact Information (Used on Your CV, Resume &amp; M-Pesa STK Push)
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
                        placeholder="M-Pesa Phone (e.g. 0712345678) *"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="City / Country (e.g. Nairobi, Kenya)"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Current Role / Profession (e.g. Teacher, Developer)"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        value={education}
                        onChange={(e) => setEducation(e.target.value)}
                        placeholder="Highest Education (e.g. B.Ed Science, Kenyatta Univ.)"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <input
                      type="text"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="Key Skills (comma-separated, e.g. Data Analysis, Teaching, React, Writing)"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                    <textarea
                      rows={3}
                      value={experienceSummary}
                      onChange={(e) => setExperienceSummary(e.target.value)}
                      placeholder="Brief experience / achievements (or paste your existing CV text so we tailor it cleanly)..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm py-3.5 px-5 rounded-xl shadow-md transition cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Pay KSh 1,500 via M-Pesa &amp; Generate Both CV + Resume</span>
                  </button>
                </form>
              )}

              {step === 'PAYING' && (
                <div className="text-center py-6 space-y-4">
                  <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto" />
                  <div className="space-y-1">
                    <h4 className="font-black text-base text-slate-900">Waiting for M-Pesa Confirmation (KSh 1,500)</h4>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">{statusMsg}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void runGenerate(checkoutRequestId)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer"
                    >
                      I&apos;ve Paid — Verify &amp; Generate Now
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep('FORM')}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                    >
                      Edit Details
                    </button>
                  </div>
                </div>
              )}

              {step === 'GENERATING' && (
                <div className="text-center py-8 space-y-3">
                  <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
                  <h4 className="font-black text-base text-slate-900">Generating Your Tailored CV &amp; Resume...</h4>
                  <p className="text-xs text-slate-600">{statusMsg}</p>
                </div>
              )}

              {step === 'DONE' && bundle && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 space-y-1">
                      <p className="font-black">
                        Generated for {bundle.jobTitle} ({bundle.companyName})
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
                          activeDoc === tab
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {tab === 'CV'
                          ? '1. Full ATS CV'
                          : tab === 'RESUME'
                            ? '2. 1-Page Resume'
                            : '3. Cover Pitch'}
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
                      <div className="space-y-2.5">
                        <pre className="whitespace-pre-wrap font-sans text-xs bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-80 overflow-y-auto leading-relaxed">
                          {currentText}
                        </pre>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(activeDoc, currentText)}
                            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>{copiedDoc === activeDoc ? 'Copied!' : 'Copy Text'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadText(filename, currentText)}
                            className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print / Save PDF</span>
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
