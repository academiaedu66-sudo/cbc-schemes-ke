'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Copy, Flame, MessageCircle, Users, X } from 'lucide-react';

interface ContestStats {
  targetSeats: number;
  totalRegistered: number;
  totalConfirmed: number;
  claimed: number;
  seatsLeft: number;
}

export function useContestFirst100Stats() {
  const [stats, setStats] = useState<ContestStats>({
    targetSeats: 100,
    totalRegistered: 0,
    totalConfirmed: 0,
    claimed: 0,
    seatsLeft: 100,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/contest/stats', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data?.ok) {
          setStats({
            targetSeats: Number(data.targetSeats) || 100,
            totalRegistered: Number(data.totalRegistered) || 0,
            totalConfirmed: Number(data.totalConfirmed) || 0,
            claimed: Number(data.claimed) || 0,
            seatsLeft: Number(data.seatsLeft ?? 100),
          });
        }
      } catch {
        // keep defaults
      }
    };
    const t = setTimeout(() => void load(), 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, []);

  return stats;
}

export function ContestFirst100Banner({
  inviteUrl = 'https://www.cbcmaterials.shop/contest',
  compact = false,
}: {
  inviteUrl?: string;
  compact?: boolean;
}) {
  const stats = useContestFirst100Stats();
  const [copiedGroupMsg, setCopiedGroupMsg] = useState(false);

  const pct = Math.min(100, Math.max(4, Math.round((stats.claimed / stats.targetSeats) * 100)));
  const groupShareMessage = `🏆 KENYA NATIONAL CBC CONTEST (Primary Grades 1–6, Junior 6–9 & Senior 10–12) — FIRST 100 FOUNDING STUDENTS BONUS!\n\n🥇 1st Place: BRAND NEW LAPTOP + KSh 20,000 School Fees + Uniform\n🥈 2nd Place: KSh 10,000 + Uniform\n🥉 3rd Place: KSh 5,000 + Uniform\n🎁 First 100 Founding Students get FREE Revision Prep Pack + Official National Certificate!\n\nOnly ${stats.seatsLeft} of 100 Founding Seats remaining (Entry: KSh 500 via M-Pesa). Register your learner now:\n${inviteUrl}`;

  const waGroupHref = `https://wa.me/?text=${encodeURIComponent(groupShareMessage)}`;
  const bulkTeacherHref = `https://wa.me/254728595160?text=${encodeURIComponent(
    'Hello CBCMaterials! I am a Teacher/Parent and would like to register a group of 5+ students for the National Contest (5 paid + 6th student FREE Founding 100 offer).'
  )}`;

  return (
    <div
      className={`rounded-2xl border-2 border-amber-300/90 bg-gradient-to-br from-slate-900 via-[#0b2c54] to-emerald-950 text-white shadow-xl ${
        compact ? 'p-3.5 space-y-2.5' : 'p-4 sm:p-5 space-y-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 text-slate-950 px-3 py-1 text-[11px] font-black uppercase tracking-wider">
          <Flame className="w-3.5 h-3.5 text-rose-600" />
          <span>FIRST 100 FOUNDING STUDENTS DRIVE</span>
        </div>
        <span className="text-xs font-black text-emerald-300">
          {stats.claimed} / {stats.targetSeats} Claimed • {stats.seatsLeft} Founding Seats Left
        </span>
      </div>

      {/* Live Progress Bar */}
      <div className="w-full h-3 rounded-full bg-white/15 overflow-hidden border border-white/20">
        <div
          className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Founding 100 Instant Value Perks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11.5px]">
        <div className="bg-white/10 border border-white/15 rounded-xl p-2.5 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-black text-amber-200">FREE Revision Prep Pack</p>
            <p className="text-slate-200 text-[10.5px]">Unlocked for all First 100 students</p>
          </div>
        </div>
        <div className="bg-white/10 border border-white/15 rounded-xl p-2.5 flex items-start gap-2">
          <Award className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-black text-amber-200">Official National Certificate</p>
            <p className="text-slate-200 text-[10.5px]">Branded PDF + National Rank Badge</p>
          </div>
        </div>
        <div className="bg-white/10 border border-white/15 rounded-xl p-2.5 flex items-start gap-2">
          <Users className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-black text-amber-200">School / Group Offer</p>
            <p className="text-slate-200 text-[10.5px]">Register 5 learners → 6th enters FREE!</p>
          </div>
        </div>
      </div>

      {/* Viral Parents/Teachers WhatsApp Group + Bulk Registration Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <a
          href={waGroupHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl shadow transition"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Share to Parents / School WhatsApp Group</span>
        </a>
        <a
          href={bulkTeacherHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-xs px-3.5 py-2 rounded-xl shadow transition"
        >
          <Users className="w-4 h-4" />
          <span>Register 5+ Students (6th FREE)</span>
        </a>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(groupShareMessage);
            setCopiedGroupMsg(true);
            setTimeout(() => setCopiedGroupMsg(false), 2000);
          }}
          className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer transition"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{copiedGroupMsg ? 'Invite Message Copied!' : 'Copy Group Invite'}</span>
        </button>
      </div>
    </div>
  );
}

export function FloatingContestPill() {
  const stats = useContestFirst100Stats();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 max-w-xs animate-bounce [animation-duration:3.5s]">
      <div className="relative rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-[#0b2c54] via-blue-900 to-emerald-800 text-white shadow-[0_12px_36px_rgba(0,0,0,0.45)] p-3 pr-8">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss contest reminder"
          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white/10 hover:bg-white/25 text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
        <Link href="/contest" className="block space-y-1">
          <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
            <Flame className="w-3 h-3 text-rose-400" />
            <span>FIRST 100 SEATS • {stats.seatsLeft} LEFT</span>
          </div>
          <p className="text-xs font-black leading-snug">
            🏆 Win a Brand New Laptop + KSh 20,000!
          </p>
          <span className="inline-block bg-amber-300 text-slate-950 font-black text-[11px] px-2.5 py-1 rounded-lg">
            Claim Your Contest Seat →
          </span>
        </Link>
      </div>
    </div>
  );
}
