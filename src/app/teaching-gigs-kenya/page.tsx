import type { Metadata } from 'next';
import Link from 'next/link';
import IntentAutoRedirect from '@/components/IntentAutoRedirect';

export const metadata: Metadata = {
  title: 'CBC Holiday & Online Teaching Gigs in Kenya | CBCMATERIALS.SHOP',
  description:
    'Teachers in Kenya: get matched with parents and learners seeking holiday, home, and online CBC tuition (PP1 to Grade 12) across all 47 counties.',
  keywords: [
    'teaching gigs Kenya',
    'holiday tuition jobs Kenya',
    'online CBC tutor jobs',
    'home tuition teacher Kenya',
    'TSC teacher side hustle Kenya',
  ],
  alternates: {
    canonical: 'https://www.cbcmaterials.shop/teaching-gigs-kenya',
  },
};

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How do teachers in Kenya get CBC tuition gigs on CBCMATERIALS.SHOP?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Register your teaching subjects, county, and availability on the Teacher Tuition Hub to get matched with parents and learners seeking holiday, home, or online tuition.',
      },
    },
  ],
};

export default function TeachingGigsKenyaPage() {
  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    'Teachers in Kenya: get matched with holiday, home & online CBC tuition gigs here: https://www.cbcmaterials.shop/teaching-gigs-kenya'
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
      <IntentAutoRedirect targetHref="/?hub=teacher-gigs" delayMs={1200} />
      <div className="max-w-xl w-full bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 sm:p-8 space-y-4 text-center shadow-2xl">
        <span className="inline-block bg-indigo-500/20 text-indigo-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          CBCMATERIALS.SHOP • Teacher Gig Dispatch
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Holiday &amp; Online CBC Teaching Gigs in Kenya
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Routing you to the Teacher Tuition Gig hub so you can register your subjects, county, and availability to receive matched learners across Kenya.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/?hub=teacher-gigs"
            className="inline-flex items-center justify-center bg-indigo-500 hover:bg-indigo-400 text-white font-black text-sm px-6 py-3 rounded-xl transition"
          >
            Open Teacher Gig Hub Now →
          </Link>
          <a
            href={waShareHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-3 rounded-xl transition"
          >
            Share with Teachers
          </a>
        </div>
      </div>
    </main>
  );
}
