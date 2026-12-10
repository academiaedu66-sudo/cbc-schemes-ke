'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Send,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';

interface CoachAnswer {
  question: string;
  directAnswer: string;
  keyPoints: string[];
  star: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  followUpTip: string;
  provider?: string;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal?: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MAX_FREE_TRIALS = 2;
const MONTHLY_PRICE_USD = 20;
const MONTHLY_PRICE_KES = 2600;
const TRIALS_STORAGE_KEY = 'cbc_interview_trials_used';
const SUB_STORAGE_KEY = 'cbc_interview_sub_until';

export default function InterviewCoachButton({
  compact = false,
  hero = false,
}: {
  compact?: boolean;
  hero?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [roleTitle, setRoleTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [resumeContext, setResumeContext] = useState('');
  const [question, setQuestion] = useState('');
  const [listening, setListening] = useState(false);
  const [autoAnswer, setAutoAnswer] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [latest, setLatest] = useState<CoachAnswer | null>(null);
  const [history, setHistory] = useState<CoachAnswer[]>([]);
  const [copied, setCopied] = useState(false);

  // 2 Free Interview Trials + $20/mo (KSh 2,600) M-Pesa STK Push Subscription
  const [trialsUsed, setTrialsUsed] = useState(0);
  const [sessionCounted, setSessionCounted] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subUntilLabel, setSubUntilLabel] = useState('');
  const [showPaywall, setShowPaywall] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [paying, setPaying] = useState(false);
  const [payStatus, setPayStatus] = useState('');
  const [checkoutRequestId, setCheckoutRequestId] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnsweredRef = useRef<string>('');

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const used = Number(window.localStorage.getItem(TRIALS_STORAGE_KEY) || '0') || 0;
        setTrialsUsed(used);
        const untilIso = window.localStorage.getItem(SUB_STORAGE_KEY) || '';
        if (untilIso) {
          const untilMs = Date.parse(untilIso);
          if (Number.isFinite(untilMs) && untilMs > Date.now()) {
            setIsSubscribed(true);
            setSubUntilLabel(new Date(untilMs).toLocaleDateString());
          }
        }
      } catch {
        // ignore storage restrictions
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Poll M-Pesa STK Push subscription confirmation
  useEffect(() => {
    if (!paying || !checkoutRequestId) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/interview-coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'check_subscription', checkoutRequestId }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data?.paid) {
          clearInterval(timer);
          const exp = data.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
          try {
            window.localStorage.setItem(SUB_STORAGE_KEY, exp);
          } catch {
            // ignore
          }
          setIsSubscribed(true);
          setSubUntilLabel(new Date(exp).toLocaleDateString());
          setPaying(false);
          setShowPaywall(false);
          setPayStatus('');
          setErrorMsg('');
        } else if (data?.status === 'FAILED' || data?.status === 'CANCELLED' || data?.status === 'CANCELED') {
          clearInterval(timer);
          setPaying(false);
          setPayStatus('');
          setErrorMsg('M-Pesa payment was cancelled or failed. Please try again.');
        }
      } catch {
        // retry next tick
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [paying, checkoutRequestId]);

  const trialsRemaining = Math.max(0, MAX_FREE_TRIALS - trialsUsed);
  const canUseSession = isSubscribed || sessionCounted || trialsUsed < MAX_FREE_TRIALS;

  const consumeTrialIfNeeded = (): boolean => {
    if (isSubscribed || sessionCounted) return true;
    if (trialsUsed >= MAX_FREE_TRIALS) {
      setShowPaywall(true);
      return false;
    }
    const nextUsed = trialsUsed + 1;
    setTrialsUsed(nextUsed);
    setSessionCounted(true);
    try {
      window.localStorage.setItem(TRIALS_STORAGE_KEY, String(nextUsed));
    } catch {
      // ignore
    }
    return true;
  };

  const askCoach = async (rawQuestion?: string) => {
    if (!consumeTrialIfNeeded()) return;
    const q = (rawQuestion ?? question).trim();
    if (!q || q.length < 3) {
      setErrorMsg('Speak or type an interview question first.');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    lastAnsweredRef.current = q;
    try {
      const res = await fetch('/api/interview-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          roleTitle: roleTitle.trim(),
          companyName: companyName.trim(),
          resumeContext: resumeContext.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.directAnswer) {
        setErrorMsg(data?.error || 'Could not generate an answer right now.');
        return;
      }
      const entry: CoachAnswer = {
        question: q,
        directAnswer: data.directAnswer,
        keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints : [],
        star: data.star || { situation: '', task: '', action: '', result: '' },
        followUpTip: data.followUpTip || '',
        provider: data.provider,
      };
      setLatest(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 12));
    } catch {
      setErrorMsg('Network error contacting the Live Interview Helper.');
    } finally {
      setBusy(false);
    }
  };

  const toggleListening = () => {
    setErrorMsg('');
    if (!listening && !consumeTrialIfNeeded()) return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setErrorMsg('Live speech recognition works best in Chrome or Edge. You can still type questions below.');
      return;
    }

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const clean = transcript.trim();
      if (clean) {
        setQuestion(clean);
        if (autoAnswer) {
          if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
          pauseTimerRef.current = setTimeout(() => {
            if (clean.length >= 10 && clean !== lastAnsweredRef.current) {
              void askCoach(clean);
            }
          }, 1600);
        }
      }
    };
    rec.onerror = (ev) => {
      setErrorMsg(`Microphone error: ${ev.error || 'permission denied'}`);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const handleStartSubscriptionStk = async () => {
    setErrorMsg('');
    if (!mpesaPhone.trim()) {
      setErrorMsg('Enter your Safaricom M-Pesa number (e.g. 0712345678).');
      return;
    }
    setPaying(true);
    setPayStatus(`Sending $${MONTHLY_PRICE_USD} (KSh ${MONTHLY_PRICE_KES.toLocaleString()}/mo) M-Pesa STK Push to ${mpesaPhone.trim()}...`);
    try {
      const res = await fetch('/api/mpesa/stkpush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: mpesaPhone.trim(),
          serviceType: 'LIVE_INTERVIEW_SUBSCRIPTION',
          bookTitle: `LIVE INTERVIEW HELPER — Monthly Subscription ($${MONTHLY_PRICE_USD} / KSh ${MONTHLY_PRICE_KES.toLocaleString()})`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.checkoutRequestId) {
        setErrorMsg(data?.error || 'Could not initiate M-Pesa STK Push. Check your Safaricom number.');
        setPaying(false);
        setPayStatus('');
        return;
      }
      setCheckoutRequestId(String(data.checkoutRequestId));
      setPayStatus('M-Pesa prompt sent! Enter your M-Pesa PIN on your phone to unlock 30 days unlimited access...');
    } catch {
      setErrorMsg('Network error sending M-Pesa STK Push.');
      setPaying(false);
      setPayStatus('');
    }
  };

  const handleManualCheckSub = async () => {
    if (!checkoutRequestId) return;
    try {
      const res = await fetch('/api/interview-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check_subscription', checkoutRequestId }),
      });
      const data = await res.json();
      if (data?.paid) {
        const exp = data.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        try {
          window.localStorage.setItem(SUB_STORAGE_KEY, exp);
        } catch {
          // ignore
        }
        setIsSubscribed(true);
        setSubUntilLabel(new Date(exp).toLocaleDateString());
        setPaying(false);
        setShowPaywall(false);
        setPayStatus('');
        setErrorMsg('');
      } else {
        setErrorMsg('Payment not confirmed yet. Complete the M-Pesa PIN prompt and click again.');
      }
    } catch {
      setErrorMsg('Could not verify payment status yet.');
    }
  };

  const startNewInterviewSession = () => {
    setLatest(null);
    setQuestion('');
    setSessionCounted(false);
    if (!isSubscribed && trialsUsed >= MAX_FREE_TRIALS) {
      setShowPaywall(true);
    }
  };

  const downloadStudySheet = () => {
    if (history.length === 0) return;
    const content = history
      .map(
        (h, i) =>
          `Q${i + 1}: ${h.question}\n\nSpoken Answer:\n${h.directAnswer}\n\nKey Cues:\n${h.keyPoints
            .map((p) => `- ${p}`)
            .join('\n')}\n\nSTAR Breakdown:\n- Situation: ${h.star.situation}\n- Task: ${h.star.task}\n- Action: ${h.star.action}\n- Result: ${h.star.result}\n\n${h.followUpTip}\n\n----------------------------------------\n`
      )
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Live_Interview_Helper_Notes_${(roleTitle || 'General').replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          if (!isSubscribed && !sessionCounted && trialsUsed >= MAX_FREE_TRIALS) {
            setShowPaywall(true);
          }
        }}
        className={
          hero
            ? 'min-h-[50px] bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:brightness-110 text-white border-2 border-sky-200 px-5 py-2.5 rounded-xl text-sm sm:text-base font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(56,189,248,0.5)] transition shrink-0 cursor-pointer'
            : compact
              ? 'inline-flex items-center gap-1.5 bg-gradient-to-r from-sky-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white font-black text-xs px-3.5 py-2 rounded-xl shadow-sm transition cursor-pointer'
              : 'inline-flex items-center justify-center gap-2 bg-gradient-to-r from-sky-600 via-blue-700 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl shadow-lg transition cursor-pointer'
        }
      >
        <Mic className="w-4 h-4 shrink-0" />
        <span>LIVE INTERVIEW HELPER</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto border border-slate-200">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-slate-900 via-[#0b2c54] to-sky-800 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <Mic className="w-5 h-5 text-sky-300" />
                  <span>LIVE INTERVIEW HELPER</span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-300 text-slate-950">
                    {isSubscribed
                      ? `PRO ACTIVE${subUntilLabel ? ` • UNTIL ${subUntilLabel}` : ''}`
                      : `${trialsRemaining} OF ${MAX_FREE_TRIALS} FREE TRIALS LEFT`}
                  </span>
                </h3>
                <p className="text-[11px] sm:text-xs text-sky-200 mt-0.5">
                  2 Free Interview Trials • Then ${MONTHLY_PRICE_USD}/month (KSh {MONTHLY_PRICE_KES.toLocaleString()}) via M-Pesa STK Push
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/interview-coach/download"
                  download="cbcmaterials-interview-coach-extension.zip"
                  className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[11px] px-3 py-1.5 rounded-lg transition shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Chrome Extension (.zip)</span>
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Close Live Interview Helper"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4 text-left">
              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </div>
              )}

              {/* Paywall after 2 Free Interview Trials */}
              {showPaywall && !isSubscribed ? (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-5 space-y-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#0b2c54] text-amber-300 mx-auto flex items-center justify-center shadow">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-black text-slate-900">
                      Your 2 Free Interview Trials Are Complete
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 max-w-lg mx-auto">
                      Subscribe to <strong>LIVE INTERVIEW HELPER PRO</strong> for{' '}
                      <strong className="text-emerald-700">${MONTHLY_PRICE_USD}/month (KSh {MONTHLY_PRICE_KES.toLocaleString()})</strong>{' '}
                      via M-Pesa STK Push for unlimited live interview sessions, instant STAR answers, and Chrome Extension access for 30 days.
                    </p>
                  </div>

                  <div className="max-w-sm mx-auto space-y-2.5">
                    <input
                      type="tel"
                      value={mpesaPhone}
                      onChange={(e) => setMpesaPhone(e.target.value)}
                      placeholder="Safaricom M-Pesa Number (e.g. 0712345678)"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border-2 border-slate-300 rounded-xl text-center font-semibold"
                    />
                    {!paying ? (
                      <button
                        type="button"
                        onClick={() => void handleStartSubscriptionStk()}
                        className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm py-3 px-5 rounded-xl shadow cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Pay ${MONTHLY_PRICE_USD} (KSh {MONTHLY_PRICE_KES.toLocaleString()}/mo) via M-Pesa STK Push</span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{payStatus}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleManualCheckSub()}
                          className="w-full bg-[#0b2c54] hover:bg-slate-900 text-white font-black text-xs py-2.5 px-4 rounded-xl cursor-pointer"
                        >
                          I&apos;ve Entered M-Pesa PIN — Activate Monthly Plan
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Context Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <input
                      type="text"
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      placeholder="Target Role (e.g. Operations Manager, Software Engineer)"
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Company Name (optional)"
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={resumeContext}
                      onChange={(e) => setResumeContext(e.target.value)}
                      placeholder="Optional: paste 1–2 lines about your key skills or achievements"
                      className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>

                  {/* Live Mic & Question Input */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-black text-slate-800">
                        Spoken / Typed Interview Question
                      </label>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={autoAnswer}
                            onChange={(e) => setAutoAnswer(e.target.checked)}
                            className="rounded"
                          />
                          <span>Auto-answer after pause</span>
                        </label>
                        {sessionCounted && (
                          <button
                            type="button"
                            onClick={startNewInterviewSession}
                            className="text-[11px] font-black text-sky-700 hover:underline cursor-pointer"
                          >
                            + New Interview
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder='Click "Start Listening" to transcribe spoken questions live, or type e.g. "Tell me about a time you handled a difficult stakeholder..."'
                      className="w-full px-3.5 py-2.5 text-sm bg-white border-2 border-slate-200 focus:border-sky-600 rounded-xl outline-none"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`flex-1 inline-flex items-center justify-center gap-2 font-black text-xs sm:text-sm py-3 px-4 rounded-xl shadow cursor-pointer transition ${
                          listening
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse'
                            : 'bg-rose-600 hover:bg-rose-700 text-white'
                        }`}
                      >
                        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{listening ? 'Listening Live... (Click to Stop)' : '🎙️ Start Listening (Live Mic)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy || !canUseSession}
                        onClick={() => void askCoach()}
                        className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0b2c54] hover:bg-slate-900 text-white font-black text-xs sm:text-sm py-3 px-4 rounded-xl shadow cursor-pointer disabled:opacity-60"
                      >
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        <span>{busy ? 'Drafting Answer...' : '⚡ Answer Question Now'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Latest Answer */}
                  {latest && (
                    <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/50 p-4 space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-sky-800 bg-sky-100 px-2 py-0.5 rounded-full">
                            <Sparkles className="w-3 h-3" /> Spoken-Ready Answer
                          </span>
                          <p className="text-xs font-bold text-slate-600 mt-1">Q: &ldquo;{latest.question}&rdquo;</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(latest.directAnswer);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold bg-white border border-slate-200 hover:bg-slate-100 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>{copied ? 'Copied!' : 'Copy'}</span>
                        </button>
                      </div>

                      <p className="text-sm text-slate-900 leading-relaxed font-medium bg-white p-3.5 rounded-xl border border-sky-100 shadow-xs">
                        {latest.directAnswer}
                      </p>

                      {latest.keyPoints.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[11px] font-black uppercase tracking-wider text-[#0b2c54]">
                            Quick Cue Points
                          </p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {latest.keyPoints.map((pt, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-1.5 text-xs text-slate-800 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                          <span className="font-black text-[#0b2c54]">S — Situation: </span>
                          <span className="text-slate-700">{latest.star.situation}</span>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                          <span className="font-black text-[#0b2c54]">T — Task: </span>
                          <span className="text-slate-700">{latest.star.task}</span>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                          <span className="font-black text-[#0b2c54]">A — Action: </span>
                          <span className="text-slate-700">{latest.star.action}</span>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                          <span className="font-black text-[#0b2c54]">R — Result: </span>
                          <span className="text-slate-700">{latest.star.result}</span>
                        </div>
                      </div>

                      {latest.followUpTip && (
                        <div className="text-xs font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2">
                          💡 {latest.followUpTip}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Extension Install Card + Subscription Upgrade Trigger + Download Study Notes */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white rounded-xl p-3.5 text-xs">
                <div className="space-y-0.5">
                  <p className="font-black text-sky-300">
                    Pin to Chrome Toolbar • 2 Free Trials, then ${MONTHLY_PRICE_USD}/mo (KSh {MONTHLY_PRICE_KES.toLocaleString()})
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Download ZIP → Unzip → <code className="text-sky-200">chrome://extensions</code> → Developer Mode → Load Unpacked → Pin icon.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isSubscribed && !showPaywall && (
                    <button
                      type="button"
                      onClick={() => setShowPaywall(true)}
                      className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-3 py-2 rounded-lg cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Subscribe (${MONTHLY_PRICE_USD}/mo)</span>
                    </button>
                  )}
                  <a
                    href="/api/interview-coach/download"
                    download="cbcmaterials-interview-coach-extension.zip"
                    className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs px-3.5 py-2 rounded-lg transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Extension</span>
                  </a>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={downloadStudySheet}
                      className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2 rounded-lg cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save Notes ({history.length})</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
