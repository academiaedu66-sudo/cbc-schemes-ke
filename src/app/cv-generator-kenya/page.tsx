import type { Metadata } from 'next';
import CvResumeGeneratorButton from '@/components/CvResumeGeneratorButton';
import InterviewCoachButton from '@/components/InterviewCoachButton';

export const metadata: Metadata = {
  title: 'AI Job-Link CV & Resume Generator Kenya (Executive Coloured PDF) | CBCMATERIALS.SHOP',
  description:
    'Paste any job link in Kenya or abroad and get a tailored Executive Coloured ATS Full CV + 1-Page Resume PDF. FREE for 24 hours today (normally KSh 1,500 via M-Pesa).',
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
        text: 'Paste the link of the job you are applying for and enter your profile details & photo. We read the job requirements and generate a tailored Deep Navy Executive Coloured Resume, Full ATS CV, and Cover Pitch PDF.',
      },
    },
  ],
};

export default function CvGeneratorKenyaPage() {
  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    'Paste any job link and get a tailored Executive Coloured ATS CV & 1-Page Resume PDF here (24h FREE promo today!): https://www.cbcmaterials.shop/cv-generator-kenya'
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_SCHEMA) }}
      />
      <div className="max-w-xl w-full bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 sm:p-8 space-y-5 text-center shadow-2xl">
        <span className="inline-block bg-indigo-500/20 text-indigo-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          CBCMATERIALS.SHOP • Executive Coloured ATS CV &amp; Resume
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Paste Any Job Link → Get Your Best Executive Coloured CV &amp; Resume
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Enter your profile information &amp; job link. We read the exact job requirements and craft a tailored <strong>Deep Navy Two-Column Executive Resume</strong>, <strong>Full ATS CV</strong>, and <strong>Cover Pitch</strong> ready to save as a coloured PDF.
        </p>
        <div className="flex flex-col items-center gap-3 pt-1">
          <CvResumeGeneratorButton />
          <InterviewCoachButton />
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
