import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BookOpen, GraduationCap, Layers } from 'lucide-react';
import FlashcardsStudyClient, { type StudyFlashcard } from '@/components/FlashcardsStudyClient';
import AffiliatePartnersStrip from '@/components/AffiliatePartnersStrip';
import SiteFooter from '@/components/SiteFooter';
import { getAllGradeSeoInfos, SITE_URL } from '@/lib/seo-catalog';

export const metadata: Metadata = {
  title: 'Free CBC Revision Flashcards, Majibu ya KJSEA, KPSEA & KEYA Practice Q&A | CBCMATERIALS.SHOP',
  description:
    'Study FREE interactive CBC Flashcards and Practice Q&A with instant answers (Majibu ya KJSEA, KPSEA Grade 6, KEYA Grade 3 & Grade 10–12 Senior School). Build your daily study streak and unlock full PDF/Word Marking Schemes.',
  keywords: [
    'free CBC flashcards Kenya',
    'majibu ya kjsea practice questions',
    'kpsea revision questions and answers pdf',
    'keya grade 3 practice questions',
    'grade 10 senior school revision Kenya',
    'CBC online revision Kenya free',
  ],
  alternates: {
    canonical: `${SITE_URL}/flashcards`,
  },
};

const CBC_FLASHCARDS: StudyFlashcard[] = [
  {
    id: 'kjsea-math-1',
    level: 'KJSEA (Grade 7-9)',
    subject: 'Mathematics',
    question: 'KJSEA Mathematics: A trader buys a textbook for KSh 800 and sells it at a 25% profit. What is the selling price?',
    answer: 'Profit = 25% of 800 = (25/100) × 800 = KSh 200. Selling Price = 800 + 200 = KSh 1,000.',
    topicHref: '/topics/kjsea-exams',
  },
  {
    id: 'kjsea-sci-1',
    level: 'KJSEA (Grade 7-9)',
    subject: 'Integrated Science',
    question: 'KJSEA Integrated Science: State two differences between physical changes and chemical changes with examples.',
    answer: '1. Physical changes are reversible and form no new substance (e.g., melting ice or dissolving salt in water). 2. Chemical changes are usually irreversible and form a new substance (e.g., rusting of iron or burning paper).',
    topicHref: '/topics/kjsea-exams',
  },
  {
    id: 'kjsea-kis-1',
    level: 'KJSEA (Grade 7-9)',
    subject: 'Kiswahili (Majibu ya KJSEA)',
    question: 'Majibu ya KJSEA Kiswahili: Taja na ueleze ngeli ya neno "kitabu" katika umoja na wingi.',
    answer: 'Neno "kitabu" lipo katika ngeli ya KI-VI. Umoja: Kitabu kizuri kimesomwa. Wingi: Vitabu vizuri vimesomwa.',
    topicHref: '/topics/knec-examinations',
  },
  {
    id: 'kjsea-eng-1',
    level: 'KJSEA (Grade 7-9)',
    subject: 'English',
    question: 'KJSEA English: Rewrite in Passive Voice — "The Grade 9 learners planted forty indigenous trees."',
    answer: 'Forty indigenous trees were planted by the Grade 9 learners.',
    topicHref: '/topics/kjsea-exams',
  },
  {
    id: 'kpsea-sci-1',
    level: 'KPSEA (Grade 6)',
    subject: 'Science & Technology',
    question: 'KPSEA Grade 6 Science: Which component of blood is responsible for transporting oxygen from the lungs to body tissues?',
    answer: 'Red blood cells (erythrocytes), which contain the iron-rich pigment haemoglobin that binds and transports oxygen.',
    topicHref: '/topics/kpsea-exams',
  },
  {
    id: 'kpsea-math-1',
    level: 'KPSEA (Grade 6)',
    subject: 'Mathematics',
    question: 'KPSEA Grade 6 Mathematics: Find the area of a rectangular school garden measuring 18 m long and 12 m wide.',
    answer: 'Area = Length × Width = 18 m × 12 m = 216 m².',
    topicHref: '/topics/kpsea-exams',
  },
  {
    id: 'kpsea-sst-1',
    level: 'KPSEA (Grade 6)',
    subject: 'Social Studies',
    question: 'KPSEA Grade 6 Social Studies: Name the three arms of the Government of Kenya under the 2010 Constitution.',
    answer: '1. The Executive (led by the President), 2. The Legislature (Parliament — National Assembly & Senate), and 3. The Judiciary (Courts led by the Chief Justice).',
    topicHref: '/topics/kpsea-exams',
  },
  {
    id: 'keya-eng-1',
    level: 'KEYA (Grade 3)',
    subject: 'English Activities',
    question: 'KEYA Grade 3 Assessment: Give the plural form of the words: (a) child, (b) leaf, (c) mango.',
    answer: '(a) children, (b) leaves, (c) mangoes.',
    topicHref: '/topics/knec-examinations',
  },
  {
    id: 'keya-math-1',
    level: 'KEYA (Grade 3)',
    subject: 'Mathematics Activities',
    question: 'KEYA Grade 3 Maths: A farmer has 456 goats and buys 138 more goats. How many goats does the farmer have altogether?',
    answer: '456 + 138 = 594 goats.',
    topicHref: '/topics/knec-examinations',
  },
  {
    id: 'senior-bio-1',
    level: 'Senior School (Grade 10-12)',
    subject: 'Biology (STEM)',
    question: 'Senior School Grade 10 Biology: Explain the role of mitochondria in living cells.',
    answer: 'Mitochondria are the site of aerobic cellular respiration, converting glucose and oxygen into ATP (usable chemical energy) required for cell division, active transport, and growth.',
    topicHref: '/topics/senior-school-pathways',
  },
  {
    id: 'senior-chem-1',
    level: 'Senior School (Grade 10-12)',
    subject: 'Chemistry (STEM)',
    question: 'Senior School Grade 10 Chemistry: What is the difference between atomic number and mass number?',
    answer: 'Atomic number (Z) is the number of protons in the nucleus of an atom. Mass number (A) is the total sum of protons and neutrons in the nucleus.',
    topicHref: '/topics/senior-school-pathways',
  },
  {
    id: 'senior-math-1',
    level: 'Senior School (Grade 10-12)',
    subject: 'Core Mathematics',
    question: 'Senior School Grade 10 Core Maths: Solve the quadratic equation x² − 5x + 6 = 0.',
    answer: 'Factorizing gives (x − 2)(x − 3) = 0, therefore x = 2 or x = 3.',
    topicHref: '/topics/senior-school-pathways',
  },
];

