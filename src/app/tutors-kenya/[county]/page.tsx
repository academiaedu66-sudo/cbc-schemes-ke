import type { Metadata } from 'next';
import Link from 'next/link';
import IntentAutoRedirect from '@/components/IntentAutoRedirect';

export const TOP_KENYA_COUNTIES = [
  { slug: 'nairobi', name: 'Nairobi', areas: 'Westlands, Kilimani, Karen, Langata, Kasarani, Embakasi & South B' },
  { slug: 'kiambu', name: 'Kiambu', areas: 'Thika, Ruaka, Kikuyu, Ruiru, Juja & Limuru' },
  { slug: 'mombasa', name: 'Mombasa', areas: 'Nyali, Bamburi, Likoni, Kizingo & Changamwe' },
  { slug: 'kisumu', name: 'Kisumu', areas: 'Milimani, Kondele, Mamboleo & Nyalenda' },
  { slug: 'nakuru', name: 'Nakuru', areas: 'Milimani, Naivasha, Gilgil & Lanet' },
  { slug: 'eldoret', name: 'Eldoret', areas: 'Elgon View, Pioneer, Langas & Kapsoya' },
  { slug: 'machakos', name: 'Machakos', areas: 'Syokimau, Athi River, Mlolongo & Kangundo' },
  { slug: 'nyeri', name: 'Nyeri', areas: 'Karatina, Othaya & Nyeri Town' },
  { slug: 'kakamega', name: 'Kakamega', areas: 'Lurambi, Mumias & Kakamega Town' },
  { slug: 'thika', name: 'Thika', areas: 'Makongeni, Section 9, Landless & Ngoingwa' },
];

export function generateStaticParams() {
  return TOP_KENYA_COUNTIES.map((c) => ({ county: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ county: string }>;
}): Promise<Metadata> {
  const { county } = await params;
  const info = TOP_KENYA_COUNTIES.find((c) => c.slug === county.toLowerCase()) || {
    slug: county,
    name: county.charAt(0).toUpperCase() + county.slice(1),
    areas: 'all estates and schools',
  };

  return {
    title: `Holiday & Home CBC Tutors in ${info.name}, Kenya | CBCMATERIALS.SHOP`,
    description: `Find verified CBC home and holiday tutors in ${info.name} (${info.areas}) for PP1 to Grade 12. Instant tutor matching for Mathematics, English, Kiswahili, Science & KJSEA prep.`,
    keywords: [
      `home tutor ${info.name}`,
      `holiday tuition ${info.name}`,
      `CBC private teacher ${info.name}`,
      `KJSEA tutor ${info.name}`,
    ],
    alternates: {
      canonical: `https://www.cbcmaterials.shop/tutors-kenya/${info.slug}`,
    },
  };
}

export default async function CountyTutorsPage({
  params,
}: {
  params: Promise<{ county: string }>;
}) {
  const { county } = await params;
  const info = TOP_KENYA_COUNTIES.find((c) => c.slug === county.toLowerCase()) || {
    slug: county,
    name: county.charAt(0).toUpperCase() + county.slice(1),
    areas: 'all estates and schools',
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `How do I book a verified CBC home or holiday tutor in ${info.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Open the Live Tuition Hub on CBCMATERIALS.SHOP, select ${info.name}, choose your learner's grade (PP1–Grade 12) and subject, and get matched immediately with verified teachers covering ${info.areas}.`,
        },
      },
    ],
  };

  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    `Looking for a verified CBC home or holiday tutor in ${info.name} (${info.areas})? Get matched here: https://www.cbcmaterials.shop/tutors-kenya/${info.slug}`
  )}`;

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <IntentAutoRedirect targetHref="/?hub=tuition" delayMs={1200} />
      <div className="max-w-xl w-full bg-slate-900 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 space-y-4 text-center shadow-2xl">
        <span className="inline-block bg-emerald-500/20 text-emerald-300 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
          {info.name}, Kenya • Verified CBC Tutors
        </span>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
          Holiday &amp; Home CBC Tutors in {info.name}
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Instant matching with verified Kenyan CBC teachers across <strong>{info.areas}</strong> for Pre-Primary, Primary, Junior School (KJSEA Grades 7–9), and Senior School.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/?hub=tuition"
            className="inline-flex items-center justify-center bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm px-6 py-3 rounded-xl transition"
          >
            Match Tutor in {info.name} Now →
          </Link>
          <a
            href={waShareHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-3 rounded-xl transition"
          >
            Share in {info.name} Groups
          </a>
        </div>
      </div>
    </main>
  );
}
