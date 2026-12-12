import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Globe2, HelpCircle, Sparkles } from 'lucide-react';
import CvResumeGeneratorButton from '@/components/CvResumeGeneratorButton';
import InterviewCoachButton from '@/components/InterviewCoachButton';
import AffiliatePartnersStrip from '@/components/AffiliatePartnersStrip';
import SiteFooter from '@/components/SiteFooter';
import {
  getGlobalCareerRegionBySlug,
  GLOBAL_CAREER_REGION_PAGES,
} from '@/lib/global-career-pages';
import { SITE_URL } from '@/lib/seo-catalog';

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return GLOBAL_CAREER_REGION_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getGlobalCareerRegionBySlug(slug);
  if (!page) return { title: 'AI Career Tools' };

  const canonicalUrl = `${SITE_URL}/ai-career-tools/${page.slug}`;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    keywords: page.keywords,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        [page.localeCode]: canonicalUrl,
        en: canonicalUrl,
      },
    },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url: canonicalUrl,
      type: 'website',
    },
  };
}

export default async function GlobalCareerRegionDetailPage({ params }: Props) {
  const { slug } = await params;
  const page = getGlobalCareerRegionBySlug(slug);
  if (!page) redirect('/ai-career-tools');

  const canonicalUrl = `${SITE_URL}/ai-career-tools/${page.slug}`;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: page.h1Title,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Chrome Extension',
      url: canonicalUrl,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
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
              href="/ai-career-tools"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-sky-300 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Global AI Career Suite</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link href="/ai-career-tools/usa-resume-builder" className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-bold">
                🇺🇸 USA
              </Link>
              <Link href="/ai-career-tools/uk-cv-builder" className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-bold">
                🇬🇧 UK
              </Link>
              <Link href="/ai-career-tools/canada-resume-builder" className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-bold">
                🇨🇦 Canada
              </Link>
              <Link href="/ai-career-tools/interview-questions" className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 font-black">
                🎙️ Top 20 Interview Q&amp;A
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
          <section className="text-center space-y-4 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-black px-3.5 py-1 uppercase tracking-wider">
              <Globe2 className="w-3.5 h-3.5" />
              {page.badge}
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              {page.h1Title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{page.subtitle}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <CvResumeGeneratorButton />
              <InterviewCoachButton hero />
            </div>
          </section>

          {/* Supported ATS Portals */}
          <section className="rounded-2xl bg-slate-900 border border-white/10 p-5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Optimised for {page.countryName} ATS Portals:
            </span>
            <div className="flex flex-wrap gap-2">
              {page.atsSystems.map((ats) => (
                <span
                  key={ats}
                  className="text-xs font-bold bg-white/10 border border-white/15 px-3 py-1 rounded-full text-slate-100"
                >
                  {ats}
                </span>
              ))}
            </div>
          </section>

          {/* Key Regional Resume Standards */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {page.keyRules.map((rule, i) => (
              <div key={i} className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-2">
                <h2 className="text-sm font-black text-sky-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{rule.title}</span>
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">{rule.detail}</p>
              </div>
            ))}
          </section>

          {/* High-RPM Affiliate Partner Strip */}
          <AffiliatePartnersStrip dark />

          {/* Regional FAQs */}
          <section className="rounded-2xl bg-slate-900 border border-white/10 p-6 space-y-4 text-left">
            <h2 className="text-base font-black flex items-center gap-2 text-white">
              <HelpCircle className="w-5 h-5 text-sky-400" />
              <span>Frequently Asked Questions — {page.countryName} Resume &amp; CV Builder</span>
            </h2>
            <div className="space-y-3">
              {page.faqs.map((faq, idx) => (
                <div key={idx} className="rounded-xl bg-slate-950 border border-white/10 p-4 space-y-1.5">
                  <h3 className="text-sm font-black text-sky-200">{faq.q}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
