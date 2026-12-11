'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Lightbulb,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Send,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { formatCvPromoRemaining, isCvFreePromoActive } from '@/lib/cv-promo';

interface CoachAnswer {
  question: string;
  intent: string;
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

interface TranscriptLine {
  id: number;
  text: string;
  isQuestion: boolean;
  time: string;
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

function looksLikeQuestion(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  return (
    t.endsWith('?') ||
    /^(what|why|how|when|where|who|which|tell me|can you|could you|would you|describe|explain|walk me|give me|have you|do you|did you|are you)/i.test(
      t
    )
  );
}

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
  const [showContext, setShowContext] = useState(false);
  const [question, setQuestion] = useState('');
  const [liveInterim, setLiveInterim] = useState('');
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([]);
  const [listening, setListening] = useState(false);
  const [autoAnswer, setAutoAnswer] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeIntent, setActiveIntent] = useState<string>('answer');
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
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const kick = setTimeout(() => setNowMs(Date.now()), 0);
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      clearTimeout(kick);
      clearInterval(id);
    };
  }, []);

  const freePromo24h = nowMs > 0 && isCvFreePromoActive(nowMs);
  const promoRemaining = freePromo24h ? formatCvPromoRemaining(nowMs) : '';

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnsweredRef = useRef<string>('');
  const transcriptRef = useRef<TranscriptLine[]>([]);

  useEffect(() => {
    transcriptRef.current = transcriptLines;
  }, [transcriptLines]);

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
  const canUseSession = freePromo24h || isSubscribed || sessionCounted || trialsUsed < MAX_FREE_TRIALS;

  const consumeTrialIfNeeded = (): boolean => {
    if (freePromo24h || isSubscribed || sessionCounted) return true;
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

  const askCoach = async (
    rawQuestion?: string,
    intent: 'answer' | 'shorter' | 'star' | 'follow_up' | 'recap' = 'answer'
  ) => {
    if (!consumeTrialIfNeeded()) return;
    const q = (rawQuestion ?? question).trim();
    if (intent !== 'recap' && intent !== 'follow_up' && (!q || q.length < 3)) {
      setErrorMsg('Speak or type an interview question first.');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    setActiveIntent(intent);
    if (q) lastAnsweredRef.current = q;

    const transcriptHistory = transcriptRef.current
      .slice(-15)
      .map((l) => l.text)
      .join('\n');

    try {
      const res = await fetch('/api/interview-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          intent,
          transcriptHistory,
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
        question: data.question || q || intent.toUpperCase(),
        intent,
        directAnswer: data.directAnswer,
        keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints : [],
        star: data.star || { situation: '', task: '', action: '', result: '' },
        followUpTip: data.followUpTip || '',
        provider: data.provider,
      };
      setLatest(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 15));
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
      setLiveInterim('');
      return;
    }

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      let interimText = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const resItem = event.results[i];
        if (resItem.isFinal) {
          finalChunk += resItem[0].transcript + ' ';
        } else {
          interimText += resItem[0].transcript;
        }
      }
      setLiveInterim(interimText.trim());
      const cleanFinal = finalChunk.trim();
      if (cleanFinal) {
        const isQ = looksLikeQuestion(cleanFinal);
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setTranscriptLines((prev) =>
          [...prev, { id: Date.now() + Math.random(), text: cleanFinal, isQuestion: isQ, time: nowStr }].slice(-30)
        );
        setQuestion(cleanFinal);
        if (autoAnswer && cleanFinal.length >= 10) {
          if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
          pauseTimerRef.current = setTimeout(() => {
            if (cleanFinal !== lastAnsweredRef.current) {
              void askCoach(cleanFinal, 'answer');
            }
          }, 900);
        }
      } else if (interimText.trim()) {
        const cleanInterim = interimText.trim();
        setQuestion(cleanInterim);
        if (autoAnswer && cleanInterim.length >= 14) {
          if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
          pauseTimerRef.current = setTimeout(() => {
            if (cleanInterim !== lastAnsweredRef.current) {
              void askCoach(cleanInterim, 'answer');
            }
          }, 1800);
        }
      }
    };
    rec.onerror = (ev) => {
      setErrorMsg(`Microphone error: ${ev.error || 'permission denied'}`);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setLiveInterim('');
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
    setTranscriptLines([]);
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
          if (!freePromo24h && !isSubscribed && !sessionCounted && trialsUsed >= MAX_FREE_TRIALS) {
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
        <span suppressHydrationWarning>
          {freePromo24h
            ? `LIVE INTERVIEW HELPER • FREE 24H (${promoRemaining})`
            : 'LIVE INTERVIEW HELPER'}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-slate-950 text-slate-100 rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.75)] w-full max-w-5xl max-h-[94vh] overflow-y-auto border border-white/15">
            {/* Sleek Glassmorphic Copilot Top Bar */}
            <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${listening ? 'bg-emerald-500/20 text-emerald-400 ring-2 ring-emerald-400/60 animate-pulse' : 'bg-sky-500/20 text-sky-400'}`}>
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-sm sm:text-base tracking-tight text-white">
                      LIVE INTERVIEW HELPER
                    </h3>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-300 text-slate-950" suppressHydrationWarning>
                      {freePromo24h
                        ? `🎉 24H FREE OFFER • ${promoRemaining}`
                        : isSubscribed
                          ? `PRO ACTIVE${subUntilLabel ? ` • ${subUntilLabel}` : ''}`
                          : `${trialsRemaining}/${MAX_FREE_TRIALS} FREE TRIALS`}
                    </span>
                    {listening && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        LISTENING LIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400" suppressHydrationWarning>
                    {freePromo24h
                      ? `🎉 24-Hour FREE Offer Active (${promoRemaining}) — Unlimited Live Interviews at KSh 0!`
                      : `Real-time AI Interview Copilot • 2 Free Trials, then $${MONTHLY_PRICE_USD}/mo (KSh ${MONTHLY_PRICE_KES.toLocaleString()}) via M-Pesa STK Push`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowContext((v) => !v)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  {showContext ? 'Hide Resume Context' : '⚙️ Role & Resume Context'}
                </button>
                <a
                  href="/api/interview-coach/download"
                  download="cbcmaterials-interview-coach-extension.zip"
                  className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] px-3 py-1.5 rounded-lg transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Chrome Extension</span>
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

            <div className="p-4 sm:p-5 space-y-4 text-left">
              {errorMsg && (
                <div className="bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-semibold rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </div>
              )}

              {/* Optional Collapsible Role & Resume Context */}
              {showContext && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-900 border border-white/10 rounded-xl p-3">
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="Target Role (e.g. Business Development, Software Engineer)"
                    className="px-3 py-2 text-xs bg-slate-950 border border-white/15 text-white rounded-lg"
                  />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Company Name (optional)"
                    className="px-3 py-2 text-xs bg-slate-950 border border-white/15 text-white rounded-lg"
                  />
                  <textarea
                    rows={2}
                    value={resumeContext}
                    onChange={(e) => setResumeContext(e.target.value)}
                    placeholder="Paste key highlights from your CV/Resume so every answer is personalized to you..."
                    className="sm:col-span-2 px-3 py-2 text-xs bg-slate-950 border border-white/15 text-white rounded-lg"
                  />
                </div>
              )}

              {/* Paywall after 2 Free Interview Trials */}
              {showPaywall && !isSubscribed && !freePromo24h ? (
                <div className="rounded-2xl border border-amber-400/40 bg-slate-900 p-6 space-y-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/40 mx-auto flex items-center justify-center">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-black text-white">
                      Your 2 Free Interview Trials Are Complete
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto">
                      Unlock unlimited <strong>LIVE INTERVIEW HELPER PRO</strong> sessions for{' '}
                      <strong className="text-emerald-300">${MONTHLY_PRICE_USD}/month (KSh {MONTHLY_PRICE_KES.toLocaleString()})</strong>{' '}
                      via M-Pesa STK Push — includes real-time voice copilot, quick action pills, meeting recaps, and Chrome Extension for 30 days.
                    </p>
                  </div>

                  <div className="max-w-sm mx-auto space-y-2.5">
                    <input
                      type="tel"
                      value={mpesaPhone}
                      onChange={(e) => setMpesaPhone(e.target.value)}
                      placeholder="Safaricom M-Pesa Number (e.g. 0712345678)"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-white/20 text-white rounded-xl text-center font-semibold"
                    />
                    {!paying ? (
                      <button
                        type="button"
                        onClick={() => void handleStartSubscriptionStk()}
                        className="w-full inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm py-3 px-5 rounded-xl shadow cursor-pointer"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Pay ${MONTHLY_PRICE_USD} (KSh {MONTHLY_PRICE_KES.toLocaleString()}/mo) via M-Pesa STK Push</span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{payStatus}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleManualCheckSub()}
                          className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs py-2.5 px-4 rounded-xl cursor-pointer"
                        >
                          I&apos;ve Entered M-Pesa PIN — Activate Monthly Plan
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Cluely-Inspired Dual-Pane Real-Time Copilot Layout */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* LEFT PANE: Live Transcript & Voice Controls */}
                  <div className="lg:col-span-5 bg-slate-900 border border-white/10 rounded-2xl p-3.5 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                          🎙️ Live Transcript Stream
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={autoAnswer}
                            onChange={(e) => setAutoAnswer(e.target.checked)}
                            className="rounded"
                          />
                          <span>Auto-answer</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`w-full inline-flex items-center justify-center gap-2 font-black text-xs sm:text-sm py-3 px-4 rounded-xl shadow cursor-pointer transition ${
                          listening
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-rose-600 hover:bg-rose-500 text-white'
                        }`}
                      >
                        {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{listening ? '⏹ Stop Listening (Live)' : '🎙️ Start Listening to Interview'}</span>
                      </button>

                      {/* Live Transcript Log */}
                      <div className="bg-slate-950 border border-white/10 rounded-xl p-3 h-52 overflow-y-auto space-y-2 text-xs">
                        {transcriptLines.length === 0 && !liveInterim ? (
                          <p className="text-slate-500 text-[11.5px] leading-relaxed">
                            Click <strong>Start Listening</strong> above. Every spoken question will transcribe here automatically—click any detected question to regenerate an instant answer.
                          </p>
                        ) : (
                          <>
                            {transcriptLines.map((line) => (
                              <button
                                key={line.id}
                                type="button"
                                onClick={() => {
                                  setQuestion(line.text);
                                  void askCoach(line.text, 'answer');
                                }}
                                className={`w-full text-left p-2 rounded-lg border transition cursor-pointer ${
                                  line.isQuestion
                                    ? 'bg-sky-500/15 border-sky-400/40 text-sky-100 hover:bg-sky-500/25'
                                    : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[10px] mb-0.5">
                                  <span className={line.isQuestion ? 'font-black text-sky-300' : 'text-slate-500'}>
                                    {line.isQuestion ? '❓ QUESTION DETECTED' : 'SPOKEN'}
                                  </span>
                                  <span className="text-slate-500">{line.time}</span>
                                </div>
                                <p className="leading-snug">{line.text}</p>
                              </button>
                            ))}
                            {liveInterim && (
                              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-emerald-200 italic">
                                {liveInterim}...
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Manual Prompt / Question Input */}
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            void askCoach(question, 'answer');
                          }
                        }}
                        placeholder='Or type / edit any question here (Ctrl+Enter to answer)...'
                        className="w-full px-3 py-2 text-xs bg-slate-950 border border-white/15 focus:border-sky-400 text-white rounded-xl outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy || !canUseSession}
                          onClick={() => void askCoach(question, 'answer')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs py-2.5 px-3 rounded-xl cursor-pointer disabled:opacity-60"
                        >
                          {busy && activeIntent === 'answer' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Answer Now</span>
                        </button>
                        {sessionCounted && (
                          <button
                            type="button"
                            onClick={startNewInterviewSession}
                            className="text-[11px] font-bold px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer"
                          >
                            + New Session
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* RIGHT PANE: Cluely-Style Quick Action Pills + Live AI Copilot Answer */}
                  <div className="lg:col-span-7 bg-slate-900 border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-3.5">
                    {/* Quick Action Pills Bar */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busy || !canUseSession}
                          onClick={() => void askCoach(question, 'answer')}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-full cursor-pointer transition ${
                            activeIntent === 'answer'
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-white/10 hover:bg-white/15 text-slate-200'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>What should I say?</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy || !canUseSession}
                          onClick={() => void askCoach(question, 'shorter')}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-full cursor-pointer transition ${
                            activeIntent === 'shorter'
                              ? 'bg-amber-300 text-slate-950'
                              : 'bg-white/10 hover:bg-white/15 text-slate-200'
                          }`}
                        >
                          <Zap className="w-3 h-3" />
                          <span>Shorter (2 lines)</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy || !canUseSession}
                          onClick={() => void askCoach(question, 'star')}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-full cursor-pointer transition ${
                            activeIntent === 'star'
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-white/10 hover:bg-white/15 text-slate-200'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>STAR Story</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy || !canUseSession}
                          onClick={() => void askCoach(question, 'follow_up')}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-full cursor-pointer transition ${
                            activeIntent === 'follow_up'
                              ? 'bg-indigo-400 text-slate-950'
                              : 'bg-white/10 hover:bg-white/15 text-slate-200'
                          }`}
                        >
                          <Lightbulb className="w-3 h-3" />
                          <span>Follow-Up Questions</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy || !canUseSession}
                          onClick={() => void askCoach(question, 'recap')}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-full cursor-pointer transition ${
                            activeIntent === 'recap'
                              ? 'bg-purple-400 text-slate-950'
                              : 'bg-white/10 hover:bg-white/15 text-slate-200'
                          }`}
                        >
                          <FileText className="w-3 h-3" />
                          <span>Recap So Far</span>
                        </button>
                      </div>

                      {/* AI Copilot Response Display */}
                      {busy ? (
                        <div className="rounded-xl border border-sky-400/30 bg-slate-950 p-6 flex items-center justify-center gap-2.5 text-sky-300 text-sm font-bold">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Crafting your real-time response...</span>
                        </div>
                      ) : latest ? (
                        <div className="rounded-xl border border-sky-400/30 bg-slate-950 p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[11px] font-bold text-sky-300">
                              Q: &ldquo;{latest.question}&rdquo;
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(latest.directAnswer);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 1800);
                              }}
                              className="inline-flex items-center gap-1 text-[10.5px] font-bold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded-lg cursor-pointer shrink-0"
                            >
                              <Copy className="w-3 h-3" />
                              <span>{copied ? 'Copied!' : 'Copy'}</span>
                            </button>
                          </div>

                          <p className="text-sm sm:text-[15px] text-white leading-relaxed font-medium whitespace-pre-line">
                            {latest.directAnswer}
                          </p>

                          {latest.keyPoints.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                              {latest.keyPoints.map((pt, i) => (
                                <div
                                  key={i}
                                  className="flex items-start gap-1.5 text-[11.5px] text-slate-200 bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/10"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                  <span>{pt}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                            <div className="bg-white/5 border border-white/10 rounded-lg p-2">
                              <span className="font-black text-sky-300">S: </span>
                              <span className="text-slate-300">{latest.star.situation}</span>
                            </div>
                            <div className="bg-white/5 border border-white/10 rounded-lg p-2">
                              <span className="font-black text-sky-300">T: </span>
                              <span className="text-slate-300">{latest.star.task}</span>
                            </div>
                            <div className="bg-white/5 border border-white/10 rounded-lg p-2">
                              <span className="font-black text-sky-300">A: </span>
                              <span className="text-slate-300">{latest.star.action}</span>
                            </div>
                            <div className="bg-white/5 border border-white/10 rounded-lg p-2">
                              <span className="font-black text-sky-300">R: </span>
                              <span className="text-slate-300">{latest.star.result}</span>
                            </div>
                          </div>

                          {latest.followUpTip && (
                            <div className="text-[11.5px] font-semibold text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-lg px-3 py-2">
                              💡 {latest.followUpTip}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/60 p-6 text-center space-y-2">
                          <Sparkles className="w-6 h-6 text-sky-400 mx-auto" />
                          <p className="text-sm font-black text-white">Your Real-Time AI Interview Copilot Is Ready</p>
                          <p className="text-xs text-slate-400 max-w-md mx-auto">
                            Click <strong>Start Listening</strong> on the left or click any quick-action pill above (<em>What should I say?</em>, <em>Follow-Up Questions</em>, <em>Recap So Far</em>) for instant spoken-ready answers.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Bottom Action Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                      <span className="text-[11px] text-slate-400" suppressHydrationWarning>
                        {freePromo24h
                          ? `🎉 24-Hour FREE Offer Active (${promoRemaining}) — Unlimited Live Interviews!`
                          : isSubscribed
                            ? '✅ Pro Monthly Subscription Active'
                            : `${trialsRemaining} free trial${trialsRemaining === 1 ? '' : 's'} left • $${MONTHLY_PRICE_USD}/mo after`}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {!isSubscribed && !freePromo24h && (
                          <button
                            type="button"
                            onClick={() => setShowPaywall(true)}
                            className="inline-flex items-center gap-1.5 bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-[11px] px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>Subscribe (${MONTHLY_PRICE_USD}/mo)</span>
                          </button>
                        )}
                        {history.length > 0 && (
                          <button
                            type="button"
                            onClick={downloadStudySheet}
                            className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Export Notes ({history.length})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
