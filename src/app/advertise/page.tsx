import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BarChart3, Globe, Users } from 'lucide-react';
import AdvertiseBookingClient from '@/components/AdvertiseBookingClient';
import SiteFooter from '@/components/SiteFooter';
import { SITE_URL } from '@/lib/seo-catalog';

export const metadata: Metadata = {
  title: 'Advertise on CBCMATERIALS.SHOP | Reach Kenyan Teachers, Parents & Schools',
  description:
    'Book direct weekly Sponsored Ad Slots on CBCMATERIALS.SHOP (KSh 1,500–5,000/week via M-Pesa). Reach Kenyan schools, CBC teachers, parents, and learners across 1,257+ Google-indexed education pages.',
  alternates: {
    canonical: `${SITE_URL}/advertise`,
  },
};

export default function AdvertisePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      <div>
        <header className="bg-[#0b2c54] text-white border-b border-blue-900">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-black hover:text-amber-300 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>CBCMATERIALS.SHOP Home</span>
            </Link>
            <a
              href="https://wa.me/254728595160?text=Hello%20CBCMaterials%2C%20I%20want%20to%20advertise%20my%20school%2Fbusiness%20on%20your%20website."
              target="_blank"
              rel="noreferrer"
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl"
            >
              WhatsApp Ad Desk: 0728595160
            </a>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
          <section className="text-center max-w-3xl mx-auto space-y-3">
            <span className="inline-block bg-amber-100 text-amber-950 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
              DIRECT SPONSORSHIPS • SCHOOLS • BOOKSHOPS • TUTORS • PUBLISHERS
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-950">
              Advertise to Kenyan Teachers, Parents &amp; Students on CBCMATERIALS.SHOP
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Put your school admissions, bookshop, uniform store, college intake, or tuition center directly in front of high-intent Kenyan educators and families browsing <strong>6,534+ CBC resources</strong> across <strong>1,257+ Google-indexed pages</strong>.
            </p>
          </section>

          {/* Trust Metrics Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-4xl mx-auto text-center">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <Globe className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
              <p className="text-xl font-black text-slate-900">1,257+ Indexed Pages</p>
              <p className="text-xs text-slate-500">Live &amp; growing daily on Google Search</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <Users className="w-6 h-6 text-sky-600 mx-auto mb-1" />
              <p className="text-xl font-black text-slate-900">47 Kenyan Counties</p>
              <p className="text-xs text-slate-500">Teachers, Parents, Principals &amp; Learners</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <BarChart3 className="w-6 h-6 text-amber-600 mx-auto mb-1" />
              <p className="text-xl font-black text-slate-900">Instant Activation</p>
              <p className="text-xs text-slate-500">Book in 30 seconds via M-Pesa STK Push</p>
            </div>
          </div>

          <AdvertiseBookingClient />
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
