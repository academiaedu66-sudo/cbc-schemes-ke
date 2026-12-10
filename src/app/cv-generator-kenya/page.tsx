import type { Metadata } from 'next';
import CvResumeGeneratorButton from '@/components/CvResumeGeneratorButton';
import { formatCvPromoRemaining, isCvFreePromoActive } from '@/lib/cv-promo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Job-Link CV & Resume Generator Kenya (Coloured PDF — KSh 1,500) | CBCMATERIALS.SHOP',
  description:
    'Paste any job link in Kenya or abroad and get a tailored ATS-optimized Full CV + 1-Page Executive Resume in coloured PDF. Free 25% preview, unlock full PDF via M-Pesa (KSh 1,500).',
  keywords: [
    'CV writing Kenya',
    'ATS resume generator Kenya',
    'AI CV maker Kenya',
    'professional CV Nairobi',
    'job link CV tailor Kenya',
  ],
  alternates: {
    canonical: 'https://www.cbcmaterials.shop/cv-generator-kenya',
  },
};

const FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How does the Job-Link CV & Resume Generator work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Paste the link of the job you are applying for and enter your contact details. We read the job requirements, draft a tailored Full ATS CV and 1-Page Coloured Resume, show a 25% preview for free, and unlock the full coloured PDF via M-Pesa STK Push (KSh 1,500).',
      },
    },
  ],
};

export default function CvGeneratorKenyaPage() {
  const freePromo = isCvFreePromoActive();
  const promoLeft = formatCvPromoRemaining();
  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    freePromo
      ? '🎉 FREE FOR 24 HOURS TODAY (Normally KSh 1,500): Paste any job link and get a tailored coloured ATS CV & 1-Page Executive Resume PDF FREE here: https://www.cbcmaterials.shop/cv-generator-kenya'
      : 'Need a job-winning coloured CV & 1-Page Resume tailored to any job link? Preview 25% free here: https://www.cbcmaterials.shop/cv-generator-kenya'
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
      <div className="max-w-xl w-full bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 sm:p-8 space-y-5 text-center shadow-2xl">
        <span className="inline-block bg-indigo-500/20 text-indigo-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          CBCMATERIALS.SHOP • Coloured ATS CV &amp; Resume
        </span>
        {freePromo && (
          <div className="bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-black px-4 py-2 rounded-xl">
            🎉 FREE FOR 24 HOURS TODAY (Normally KSh 1,500){promoLeft ? ` • ${promoLeft}` : ''}
          </div>
        )}
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Paste Any Job Link → Get Your Best Coloured CV &amp; Resume
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          {freePromo ? (
            <>
              Enter your contact details and job link. We read the exact job requirements, draft both a tailored <strong>Full ATS CV</strong> and a <strong>1-Page Executive Resume</strong>, and unlock your <strong>full coloured PDF completely FREE for 24 hours today</strong> (normally KSh 1,500).
            </>
          ) : (
            <>
              Enter your contact details and job link. We read the exact job requirements, draft both a tailored <strong>Full ATS CV</strong> and a <strong>1-Page Executive Resume</strong>, let you preview <strong>25% free in colour</strong>, and unlock the full coloured PDF for <strong>KSh 1,500</strong> via M-Pesa.
            </>
          )}
        </p>
        <div className="flex flex-col items-center gap-3 pt-1">
          <CvResumeGeneratorButton />
          <a
            href={waShareHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition"
          >
            Share on WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
