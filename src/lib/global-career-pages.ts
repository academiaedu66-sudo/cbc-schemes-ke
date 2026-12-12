export interface GlobalCareerRegionPage {
  slug: 'usa-resume-builder' | 'uk-cv-builder' | 'canada-resume-builder';
  countryName: string;
  localeCode: string;
  badge: string;
  metaTitle: string;
  metaDescription: string;
  h1Title: string;
  subtitle: string;
  keywords: string[];
  atsSystems: string[];
  keyRules: Array<{ title: string; detail: string }>;
  faqs: Array<{ q: string; a: string }>;
}

export const GLOBAL_CAREER_REGION_PAGES: GlobalCareerRegionPage[] = [
  {
    slug: 'usa-resume-builder',
    countryName: 'United States',
    localeCode: 'en-US',
    badge: 'USA ATS RESUME BUILDER • WORKDAY • GREENHOUSE • LEVER',
    metaTitle: 'Free AI Resume Builder USA (ATS Executive PDF & Word .docx) | Job-Link Tailor',
    metaDescription:
      'Paste any US job posting link (LinkedIn, Indeed, Greenhouse, Workday) to generate a tailored USA ATS Executive Resume + Universal Generalist Resume in 5 designer PDF & Word (.docx) layouts.',
    h1Title: 'AI Job-Link Resume Builder for USA Jobs (ATS PDF & Editable Word)',
    subtitle:
      'Built for US hiring standards across New York, Austin, Atlanta, Chicago, Seattle, and remote US roles. Paste any job link and download both a Job-Tailored Resume and a Universal Apply-Anywhere Resume in seconds.',
    keywords: [
      'AI resume builder USA',
      'free ATS resume maker United States',
      'job link resume tailor PDF Word',
      'Workday Greenhouse ATS resume template',
      'executive resume builder PDF DOCX',
    ],
    atsSystems: ['Workday', 'Greenhouse', 'Lever', 'iCIMS', 'ADP Workforce Now'],
    keyRules: [
      {
        title: 'Quantified Impact Bullets',
        detail:
          'US recruiters scan resumes in 6–8 seconds. Every role automatically highlights concrete metrics, percentages, and outcomes.',
      },
      {
        title: 'Strict ATS Keyword Alignment',
        detail:
          'Extracts structured JobPosting schema and core requirements directly from your pasted job link so you pass Workday and Greenhouse filters.',
      },
      {
        title: '5 Rotating Kickresume-Style Formats',
        detail:
          'Switch effortlessly between Deep Navy Executive, Emerald Sidebar, Swiss Single-Column, Burgundy Split, and Royal Teal Cards — downloadable as .PDF or editable .DOCX.',
      },
      {
        title: 'US Location & +1 Phone Formatting',
        detail:
          'Built-in global address search and +1 US dial-code formatting with US-matched companies and institutions.',
      },
    ],
    faqs: [
      {
        q: 'Does this AI resume builder work with US ATS systems like Workday and Greenhouse?',
        a: 'Yes. Every generated resume includes clean section headings, role-matched skill pills, and direct editable Microsoft Word (.docx) and clean PDF exports compatible with Workday, Greenhouse, Lever, and iCIMS.',
      },
      {
        q: 'Can I generate a general resume to apply across Indeed, LinkedIn, and ZipRecruiter?',
        a: 'Yes! Alongside your job-tailored resume, we automatically generate a Universal Generalist Resume in a distinct visual format ready for any US job board.',
      },
    ],
  },
  {
    slug: 'uk-cv-builder',
    countryName: 'United Kingdom',
    localeCode: 'en-GB',
    badge: 'UK CV BUILDER • REED • TOTALJOBS • LINKEDIN UK',
    metaTitle: 'Free AI CV Builder UK (ATS 2-Page Executive PDF & Word .docx)',
    metaDescription:
      'Create an ATS-optimised UK CV from any job link (Reed, Totaljobs, Indeed UK, LinkedIn UK). Download 5 distinct executive layouts in PDF and Word (.docx) plus a Universal Generalist CV.',
    h1Title: 'AI Job-Link CV Builder for UK Jobs (ATS Executive PDF & Word)',
    subtitle:
      'Tailored for United Kingdom recruiters across London, Manchester, Birmingham, Edinburgh, Bristol, and hybrid/remote UK roles. Paste any UK job advert and export polished PDF & Word CVs instantly.',
    keywords: [
      'AI CV builder UK',
      'free UK CV maker PDF Word',
      'ATS CV template United Kingdom',
      'Reed Totaljobs Indeed UK CV generator',
      '2 page UK executive CV template',
    ],
    atsSystems: ['Workday UK', 'Greenhouse', 'SmartRecruiters', 'Teamtailor', 'Bullhorn'],
    keyRules: [
      {
        title: 'UK 2-Page Executive CV Structure',
        detail:
          'Includes a sharp Personal Profile, 10–12 Core Competencies, 4+ chronological roles with measurable achievements, and UK-matched education.',
      },
      {
        title: 'UK +44 Phone & City Formatting',
        detail:
          'Select +44 United Kingdom directly in the phone selector and search any UK city or postcode with live address autocomplete.',
      },
      {
        title: 'Instant PDF & Editable Word (.docx)',
        detail:
          'UK recruitment agencies frequently request Word (.docx) CVs — download both .DOCX and coloured .PDF in one click.',
      },
      {
        title: 'Zero Duplicate Templates',
        detail:
          'Automatically rotates across 5 crisp executive designs so your CV stands out from generic templates.',
      },
    ],
    faqs: [
      {
        q: 'Why do UK recruiters often ask for a Word (.docx) CV as well as PDF?',
        a: 'Many UK recruitment agencies and ATS portals parse .docx files cleanly and add agency cover headers. Our builder gives you instant one-click downloads for both .DOCX and coloured .PDF.',
      },
      {
        q: 'Can I also practice for my UK job interview here?',
        a: 'Yes! Use the Live Interview Helper right on this page for real-time spoken STAR-method interview answers and follow-up questions.',
      },
    ],
  },
  {
    slug: 'canada-resume-builder',
    countryName: 'Canada',
    localeCode: 'en-CA',
    badge: 'CANADA RESUME BUILDER • INDEED CA • JOB BANK • LINKEDIN',
    metaTitle: 'Free AI Resume Builder Canada (ATS Executive PDF & Word .docx)',
    metaDescription:
      'Build a Canadian-standard ATS Resume from any job link in Toronto, Vancouver, Calgary, Montreal, or Ottawa. Download 5 distinct PDF & Word (.docx) resume formats + Live Interview Copilot.',
    h1Title: 'AI Job-Link Resume Builder for Canada Jobs (ATS PDF & Word)',
    subtitle:
      'Designed for Canadian hiring standards across Toronto, Vancouver, Calgary, Ottawa, Edmonton, and remote roles. Paste any Canadian job posting to get a tailored Executive Resume + Universal Generalist Resume.',
    keywords: [
      'AI resume builder Canada',
      'Canadian style resume maker PDF Word',
      'ATS resume builder Toronto Vancouver Calgary',
      'Indeed Canada Job Bank resume generator',
      'free executive resume template Canada',
    ],
    atsSystems: ['Workday', 'Dayforce', 'Taleo', 'Greenhouse', 'BambooHR'],
    keyRules: [
      {
        title: 'Canadian-Standard Reverse Chronological Layout',
        detail:
          'Clean Professional Summary, Core Competencies, 4+ progressive roles with achievement metrics, and Canadian-standard Education formatting.',
      },
      {
        title: 'Tailored to Any Canadian Job Link',
        detail:
          'Paste a link from Indeed Canada, Job Bank, LinkedIn, or Workday and match key employer requirements automatically.',
      },
      {
        title: 'Direct PDF & Editable Word (.docx) Export',
        detail:
          'Download an ATS-friendly Microsoft Word (.docx) file or a crisp coloured PDF with highlighted role skills.',
      },
      {
        title: 'Universal Generalist Resume Bonus',
        detail:
          'Automatically includes a versatile apply-anywhere Canadian resume in a second visual design.',
      },
    ],
    faqs: [
      {
        q: 'Does this follow the Canadian resume format for newcomers and experienced professionals?',
        a: 'Yes. It follows Canadian reverse-chronological standards focused on measurable accomplishments, transferable skills, and clean ATS formatting without unnecessary personal details.',
      },
      {
        q: 'Can I switch between different visual resume templates?',
        a: 'Yes. Every generation automatically picks a fresh template from 5 designer formats, and you can switch anytime before downloading PDF or Word (.docx).',
      },
    ],
  },
];

export function getGlobalCareerRegionBySlug(
  slug: string
): GlobalCareerRegionPage | undefined {
  return GLOBAL_CAREER_REGION_PAGES.find((p) => p.slug === slug);
}
