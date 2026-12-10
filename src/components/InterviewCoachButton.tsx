'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Mic,
  MicOff,
  Send,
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

export default function InterviewCoachButton({ compact = false }: { compact?: boolean }) {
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

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnsweredRef = useRef<string>('');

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

  const askCoach = async (rawQuestion?: string) => {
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
      setErrorMsg('Network error contacting the interview coach.');
    } finally {
      setBusy(false);
    }
  };

  const toggleListening = () => {
    setErrorMsg('');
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
    a.download = `Interview_QA_Notes_${(roleTitle || 'General').replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 bg-gradient-to-r from-sky-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white font-black text-xs px-3.5 py-2 rounded-xl shadow-sm transition cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 bg-gradient-to-r from-sky-600 via-blue-700 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white font-black text-xs sm:text-sm px-5 py-3 rounded-xl shadow-lg transition cursor-pointer'
        }
      >
        <Mic className="w-4 h-4 shrink-0" />
        <span>🎙️ Live Interview Q&amp;A Coach + Chrome Extension</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto border border-slate-200">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-gradient-to-r from-slate-900 via-[#0b2c54] to-sky-800 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <Mic className="w-5 h-5 text-sky-300" />
                  <span>AI Live Interview Q&amp;A Coach</span>
                </h3>
                <p className="text-[11px] sm:text-xs text-sky-200 mt-0.5">
                  Listens to spoken interview questions in real time, transcribes them &amp; drafts instant STAR answers.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/interview-coach/download"
                  download="cbcmaterials-interview-coach-extension.zip"
                  className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-[11px] px-3 py-1.5 rounded-lg transition shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Chrome Extension (.zip)</span>
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Close Interview Coach"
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
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoAnswer}
                      onChange={(e) => setAutoAnswer(e.target.checked)}
                      className="rounded"
                    />
                    <span>Auto-answer automatically after speaker pauses</span>
                  </label>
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
                    disabled={busy}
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

              {/* Extension Install Card + Download Study Notes */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white rounded-xl p-3.5 text-xs">
                <div className="space-y-0.5">
                  <p className="font-black text-sky-300">Pin to Your Chrome Toolbar (Standalone Extension)</p>
                  <p className="text-[11px] text-slate-300">
                    Download the ZIP → Unzip → Open <code className="text-sky-200">chrome://extensions</code> → Turn on Developer Mode → Load Unpacked → Pin icon.
                  </p>
                </div>
                <div className="flex items-center gap-2">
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
                      <span>Save Q&amp;A Notes ({history.length})</span>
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
