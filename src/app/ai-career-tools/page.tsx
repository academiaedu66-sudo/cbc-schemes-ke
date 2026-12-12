import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Briefcase, CheckCircle2, Globe2, Mic, Sparkles } from 'lucide-react';
import CvResumeGeneratorButton from '@/components/CvResumeGeneratorButton';
import InterviewCoachButton from '@/components/InterviewCoachButton';
import AffiliatePartnersStrip from '@/components/AffiliatePartnersStrip';
import SiteFooter from '@/components/SiteFooter';
import { SITE_URL } from '@/lib/seo-catalog';

export const metadata: Metadata = {
  title: 'Free AI Job-Link Resume Builder (PDF + Word) & Live Interview Copilot | Global Career Tools',
  description:
    'Paste any job link worldwide (USA, UK, Canada, Europe, Remote) to generate an ATS-ready Executive Resume (5 Kickresume-inspired PDF & Word formats) + Universal Generalist Resume + Real-Time AI Live Interview Copilot.',
  keywords: [
    'AI resume builder from job link',
    'free executive resume PDF Word generator',
    'universal generalist resume maker',
    'AI live interview copilot',
    'real-time interview question answer helper',
    'ATS resume templates PDF DOCX',
  ],
  alternates: {
    canonical: `${SITE_URL}/ai-career-tools`,
  },
};

export default function GlobalAiCareerToolsPage() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'AI Job-Link Executive Resume Builder & Live Interview Copilot',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Chrome Extension',
      url: `${SITE_URL}/ai-career-tools`,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      description:
        'Generate job-tailored and universal generalist executive resumes in 5 distinct visual formats (PDF & Word .docx) plus real-time spoken interview coaching.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Does the AI Resume Builder work for jobs in the USA, UK, Canada, and remote roles?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Enter any city/country via live global address search and country dial-code selector. All companies, education placeholders, and phrasing adapt strictly to your chosen location.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I download my resume as both PDF and editable Microsoft Word (.docx)?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Every generated resume (both Job-Tailored and Universal Generalist) includes one-click Download PDF (.pdf), Download Word (.docx), and Coloured Visual Print PDF buttons.',
          },
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between">
      <div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <header className="border-b border-white/10 bg-slate-900/90">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-sky-300 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>CBCMATERIALS.SHOP Global Career Suite</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/advertise"
                className="text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg"
              >
                Advertise With Us
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
          <section className="text-center space-y-4 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-black px-3.5 py-1 uppercase tracking-wider">
              <Globe2 className="w-3.5 h-3.5" />
              GLOBAL CAREER SUITE • USA • UK • CANADA • EUROPE • REMOTE
            </span>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              AI Job-Link Executive Resume Maker &amp; Live Interview Copilot
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Paste any job posting link worldwide to generate a **Job-Tailored Executive Resume** + **Universal Generalist Resume** across **5 rotating designer layouts** (direct `.pdf` &amp; `.docx` download), then practice and ace your call with our **Real-Time Live Interview Copilot**.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <CvResumeGeneratorButton />
              <InterviewCoachButton hero />
            </div>

            {/* Direct Tier-1 Regional Hubs (USA, UK, Canada & Top 20 Interview Q&A) */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-3 text-xs">
              <Link
                href="/ai-career-tools/usa-resume-builder"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-black transition"
              >
                🇺🇸 USA Resume Builder →
              </Link>
              <Link
                href="/ai-career-tools/uk-cv-builder"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-black transition"
              >
                🇬🇧 UK CV Builder →
              </Link>
              <Link
                href="/ai-career-tools/canada-resume-builder"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-black transition"
              >
                🇨🇦 Canada Resume Builder →
              </Link>
              <Link
                href="/ai-career-tools/interview-questions"
                className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-black transition"
              >
                🎙️ Top 20 US/UK/CA Interview Q&amp;A →
              </Link>
            </div>
          </section>

          {/* Feature Highlights */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-2">
              <Sparkles className="w-5 h-5 text-amber-300" />
              <h2 className="text-sm font-black">5 Distinct Rotating Executive Layouts</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every request automatically rotates across 5 Kickresume-inspired formats (Deep Navy, Emerald Sidebar, Swiss Single-Column, Burgundy Split, Royal Teal Cards) with direct PDF &amp; Word (.docx) downloads.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-2">
              <Briefcase className="w-5 h-5 text-emerald-300" />
              <h2 className="text-sm font-black">Universal Generalist Resume Included</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Alongside your job-tailored resume, automatically receive a smart cross-industry Generalist Resume ready to apply on LinkedIn, Indeed, Upwork, RemoteOK, and company portals worldwide.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-2">
              <Mic className="w-5 h-5 text-sky-300" />
              <h2 className="text-sm font-black">Dual-Pane Live Interview Copilot</h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Live microphone transcription, automatic question detection, instant spoken-ready &amp; STAR answers, follow-up questions, meeting recaps, and a downloadable Chrome Extension.
              </p>
            </div>
          </section>

          {/* High-RPM Global Affiliate Partners Strip */}
          <AffiliatePartnersStrip dark />

          {/* Clean Value Checklist */}
          <section className="rounded-2xl bg-slate-900/70 border border-white/10 p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-200">
            {[
              'Live global address search & country dial-code phone selector',
              '4+ chronological experience roles with highlighted skill pills',
              'Direct one-click Download PDF (.pdf) & Microsoft Word (.docx)',
              'Pinnable Chrome Extension (.zip) for real-time interview coaching',
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </section>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
