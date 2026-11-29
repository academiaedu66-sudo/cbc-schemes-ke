import type { Metadata } from 'next';
import Link from 'next/link';
import IntentAutoRedirect from '@/components/IntentAutoRedirect';

export const metadata: Metadata = {
  title: 'Find Verified Holiday & Home CBC Tutors in Kenya | CBCMATERIALS.SHOP',
  description:
    'Instant Uber-style tutor matching for Kenyan learners (PP1 to Grade 12). Get matched with verified holiday and home CBC teachers across Nairobi, Mombasa, Kisumu, Nakuru & all 47 counties.',
  keywords: [
    'holiday tutors Kenya',
    'home tuition Kenya',
    'CBC private tutor Nairobi',
    'KJSEA tutor Kenya',
    'online CBC tuition Kenya',
  ],
  alternates: {
    canonical: 'https://www.cbcmaterials.shop/tutors-kenya',
  },
};

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How quickly can I get a holiday or home CBC tutor in Kenya?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Select your learner grade (PP1 to Grade 12), subject, and county on CBCMATERIALS.SHOP to get matched immediately with verified Kenyan CBC teachers.',
      },
    },
    {
      '@type': 'Question',
      name: 'Which Kenyan counties and subjects are covered?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'All 47 Kenyan counties including Nairobi, Kiambu, Mombasa, Kisumu, Nakuru, and Eldoret, plus live online tuition for Mathematics, English, Kiswahili, Integrated Science, and Senior School pathways.',
      },
    },
  ],
};

export default function TutorsKenyaPage() {
  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    'Need a verified holiday or home CBC tutor in Kenya (PP1–Grade 12)? Get matched fast here: https://www.cbcmaterials.shop/tutors-kenya'
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
      <IntentAutoRedirect targetHref="/?hub=tuition" delayMs={1200} />
      <div className="max-w-xl w-full bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 space-y-4 text-center shadow-2xl">
        <span className="inline-block bg-emerald-500/20 text-emerald-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          CBCMATERIALS.SHOP • Live Tutor Matching
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Instant Holiday &amp; Home CBC Tutors in Kenya
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Connecting learners (PP1 to Grade 12) with verified Kenyan CBC teachers across Nairobi, Kiambu, Mombasa, Kisumu, Nakuru, Eldoret &amp; all 47 counties — Mathematics, English, Kiswahili, Integrated Science &amp; KJSEA prep.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/?hub=tuition"
            className="inline-flex items-center justify-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm px-6 py-3 rounded-xl transition"
          >
            Open Live Tuition Tab Now →
          </Link>
          <a
            href={waShareHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-3 rounded-xl transition"
          >
            Share on WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
