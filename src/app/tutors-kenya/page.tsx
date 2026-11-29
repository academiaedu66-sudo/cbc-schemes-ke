import type { Metadata } from 'next';
import Link from 'next/link';
import IntentAutoRedirect from '@/components/IntentAutoRedirect';

export const metadata: Metadata = {
  title: 'Find Verified Holiday & Home CBC Tutors in Kenya | CBCMATERIALS.SHOP',
  description:
    'Instant Uber-style tutor matching for Kenyan learners (PP1 to Grade 12). Get matched with verified holiday and home CBC teachers across Nairobi, Mombasa, Kisumu, Nakuru & all 47 counties.',
  alternates: {
    canonical: 'https://www.cbcmaterials.shop/tutors-kenya',
  },
};

export default function TutorsKenyaPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <IntentAutoRedirect targetHref="/?hub=tuition" delayMs={900} />
      <div className="max-w-xl w-full bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 space-y-4 text-center shadow-2xl">
        <span className="inline-block bg-emerald-500/20 text-emerald-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          CBCMATERIALS.SHOP • Live Tutor Matching
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Instant Holiday &amp; Home CBC Tutors in Kenya
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Connecting you directly to verified CBC teachers for Primary, Junior School (Grades 7–9), and Senior School across all 47 Kenyan counties and online.
        </p>
        <div className="pt-2">
          <Link
            href="/?hub=tuition"
            className="inline-flex items-center justify-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm px-6 py-3 rounded-xl transition"
          >
            Open Live Tuition Tab Now →
          </Link>
        </div>
      </div>
    </main>
  );
}