export default function FlashcardsPage() {
  const allGrades = getAllGradeSeoInfos();

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Quiz',
      name: 'Free Kenya CBC Revision Flashcards (KJSEA, KPSEA, KEYA & Senior School)',
      educationalLevel: 'Primary, Junior School & Senior School (PP1-Grade 12)',
      inLanguage: ['en-KE', 'sw-KE'],
      provider: {
        '@type': 'EducationalOrganization',
        name: 'CBCMATERIALS.SHOP',
        url: SITE_URL,
      },
      hasPart: CBC_FLASHCARDS.map((c) => ({
        '@type': 'Question',
        name: c.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: c.answer,
        },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: 'Kenya CBC Free Interactive Revision & Exam Prep Hub (PP1–Grade 12)',
      description:
        'Interactive flashcards, KJSEA/KPSEA/KEYA practice Q&A, KICD schemes of work, and official marking schemes for Kenyan learners and teachers.',
      provider: {
        '@type': 'Organization',
        name: 'CBCMATERIALS.SHOP',
        sameAs: SITE_URL,
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'KES',
        availability: 'https://schema.org/InStock',
      },
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      <div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <header className="bg-emerald-950 text-white border-b border-emerald-800">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-black hover:text-amber-300 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>CBCMATERIALS.SHOP Home</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/contest"
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-3.5 py-2 rounded-xl"
              >
                🏆 National Contest (Win Laptop)
              </Link>
              <Link
                href="/tutors-kenya"
                className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
              >
                Book CBC Tutor
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
          <section className="space-y-2.5 text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-black uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5" />
              FREE INTERACTIVE CBC STUDY HUB • KJSEA • KPSEA • KEYA • SENIOR SCHOOL
            </span>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-slate-950">
              Free CBC Revision Flashcards &amp; Majibu ya KJSEA Practice Q&amp;A
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Flip cards to test yourself, earn Study XP, build your daily revision streak, and unlock full printable PDF &amp; Editable Word Marking Schemes on <strong>CBCMATERIALS.SHOP</strong>.
            </p>
          </section>

          <FlashcardsStudyClient cards={CBC_FLASHCARDS} />

          <AffiliatePartnersStrip />

          {/* Khan Academy-Style Curriculum Progression Map */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-800">
              <Layers className="w-5 h-5" />
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                Complete CBC Grade Progression Map (PP1 – Grade 12)
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {allGrades.map((g) => (
                <Link
                  key={g.slug}
                  href={`/grades/${g.slug}`}
                  className="text-center text-xs font-black text-slate-800 hover:text-emerald-900 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 rounded-xl px-3 py-2.5 transition"
                >
                  {g.label}
                </Link>
              ))}
            </div>
            <div className="pt-2 flex flex-wrap gap-2 text-xs">
              <Link href="/topics/knec-examinations" className="inline-flex items-center gap-1 font-black text-[#0b2c54] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg">
                <BookOpen className="w-3.5 h-3.5" /> Majibu ya KJSEA &amp; KNEC Marking Schemes
              </Link>
              <Link href="/topics/schemes-of-work" className="inline-flex items-center gap-1 font-black text-[#0b2c54] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg">
                <BookOpen className="w-3.5 h-3.5" /> 2026 Schemes of Work
              </Link>
              <Link href="/topics/kpsea-exams" className="inline-flex items-center gap-1 font-black text-[#0b2c54] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg">
                <BookOpen className="w-3.5 h-3.5" /> KPSEA Grade 6 Exams
              </Link>
              <Link href="/topics/senior-school-pathways" className="inline-flex items-center gap-1 font-black text-[#0b2c54] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg">
                <BookOpen className="w-3.5 h-3.5" /> Senior School (Grades 10–12)
              </Link>
            </div>
          </section>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
