import type { Metadata } from 'next';
import Link from 'next/link';
import IntentAutoRedirect from '@/components/IntentAutoRedirect';

export const metadata: Metadata = {
  title: 'CBC Holiday & Online Teaching Gigs in Kenya | CBCMATERIALS.SHOP',
  description:
    'Teachers in Kenya: get matched with parents and learners seeking holiday, home, and online CBC tuition (PP1 to Grade 12) across all 47 counties.',
  alternates: {
    canonical: 'https://www.cbcmaterials.shop/teaching-gigs-kenya',
  },
};

export default function TeachingGigsKenyaPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <IntentAutoRedirect targetHref="/?hub=teacher-gigs" delayMs={900} />
      <div className="max-w-xl w-full bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 sm:p-8 space-y-4 text-center shadow-2xl">
        <span className="inline-block bg-indigo-500/20 text-indigo-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          CBCMATERIALS.SHOP • Teacher Gig Dispatch
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Holiday &amp; Online CBC Teaching Gigs in Kenya
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Routing you to the Teacher Tuition Gig hub so you can register your subjects, county, and availability to receive matched learners.
        </p>
        <div className="pt-2">
          <Link
            href="/?hub=teacher-gigs"
            className="inline-flex items-center justify-center bg-indigo-500 hover:bg-indigo-400 text-white font-black text-sm px-6 py-3 rounded-xl transition"
          >
            Open Teacher Gig Hub Now →
          </Link>
        </div>
      </div>
    </main>
  );
}
