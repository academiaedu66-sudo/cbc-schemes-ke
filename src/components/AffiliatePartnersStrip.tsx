'use client';

import React from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';

interface PartnerOffer {
  id: string;
  name: string;
  badge: string;
  description: string;
  cta: string;
  href: string;
}

const GLOBAL_PARTNERS: PartnerOffer[] = [
  {
    id: 'payoneer',
    name: 'Payoneer Global Payouts',
    badge: 'USD / GBP / EUR',
    description:
      'Receive remote job, AI training & freelance earnings from US/UK/EU employers and withdraw directly to M-Pesa or local bank.',
    cta: 'Open Free Account →',
    href: 'https://www.payoneer.com/',
  },
  {
    id: 'coursera',
    name: 'Coursera Professional Certificates',
    badge: 'GOOGLE • META • IBM',
    description:
      'Boost your resume with accredited certificates in Data Analytics, Project Management, AI & IT Support recognized globally.',
    cta: 'Explore Certificates →',
    href: 'https://www.coursera.org/',
  },
  {
    id: 'udemy',
    name: 'Udemy Career & Coding Courses',
    badge: 'SKILLS UPGRADE',
    description:
      'Master Python, Excel, Digital Marketing, Virtual Assistance & Web Development with lifetime-access video courses.',
    cta: 'Browse Top Courses →',
    href: 'https://www.udemy.com/',
  },
  {
    id: 'grammarly',
    name: 'Grammarly Writing Assistant',
    badge: 'RESUME & EMAILS',
    description:
      'Polish cover letters, client proposals, remote assessments, and professional emails with instant AI grammar & tone checks.',
    cta: 'Try Grammarly Free →',
    href: 'https://www.grammarly.com/',
  },
];

export default function AffiliatePartnersStrip({
  dark = false,
}: {
  dark?: boolean;
}) {
  return (
    <section
      className={`rounded-2xl border p-5 space-y-3.5 text-left ${
        dark
          ? 'bg-slate-900/90 border-white/15 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className={`w-4 h-4 ${dark ? 'text-amber-300' : 'text-emerald-700'}`} />
          <h2 className="text-sm sm:text-base font-black">
            Recommended Global Career, Payout &amp; Upskilling Partners
          </h2>
        </div>
        <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
          Partner Resources
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {GLOBAL_PARTNERS.map((p) => (
          <a
            key={p.id}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition ${
              dark
                ? 'bg-slate-950/70 border-white/10 hover:border-sky-400/60'
                : 'bg-slate-50 border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40'
            }`}
          >
            <div className="space-y-1.5">
              <span
                className={`inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  dark ? 'bg-sky-500/20 text-sky-300' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {p.badge}
              </span>
              <h3 className="text-xs sm:text-sm font-black leading-snug">{p.name}</h3>
              <p className={`text-[11px] leading-relaxed ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                {p.description}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-black ${
                dark ? 'text-amber-300' : 'text-[#0b2c54]'
              }`}
            >
              <span>{p.cta}</span>
              <ExternalLink className="w-3 h-3" />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
