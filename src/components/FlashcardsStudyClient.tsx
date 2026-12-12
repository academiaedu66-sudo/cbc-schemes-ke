'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, BookOpen, CheckCircle2, Flame, RotateCcw, Sparkles, Trophy } from 'lucide-react';

export interface StudyFlashcard {
  id: string;
  level: 'KJSEA (Grade 7-9)' | 'KPSEA (Grade 6)' | 'KEYA (Grade 3)' | 'Senior School (Grade 10-12)';
  subject: string;
  question: string;
  answer: string;
  topicHref: string;
}

export default function FlashcardsStudyClient({ cards }: { cards: StudyFlashcard[] }) {
  const [activeLevel, setActiveLevel] = useState<string>('ALL');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});
  const [streakDays, setStreakDays] = useState<number>(1);
  const [xpPoints, setXpPoints] = useState<number>(0);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const savedXp = Number(window.localStorage.getItem('cbc_study_xp') || '0') || 0;
        const savedStreak = Number(window.localStorage.getItem('cbc_study_streak') || '1') || 1;
        const savedMastered = JSON.parse(window.localStorage.getItem('cbc_study_mastered') || '{}');
        setXpPoints(savedXp);
        setStreakDays(savedStreak);
        if (savedMastered && typeof savedMastered === 'object') {
          setMasteredIds(savedMastered);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const markMastered = (id: string) => {
    if (masteredIds[id]) return;
    const nextMastered = { ...masteredIds, [id]: true };
    const nextXp = xpPoints + 20;
    setMasteredIds(nextMastered);
    setXpPoints(nextXp);
    try {
      window.localStorage.setItem('cbc_study_mastered', JSON.stringify(nextMastered));
      window.localStorage.setItem('cbc_study_xp', String(nextXp));
      const today = new Date().toISOString().slice(0, 10);
      const lastDay = window.localStorage.getItem('cbc_study_last_day');
      if (lastDay !== today) {
        const nextStreak = lastDay ? streakDays + 1 : 1;
        setStreakDays(nextStreak);
        window.localStorage.setItem('cbc_study_streak', String(nextStreak));
        window.localStorage.setItem('cbc_study_last_day', today);
      }
    } catch {
      // ignore
    }
  };

  const levels = [
    'ALL',
    'KJSEA (Grade 7-9)',
    'KPSEA (Grade 6)',
    'KEYA (Grade 3)',
    'Senior School (Grade 10-12)',
  ];

  const visibleCards =
    activeLevel === 'ALL' ? cards : cards.filter((c) => c.level === activeLevel);
  const masteredCount = Object.values(masteredIds).filter(Boolean).length;
  const masteryPct = Math.min(100, Math.round((masteredCount / Math.max(1, cards.length)) * 100));

  return (
    <div className="space-y-6">
      {/* Duolingo-Style Daily Streak & XP Engagement Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-900 via-[#0b2c54] to-indigo-900 text-white p-4 sm:p-5 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-200">Daily Streak</p>
              <p className="text-sm font-black">{streakDays} Day{streakDays === 1 ? '' : 's'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2">
            <Sparkles className="w-5 h-5 text-sky-300" />
            <div>
              <p className="text-[10px] font-bold uppercase text-sky-200">Study XP</p>
              <p className="text-sm font-black">{xpPoints} XP</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3.5 py-2">
            <Trophy className="w-5 h-5 text-emerald-300" />
            <div>
              <p className="text-[10px] font-bold uppercase text-emerald-200">Mastery</p>
              <p className="text-sm font-black">
                {masteredCount}/{cards.length} ({masteryPct}%)
              </p>
            </div>
          </div>
        </div>
        <Link
          href="/contest"
          className="inline-flex items-center gap-1.5 bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl shadow transition"
        >
          <Award className="w-4 h-4" />
          <span>Ready? Win a Laptop in National Contest →</span>
        </Link>
      </div>

      {/* Level Filter Tabs (Khan Academy Hierarchy) */}
      <div className="flex flex-wrap gap-2">
        {levels.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => setActiveLevel(lvl)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition ${
              activeLevel === lvl
                ? 'bg-[#0b2c54] text-white shadow'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {lvl === 'ALL' ? `All CBC Levels (${cards.length})` : lvl}
          </button>
        ))}
      </div>

      {/* Quizlet-Style Interactive Flip Flashcards (Crawled & Indexed in SSR HTML) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleCards.map((card) => {
          const isFlipped = Boolean(flippedIds[card.id]);
          const isMastered = Boolean(masteredIds[card.id]);
          return (
            <article
              key={card.id}
              className={`rounded-2xl border-2 p-5 bg-white shadow-sm transition flex flex-col justify-between gap-4 ${
                isMastered ? 'border-emerald-400 bg-emerald-50/30' : 'border-slate-200 hover:border-sky-400'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-black uppercase tracking-wider text-sky-800 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                    {card.level} • {card.subject}
                  </span>
                  {isMastered && (
                    <span className="inline-flex items-center gap-1 font-black text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> +20 XP
                    </span>
                  )}
                </div>

                <h2 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                  {card.question}
                </h2>

                <div
                  className={`rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed transition ${
                    isFlipped
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-950 font-medium'
                      : 'bg-slate-100 border border-slate-200 text-slate-500'
                  }`}
                >
                  <p className="text-[10px] font-black uppercase tracking-wider mb-1 text-slate-500">
                    {isFlipped ? 'Official CBC Answer / Majibu' : 'Click "Reveal Answer" to check yourself'}
                  </p>
                  <p className={isFlipped ? '' : 'blur-xs select-none'}>{card.answer}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFlippedIds((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                    }
                    className="inline-flex items-center gap-1.5 bg-[#0b2c54] hover:bg-slate-900 text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isFlipped ? 'Hide Answer' : 'Reveal Answer'}</span>
                  </button>
                  {isFlipped && !isMastered && (
                    <button
                      type="button"
                      onClick={() => markMastered(card.id)}
                      className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-3 py-2 rounded-xl cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Got It (+20 XP)</span>
                    </button>
                  )}
                </div>
                <Link
                  href={card.topicHref}
                  className="inline-flex items-center gap-1 text-[11px] font-black text-sky-700 hover:underline"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Full Exam &amp; Marking Scheme →</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
