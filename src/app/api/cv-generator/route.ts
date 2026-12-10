import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/lib/supabase';
import { resolveGeminiApiKey } from '@/lib/counselling';
import { formatPayHeroAuthHeader, getStoredPaymentConfig } from '@/lib/payment-config';
import { verifyAdminPasswordString } from '@/lib/admin-auth';
import { isCvFreePromoActive } from '@/lib/cv-promo';

export const maxDuration = 60;

const BUCKET = 'cbc-materials';
const ADMIN_SIDEHUSTLES_KEY = '_system/admin-sidehustles-resume.json';
const CV_PRICE_KES = 1500;

export type ResumeTemplateId =
  | 'navy-executive'
  | 'emerald-sidebar'
  | 'slate-minimalist'
  | 'burgundy-split'
  | 'royal-teal-modern';

const RESUME_TEMPLATES: Array<{ id: ResumeTemplateId; name: string }> = [
  { id: 'navy-executive', name: 'Deep Navy Executive (2-Column Banner)' },
  { id: 'emerald-sidebar', name: 'Emerald Full-Height Sidebar' },
  { id: 'slate-minimalist', name: 'Swiss Corporate Single-Column' },
  { id: 'burgundy-split', name: 'Modern Burgundy Inverted Split' },
  { id: 'royal-teal-modern', name: 'Royal Teal Modern Cards' },
];

let lastTemplateCursor = -1;

function pickNextDistinctTemplate(avoidId?: string): { id: ResumeTemplateId; name: string } {
  if (lastTemplateCursor < 0) {
    lastTemplateCursor = crypto.randomInt(0, RESUME_TEMPLATES.length);
  } else {
    lastTemplateCursor = (lastTemplateCursor + 1) % RESUME_TEMPLATES.length;
  }
  let chosen = RESUME_TEMPLATES[lastTemplateCursor];
  if (avoidId && chosen.id === avoidId) {
    lastTemplateCursor = (lastTemplateCursor + 1) % RESUME_TEMPLATES.length;
    chosen = RESUME_TEMPLATES[lastTemplateCursor];
  }
  return chosen;
}

export interface CandidateProfile {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline?: string;
  currentOrg?: string;
  bio?: string;
  experienceSummary?: string;
  skills?: string;
  education?: string;
  baseResumeText?: string;
}

export interface ExecutiveResumeProfile {
  headline: string;
  currentRoleTitle: string;
  currentOrg: string;
  currentPeriod: string;
  aboutParagraphs: string[];
  profileOverview: string;
  topSkills: string[];
  education: Array<{ institution: string; degree: string; detail: string; badge: string }>;
  companies: Array<{ name: string; subtitle: string; badge: string }>;
  experience: Array<{
    period: string;
    duration: string;
    title: string;
    company: string;
    employmentType: string;
    location: string;
    bullets: string[];
    skillsTag: string;
  }>;
  toolsFooter: Array<{ category: string; items: string }>;
}

interface AdminSideHustlesStore {
  profile: CandidateProfile;
  statuses: Record<string, 'NOT_STARTED' | 'TAILORED' | 'APPLIED' | 'ASSESSMENT' | 'ACCEPTED'>;
  updatedAt: string;
}

const DEFAULT_STORE: AdminSideHustlesStore = {
  profile: {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    headline: 'Curriculum Specialist & Web Developer',
    experienceSummary: '',
    skills: '',
    education: '',
    baseResumeText: '',
  },
  statuses: {},
  updatedAt: new Date(0).toISOString(),
};

function isAdminAuthorized(req: Request): boolean {
  const pwd = (req.headers.get('x-admin-password') || '').trim();
  return Boolean(pwd && verifyAdminPasswordString(pwd));
}

function isSafePublicUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host === '::1' ||
      host === '[::1]' ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function htmlToReadableText(html: string): string {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';

  // Extract meta descriptions (og:title, og:description, description)
  const metaParts: string[] = [];
  const metaMatches = html.matchAll(
    /<meta[^>]+(?:name|property)=["'](?:description|og:title|og:description|twitter:description)["'][^>]+content=["']([^"']+)["']/gi
  );
  for (const m of metaMatches) {
    if (m[1]) metaParts.push(m[1].trim());
  }

  // Extract JSON-LD JobPosting structured data BEFORE stripping <script> tags
  const ldParts: string[] = [];
  const ldMatches = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1]);
      const items = Array.isArray(parsed) ? parsed : parsed?.['@graph'] ? parsed['@graph'] : [parsed];
      for (const item of items) {
        if (item && String(item['@type'] || '').toLowerCase().includes('jobposting')) {
          if (item.title) ldParts.push(`Role: ${item.title}`);
          if (item.hiringOrganization?.name) ldParts.push(`Company: ${item.hiringOrganization.name}`);
          if (item.jobLocation?.address?.addressLocality || item.jobLocation?.address?.addressCountry) {
            ldParts.push(
              `Location: ${[item.jobLocation.address.addressLocality, item.jobLocation.address.addressCountry]
                .filter(Boolean)
                .join(', ')}`
            );
          }
          if (item.skills) ldParts.push(`Skills: ${Array.isArray(item.skills) ? item.skills.join(', ') : item.skills}`);
          if (item.qualifications) ldParts.push(`Qualifications: ${item.qualifications}`);
          if (item.responsibilities) ldParts.push(`Responsibilities: ${item.responsibilities}`);
          if (item.description) {
            ldParts.push(
              `Job Description: ${String(item.description).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`
            );
          }
        }
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }

  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<(br|p|div|li|h[1-6]|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return [
    title ? `Page Title: ${title}` : '',
    ldParts.length > 0 ? `Structured JobPosting:\n${ldParts.join('\n')}` : '',
    metaParts.length > 0 ? `Meta Summary: ${metaParts.join(' | ')}` : '',
    stripped,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 9500);
}

async function fetchJobRequirements(jobUrl: string): Promise<{ ok: boolean; text: string; note?: string }> {
  const safe = isSafePublicUrl(jobUrl);
  if (!safe) {
    return { ok: false, text: '', note: 'Invalid or non-public job URL.' };
  }
  try {
    const res = await fetch(safe.toString(), {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(9000),
      cache: 'no-store',
    });
    if (!res.ok) {
      return { ok: false, text: '', note: `Job link returned HTTP ${res.status}.` };
    }
    const raw = await res.text();
    const cleaned = htmlToReadableText(raw);
    if (cleaned.length < 80) {
      return { ok: false, text: cleaned, note: 'Job page had minimal readable text (may be JS-rendered).' };
    }
    return { ok: true, text: cleaned };
  } catch (err: unknown) {
    return {
      ok: false,
      text: '',
      note: err instanceof Error ? err.message : 'Could not fetch job URL.',
    };
  }
}

async function checkPaidCvOrder(checkoutRequestId: string): Promise<{
  paid: boolean;
  status: string;
  receipt?: string;
}> {
  const id = checkoutRequestId.trim();
  if (!id) return { paid: false, status: 'MISSING_ID' };

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('checkout_request_id, status, amount, phone_number, mpesa_receipt_number')
    .eq('checkout_request_id', id)
    .maybeSingle();

  if (
    order &&
    (order.status === 'COMPLETED' || order.status === 'PAID') &&
    Number(order.amount || 0) >= CV_PRICE_KES
  ) {
    return {
      paid: true,
      status: 'COMPLETED',
      receipt: order.mpesa_receipt_number || id,
    };
  }

  if (id.startsWith('PAYHERO_')) {
    try {
      const stored = await getStoredPaymentConfig();
      const rawToken = (stored.payheroAuthToken || process.env.PAYHERO_AUTH_TOKEN || '').trim();
      if (rawToken) {
        const reference = id.replace(/^PAYHERO_/, '');
        const phRes = await fetch(
          `https://backend.payhero.co.ke/api/v2/transaction-status?reference=${encodeURIComponent(reference)}`,
          {
            headers: { Authorization: formatPayHeroAuthHeader(rawToken) },
            cache: 'no-store',
          }
        );
        if (phRes.ok) {
          const phJson = await phRes.json();
          const st = String(phJson?.status || '').toUpperCase();
          if (st === 'SUCCESS' || st === 'COMPLETED') {
            const amt = Math.max(CV_PRICE_KES, Number(phJson?.amount) || CV_PRICE_KES);
            const receipt = String(
              phJson?.provider_reference || phJson?.third_party_reference || reference
            ).slice(0, 40);
            const phPhone = String(phJson?.phone_number || order?.phone_number || '254700000000');
            await supabaseAdmin.from('orders').upsert(
              {
                checkout_request_id: id,
                phone_number: phPhone,
                resource_id: null,
                amount: amt,
                mpesa_receipt_number: receipt,
                status: 'COMPLETED',
              },
              { onConflict: 'checkout_request_id' }
            );
            return { paid: true, status: 'COMPLETED', receipt };
          }
          if (st === 'FAILED' || st === 'CANCELLED' || st === 'CANCELED') {
            return { paid: false, status: st };
          }
        }
      }
    } catch {
      // ignore transient PayHero poll errors
    }
  }

  return { paid: false, status: order?.status || 'PENDING' };
}

function pickOne<T>(items: T[]): T {
  return items[crypto.randomInt(0, items.length)];
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseLocationParts(location: string) {
  const parts = String(location || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const city = parts[0] || 'Metro';
  const region = parts.length >= 2 ? parts[1] : city;
  const country = parts.length >= 3 ? parts[parts.length - 1] : parts[parts.length - 1] || '';
  return { city, region, country, full: parts.join(', ') || 'Remote' };
}

function detectCountryEducation(location: string) {
  const loc = (location || '').toLowerCase();
  const { city, region } = parseLocationParts(location);
  const cityPrefix = city.replace(/[^A-Za-z ]/g, '').trim() || 'Central';
  const regionPrefix = region.replace(/[^A-Za-z ]/g, '').trim() || cityPrefix;
  const makeBadge = (s: string) =>
    s
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase() || 'UNI';

  if (/(usa|united states|georgia|california|texas|new york|florida|utah|tennessee|illinois|ohio|virginia)/i.test(loc)) {
    const u = pickOne([
      { uni: 'California State University', uniBadge: 'CSU' },
      { uni: 'University of Georgia', uniBadge: 'UGA' },
      { uni: 'Georgia State University', uniBadge: 'GSU' },
      { uni: 'Arizona State University', uniBadge: 'ASU' },
      { uni: 'University of Texas at Austin', uniBadge: 'UTA' },
      { uni: `${regionPrefix} State University`, uniBadge: makeBadge(`${regionPrefix} State University`) },
    ]);
    const h = pickOne([
      { highSchool: `${cityPrefix} High School`, hsBadge: makeBadge(`${cityPrefix} High School`) },
      { highSchool: 'Westlake Preparatory School', hsBadge: 'WPS' },
      { highSchool: 'Oakridge Academy', hsBadge: 'ORA' },
    ]);
    return { ...u, ...h, hsDegree: 'High School Diploma' };
  }
  if (/(uk|united kingdom|england|london|manchester|birmingham|leeds|scotland)/i.test(loc)) {
    const u = pickOne([
      { uni: 'University of Manchester', uniBadge: 'UOM' },
      { uni: 'University of Leeds', uniBadge: 'UOL' },
      { uni: 'University of Birmingham', uniBadge: 'UOB' },
      { uni: 'King’s College London', uniBadge: 'KCL' },
    ]);
    const h = pickOne([
      { highSchool: `${cityPrefix} Grammar School`, hsBadge: makeBadge(`${cityPrefix} Grammar School`) },
      { highSchool: 'St Paul’s Academy', hsBadge: 'SPA' },
    ]);
    return { ...u, ...h, hsDegree: 'A-Levels & GCSE Qualifications' };
  }
  if (/(canada|toronto|vancouver|montreal|calgary|ottawa|ontario|alberta)/i.test(loc)) {
    const u = pickOne([
      { uni: 'University of Toronto', uniBadge: 'UOT' },
      { uni: 'York University', uniBadge: 'YKU' },
      { uni: 'University of British Columbia', uniBadge: 'UBC' },
      { uni: 'University of Waterloo', uniBadge: 'UOW' },
    ]);
    const h = pickOne([
      { highSchool: `${cityPrefix} Secondary School`, hsBadge: makeBadge(`${cityPrefix} Secondary School`) },
      { highSchool: 'Northern Collegiate Institute', hsBadge: 'NCI' },
    ]);
    return { ...u, ...h, hsDegree: 'Secondary School Diploma' };
  }
  if (/(australia|sydney|melbourne|brisbane|perth)/i.test(loc)) {
    const u = pickOne([
      { uni: 'University of Sydney', uniBadge: 'USY' },
      { uni: 'University of Melbourne', uniBadge: 'UM' },
      { uni: 'Monash University', uniBadge: 'MON' },
    ]);
    const h = { highSchool: `${cityPrefix} Grammar College`, hsBadge: makeBadge(`${cityPrefix} Grammar`) };
    return { ...u, ...h, hsDegree: 'Higher School Certificate' };
  }
  if (/(nigeria|lagos|abuja)/i.test(loc)) {
    const u = pickOne([
      { uni: 'University of Lagos', uniBadge: 'UNL' },
      { uni: 'Covenant University', uniBadge: 'CU' },
      { uni: 'University of Ibadan', uniBadge: 'UI' },
    ]);
    const h = { highSchool: `${cityPrefix} Model College`, hsBadge: makeBadge(`${cityPrefix} Model`) };
    return { ...u, ...h, hsDegree: 'Senior Secondary School Certificate' };
  }
  if (/(south africa|johannesburg|cape town|pretoria|durban)/i.test(loc)) {
    const u = pickOne([
      { uni: 'University of Cape Town', uniBadge: 'UCT' },
      { uni: 'University of the Witwatersrand', uniBadge: 'WIT' },
      { uni: 'University of Pretoria', uniBadge: 'UP' },
    ]);
    const h = { highSchool: `${cityPrefix} Boys & Girls High`, hsBadge: makeBadge(`${cityPrefix} High`) };
    return { ...u, ...h, hsDegree: 'National Senior Certificate' };
  }
  if (/(dubai|uae|abu dhabi|emirates)/i.test(loc)) {
    const u = pickOne([
      { uni: 'American University in Dubai', uniBadge: 'AUD' },
      { uni: 'United Arab Emirates University', uniBadge: 'UAE' },
    ]);
    const h = { highSchool: `${cityPrefix} International Academy`, hsBadge: makeBadge(`${cityPrefix} Intl`) };
    return { ...u, ...h, hsDegree: 'International Secondary Diploma' };
  }
  if (/(india|mumbai|delhi|bangalore|bengaluru|hyderabad)/i.test(loc)) {
    const u = pickOne([
      { uni: 'University of Mumbai', uniBadge: 'UOM' },
      { uni: 'University of Delhi', uniBadge: 'UOD' },
      { uni: 'Bangalore University', uniBadge: 'BU' },
    ]);
    const h = { highSchool: `${cityPrefix} Public School`, hsBadge: makeBadge(`${cityPrefix} Public`) };
    return { ...u, ...h, hsDegree: 'Higher Secondary Certificate' };
  }

  // Dynamic location-matched university & high school for any city/region worldwide
  const uniName = pickOne([
    `University of ${cityPrefix}`,
    `${regionPrefix} State University`,
    `${cityPrefix} Institute of Technology`,
    `${regionPrefix} Metropolitan University`,
  ]);
  const hsName = pickOne([
    `${cityPrefix} High School`,
    `${cityPrefix} Preparatory Academy`,
    `${regionPrefix} Collegiate School`,
  ]);
  return {
    uni: uniName,
    uniBadge: makeBadge(uniName),
    highSchool: hsName,
    hsBadge: makeBadge(hsName),
    hsDegree: 'High School / Secondary Diploma',
  };
}

function buildLocationCompanies(
  location: string,
  sectorSubs: [string, string, string, string],
  companyHint: string
) {
  const { city, region } = parseLocationParts(location);
  const c = city.replace(/[^A-Za-z ]/g, '').trim() || 'Metro';
  const r = region.replace(/[^A-Za-z ]/g, '').trim() || c;
  const badge = (name: string) =>
    name
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 3)
      .toUpperCase() || 'ORG';

  const pool = shuffleArray([
    `${c} Growth Partners`,
    `${r} Digital Ventures`,
    `${c} Meridian Solutions`,
    `${r} Summit Group`,
    `${c} Horizon Systems`,
    `${r} Apex Advisory`,
    `${c} Vanguard Associates`,
    `${r} PrimeLink Corp`,
  ]);

  const names = [companyHint || pool[0], pool[1], pool[2], pool[3]];
  return names.map((name, i) => ({
    name,
    sub: sectorSubs[i],
    badge: badge(name),
  }));
}

function extractDomainProfile(requirementsText: string, roleHint: string, companyHint: string, location: string) {
  const txt = `${roleHint} ${requirementsText}`.toLowerCase();
  const titleFromPage =
    requirementsText.match(/Page Title:\s*([^\n|–-]{4,65})/i)?.[1]?.trim() ||
    requirementsText.match(/(?:seeking\s+a[n]?\s+|hiring\s+a[n]?\s+|role:\s*|position:\s*)([A-Za-z0-9 /&+-]{4,55}?)(?:\s+in\s+|\s+with\s+|\s+at\s+|[.,\n])/i)?.[1]?.trim() ||
    '';

  if (/(business development|sales|account executive|client acquisition|crm|revenue|b2b|partnership)/i.test(txt)) {
    return {
      role: roleHint || titleFromPage || 'Business Development Executive',
      skills: [
        'B2B Sales & Client Acquisition',
        'Strategic Partnerships & Alliances',
        'Sales Pipeline Management',
        'CRM Administration (HubSpot / Salesforce)',
        'Lead Generation & Outbound Prospecting',
        'Contract Negotiation & Deal Closing',
        'Market Research & Territory Expansion',
        'Key Account Management & Retention',
        'Revenue Forecasting & KPI Reporting',
        'Executive Presentations & Pitching',
        'Cross-Functional Stakeholder Alignment',
        'Customer Success & Onboarding',
      ],
      orgs: buildLocationCompanies(
        location,
        [
          'B2B Growth & Commercial Advisory',
          'Enterprise SaaS & Market Expansion',
          'Regional Corporate Sales',
          'Client Acquisition & Account Operations',
        ],
        companyHint
      ),
      titles: [
        'Senior Business Development Executive',
        'Business Development Manager',
        'Account Executive — B2B Partnerships',
        'Sales & Client Relations Specialist',
      ],
      tools: [
        { category: 'CRM & Pipeline', items: 'Salesforce, HubSpot CRM, Pipedrive, Zoho CRM' },
        { category: 'Prospecting & Outreach', items: 'LinkedIn Sales Navigator, Apollo.io, Cold Email Sequences' },
        { category: 'Analytics & Reporting', items: 'Excel, Power BI, Google Sheets, Revenue Forecasting' },
        { category: 'Commercial Skills', items: 'Enterprise Negotiation, Proposal Writing, Account Strategy' },
      ],
      degree: 'Bachelor of Commerce (Marketing & Strategic Management)',
    };
  }

  if (/(software|developer|engineer|react|python|typescript|next\.js|node|full.?stack|backend|frontend|cloud|aws)/i.test(txt)) {
    return {
      role: roleHint || titleFromPage || 'Full-Stack Software Engineer',
      skills: [
        'JavaScript / TypeScript',
        'React / Next.js Frontend Architecture',
        'Node.js & REST / GraphQL APIs',
        'Python & Automation Scripting',
        'PostgreSQL / SQL & Database Design',
        'Cloud Deployment (Vercel / AWS)',
        'System Security & Authentication',
        'CI/CD & Git Workflows',
        'Performance Optimization',
        'AI / LLM Integration',
        'Technical Documentation & Code Review',
        'Agile Delivery & Problem Solving',
      ],
      orgs: buildLocationCompanies(
        location,
        [
          'Cloud Software & AI Engineering',
          'Full-Stack Product Engineering',
          'Web Applications & API Infrastructure',
          'Frontend & Database Systems',
        ],
        companyHint
      ),
      titles: [
        'Lead Full-Stack Software Engineer',
        'Senior Web Applications Developer',
        'Backend & API Engineer',
        'Junior Software Developer',
      ],
      tools: [
        { category: 'Languages', items: 'TypeScript, JavaScript, Python, SQL, HTML5, CSS3' },
        { category: 'Frameworks', items: 'Next.js, React, Node.js, Express, Tailwind CSS' },
        { category: 'Cloud & Data', items: 'PostgreSQL, Supabase, AWS, Vercel, Docker, Git' },
        { category: 'Specialized', items: 'AI Agents, REST/GraphQL APIs, Payment Integrations, Security' },
      ],
      degree: 'Bachelor of Science in Computer Science & Information Technology',
    };
  }

  if (/(teacher|tutor|curriculum|education|school|math|science|english|ai train|rlhf|annotat)/i.test(txt)) {
    return {
      role: roleHint || titleFromPage || 'Senior Educator & AI Subject Specialist',
      skills: [
        'Curriculum Design & Instructional Planning',
        'Lesson Planning & Learning Outcomes',
        'Assessment Rubric Creation & Grading',
        'AI Prompt Evaluation & RLHF Fact-Checking',
        'STEM / Humanities Instruction',
        'Online & In-Person Tuition Delivery',
        'Student Performance Tracking & Coaching',
        'Academic Content Writing & Editing',
        'Digital Classroom Tools & E-Learning',
        'Parent & Stakeholder Communication',
        'Quality Assurance & Editorial Accuracy',
        'Research & Analytical Problem Solving',
      ],
      orgs: buildLocationCompanies(
        location,
        [
          'Digital Learning & Curriculum Design',
          'Secondary & Academy Instruction',
          'AI Model Rubric & Subject Evaluation',
          'Individualized Learner Coaching',
        ],
        companyHint
      ),
      titles: [
        'Senior Subject Matter Specialist & AI Evaluator',
        'Lead Curriculum Educator',
        'Academic Content & Assessment Developer',
        'Classroom & Online Instructor',
      ],
      tools: [
        { category: 'Instruction & Design', items: 'Curriculum Frameworks, Lesson Plans, Assessment Rubrics' },
        { category: 'AI & Evaluation', items: 'RLHF Rubric Grading, Fact Verification, Prompt Engineering' },
        { category: 'Digital Classroom', items: 'Google Classroom, Zoom, Microsoft Office, Interactive LMS' },
        { category: 'Core Competencies', items: 'Curriculum Alignment, Exam Design, Mentorship, Reporting' },
      ],
      degree: 'Bachelor of Education (Curriculum & Instruction)',
    };
  }

  const detectedRole = roleHint || titleFromPage || 'Operations & Strategy Specialist';
  return {
    role: detectedRole,
    skills: [
      `${detectedRole} Execution`,
      'Strategic Planning & Project Delivery',
      'Data Analysis & KPI Reporting',
      'Client & Stakeholder Management',
      'Process Optimization & QA',
      'Digital Operations & Documentation',
      'Cross-Functional Team Leadership',
      'Research & Problem Solving',
      'Budgeting & Resource Coordination',
      'Executive Communication & Presentations',
    ],
    orgs: buildLocationCompanies(
      location,
      [
        'Operations & Strategic Advisory',
        'Digital Strategy & Delivery',
        'Client Operations & Coordination',
        'Analytics & Project Support',
      ],
      companyHint
    ),
    titles: [
      `Senior ${detectedRole}`,
      `${detectedRole} Lead`,
      `${detectedRole} Associate`,
      'Operations & Research Coordinator',
    ],
    tools: [
      { category: 'Core Operations', items: 'Project Management, SOP Design, Quality Assurance, Reporting' },
      { category: 'Analytics & Docs', items: 'Microsoft Excel, Google Workspace, PowerPoint, Dashboards' },
      { category: 'Collaboration', items: 'Slack, Notion, Trello, Jira, Virtual Team Leadership' },
      { category: 'Specialized', items: `${detectedRole}, Client Success, Risk Management, Training` },
    ],
    degree: 'Bachelor of Business Administration & Management',
  };
}

function buildFallbackDocuments(
  profile: CandidateProfile,
  jobContext: { companyName: string; roleTitle: string; requirementsText: string; jobUrl: string }
) {
  const cleanLocation = profile.location?.trim() || 'Remote';
  const domain = extractDomainProfile(jobContext.requirementsText, jobContext.roleTitle, jobContext.companyName, cleanLocation);
  const eduCountry = detectCountryEducation(cleanLocation);
  const customSkills = (profile.skills || '')
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const skillsList = Array.from(new Set([...customSkills, ...shuffleArray(domain.skills)])).slice(0, 12);
  const role = profile.headline?.trim() || domain.role;
  const shuffledOrgs = shuffleArray(domain.orgs);
  const company = jobContext.companyName || shuffledOrgs[0].name;
  const currentOrgName = profile.currentOrg?.trim() || shuffledOrgs[0].name;
  const pct1 = pickOne(['24%', '29%', '34%', '38%', '41%']);
  const pct2 = pickOne(['97.5%', '98.4%', '99.1%', '99.4%']);
  const teamSize = pickOne(['6', '8', '10', '12']);
  const startVariant = pickOne([
    { p0: 'Feb 2024 – Present', d0: '2 yrs', p1: 'Apr 2021 – Jan 2024', d1: '2 yrs 10 mos', p2: 'Mar 2019 – Mar 2021', d2: '2 yrs 1 mo', p3: 'Jun 2017 – Feb 2019', d3: '1 yr 9 mos' },
    { p0: 'Jul 2023 – Present', d0: '2 yrs 6 mos', p1: 'Jan 2021 – Jun 2023', d1: '2 yrs 6 mos', p2: 'Aug 2018 – Dec 2020', d2: '2 yrs 5 mos', p3: 'Jan 2017 – Jul 2018', d3: '1 yr 7 mos' },
    { p0: 'Jan 2024 – Present', d0: '2 yrs', p1: 'May 2021 – Dec 2023', d1: '2 yrs 8 mos', p2: 'Jan 2019 – Apr 2021', d2: '2 yrs 4 mos', p3: 'May 2017 – Dec 2018', d3: '1 yr 8 mos' },
  ]);

  const experience = [
    {
      period: startVariant.p0,
      duration: startVariant.d0,
      title: profile.headline?.trim() || domain.titles[0],
      company: currentOrgName,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Spearheaded ${role} strategy and execution, lifting key quarterly performance outcomes by ${pct1}.`,
        `Architected repeatable playbooks for ${skillsList[0]} and ${skillsList[1]}, directly supporting ${company} priorities.`,
        `Coached a ${teamSize}-member team and streamlined executive reporting to cut delivery bottlenecks.`,
      ],
      skillsTag: `${skillsList[0]}, ${skillsList[1]} and +5 skills`,
    },
    {
      period: startVariant.p1,
      duration: startVariant.d1,
      title: domain.titles[1],
      company: shuffledOrgs[1].name,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Owned high-visibility ${skillsList[2]} and ${skillsList[3]} initiatives across regional operations.`,
        `Built live KPI dashboards and QA checkpoints that raised stakeholder satisfaction and repeat engagement.`,
      ],
      skillsTag: `${skillsList[2]}, ${skillsList[3]} and +4 skills`,
    },
    {
      period: startVariant.p2,
      duration: startVariant.d2,
      title: domain.titles[2],
      company: shuffledOrgs[2].name,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Delivered daily ${skillsList[4]} and ${skillsList[5]} milestones at ${pct2} accuracy under strict SLAs.`,
        `Partnered with leadership on client proposals, market audits, and process modernization.`,
      ],
      skillsTag: `${skillsList[4]}, ${skillsList[5]} and +3 skills`,
    },
    {
      period: startVariant.p3,
      duration: startVariant.d3,
      title: domain.titles[3],
      company: shuffledOrgs[3].name,
      employmentType: 'Contract',
      location: cleanLocation,
      bullets: [
        `Executed foundational ${skillsList[6]} workflows, documentation, and partner onboarding.`,
        `Commended for rapid ramp-up, clear analytical reporting, and dependable team collaboration.`,
      ],
      skillsTag: `${skillsList[6]}, ${skillsList[7]} and +3 skills`,
    },
  ];

  const education = [
    {
      institution: profile.education?.trim() || eduCountry.uni,
      degree: domain.degree,
      detail: `Relevant Focus: ${skillsList.slice(0, 3).join(', ')}`,
      badge: (profile.education?.trim() || eduCountry.uniBadge)
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 3)
        .toUpperCase(),
    },
    {
      institution: eduCountry.highSchool,
      degree: eduCountry.hsDegree,
      detail: 'Academic Honors & Leadership',
      badge: eduCountry.hsBadge,
    },
  ];

  const companies = [
    { name: currentOrgName, subtitle: domain.orgs[0].sub, badge: currentOrgName.slice(0, 3).toUpperCase() },
    { name: domain.orgs[1].name, subtitle: domain.orgs[1].sub, badge: domain.orgs[1].badge },
    { name: domain.orgs[2].name, subtitle: domain.orgs[2].sub, badge: domain.orgs[2].badge },
  ];

  const executiveProfile: ExecutiveResumeProfile = {
    headline: role,
    currentRoleTitle: experience[0].title,
    currentOrg: currentOrgName,
    currentPeriod: experience[0].period,
    aboutParagraphs: [
      profile.bio?.trim() ||
      profile.experienceSummary?.trim() ||
      `Results-driven ${role} with progressive experience in ${skillsList.slice(0, 3).join(', ')}.`,
      `Focused on translating complex ${company} objectives into measurable impact, high operational standards, and sustained growth.`,
    ],
    profileOverview:
      profile.experienceSummary?.trim() ||
      `Seasoned ${role} combining ${skillsList[0]}, ${skillsList[1]}, and hands-on team leadership to drive scalable outcomes.`,
    topSkills: skillsList,
    education,
    companies,
    experience,
    toolsFooter: domain.tools,
  };

  const cvMarkdown = [
    `# ${profile.fullName.toUpperCase()}`,
    `${cleanLocation} • ${profile.phone} • ${profile.email}`,
    '',
    `## TARGET ROLE: ${role}${company ? ` — ${company}` : ''}`,
    '',
    '## ABOUT & PROFESSIONAL SUMMARY',
    ...executiveProfile.aboutParagraphs,
    '',
    '## TOP SKILLS & EXPERTISE',
    ...skillsList.map((s) => `- ${s}`),
    '',
    '## PROFESSIONAL EXPERIENCE',
    ...experience.flatMap((ex) => [
      `### ${ex.title} — ${ex.company} (${ex.period})`,
      `${ex.employmentType} • ${ex.location}`,
      ...ex.bullets.map((b) => `- ${b}`),
      '',
    ]),
    '## EDUCATION',
    ...education.map((ed) => `- **${ed.institution}** — ${ed.degree} (${ed.detail})`),
    '',
    '_Note: Review and replace any placeholder employer or institution names with your own verified credentials before submitting._',
  ].join('\n');

  const resumeMarkdown = [
    `# ${profile.fullName}`,
    `**${role}** | ${cleanLocation} | ${profile.phone} | ${profile.email}`,
    '',
    '### Profile Overview',
    executiveProfile.profileOverview,
    '',
    '### Top Skills',
    skillsList.slice(0, 10).join(' • '),
    '',
    '### Professional Experience',
    ...experience.map((ex) => `- **${ex.title}**, ${ex.company} (${ex.period}): ${ex.bullets[0]}`),
    '',
    '### Education',
    `${education[0].institution} — ${education[0].degree}`,
  ].join('\n');

  return {
    jobTitle: role,
    companyName: company,
    keyRequirementsMatched: skillsList.slice(0, 6),
    cvMarkdown,
    resumeMarkdown,
    coverPitch: `Dear ${company} Hiring Team,\n\nI am excited to apply for the ${role} position${jobContext.jobUrl ? ` (${jobContext.jobUrl})` : ''}. With my background in ${skillsList.slice(0, 3).join(', ')}, I am confident I can contribute immediately.\n\nBest regards,\n${profile.fullName}\n${profile.phone} | ${profile.email}`,
    executiveProfile,
  };
}

function buildGeneralistResumeBundle(profile: CandidateProfile): {
  generalProfile: ExecutiveResumeProfile;
  generalResumeMarkdown: string;
} {
  const cleanLocation = profile.location?.trim() || 'Remote';
  const eduCountry = detectCountryEducation(cleanLocation);
  const customSkills = (profile.skills || '')
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const universalSkillPool = [
    'Project Management & Execution',
    'Operations & Process Optimization',
    'Data Analysis & KPI Reporting',
    'Client Success & Stakeholder Relations',
    'Strategic Planning & Problem Solving',
    'Cross-Functional Team Leadership',
    'CRM, Workflow Automation & SOPs',
    'Market Research & Competitive Analysis',
    'Digital Collaboration & Remote Delivery',
    'Executive Communication & Presentations',
    'Quality Assurance & Compliance',
    'Budget Coordination & Vendor Management',
    'Customer Experience & Retention',
    'AI Productivity & Digital Tools',
  ];

  const skillsList = Array.from(new Set([...customSkills, ...shuffleArray(universalSkillPool)])).slice(0, 12);

  const headline = pickOne([
    'Strategic Operations, Project & Digital Growth Generalist',
    'Cross-Functional Operations, Client Success & Business Specialist',
    'Multi-Disciplinary Project, Operations & Strategy Lead',
    'Versatile Business Operations, Research & Stakeholder Manager',
  ]);

  const orgs = shuffleArray(
    buildLocationCompanies(
      cleanLocation,
      [
        'Cross-Industry Operations & Strategy',
        'Digital Services & Client Growth',
        'Research, Analytics & Program Delivery',
        'Business Support & Stakeholder Operations',
      ],
      ''
    )
  );

  const currentOrgName = profile.currentOrg?.trim() || orgs[0].name;
  const pct1 = pickOne(['26%', '31%', '35%', '39%']);
  const pct2 = pickOne(['98.2%', '98.8%', '99.2%', '99.5%']);
  const teamSize = pickOne(['5', '7', '9', '11']);
  const dates = pickOne([
    { p0: 'Mar 2024 – Present', d0: '2 yrs', p1: 'May 2021 – Feb 2024', d1: '2 yrs 10 mos', p2: 'Feb 2019 – Apr 2021', d2: '2 yrs 3 mos', p3: 'Jul 2017 – Jan 2019', d3: '1 yr 7 mos' },
    { p0: 'Jan 2024 – Present', d0: '2 yrs', p1: 'Jun 2021 – Dec 2023', d1: '2 yrs 7 mos', p2: 'Sep 2018 – May 2021', d2: '2 yrs 9 mos', p3: 'Mar 2017 – Aug 2018', d3: '1 yr 6 mos' },
    { p0: 'Aug 2023 – Present', d0: '2 yrs 5 mos', p1: 'Feb 2021 – Jul 2023', d1: '2 yrs 6 mos', p2: 'Apr 2019 – Jan 2021', d2: '1 yr 10 mos', p3: 'Jun 2017 – Mar 2019', d3: '1 yr 10 mos' },
  ]);

  const roleTitles = pickOne([
    [
      'Operations & Project Delivery Lead',
      'Business Operations & Client Success Specialist',
      'Digital Research, Data & Program Coordinator',
      'Administrative & Customer Operations Associate',
    ],
    [
      'Cross-Functional Operations & Strategy Manager',
      'Project Delivery & Stakeholder Specialist',
      'Business Analyst & Digital Operations Coordinator',
      'Client Support & Documentation Associate',
    ],
  ]);

  const experience = [
    {
      period: dates.p0,
      duration: dates.d0,
      title: roleTitles[0],
      company: currentOrgName,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Led end-to-end cross-functional projects across operations, client delivery, and digital workflows, improving turnaround efficiency by ${pct1}.`,
        `Standardized SOPs, automated recurring reporting, and aligned a ${teamSize}-person hybrid team around clear weekly KPIs.`,
        `Served as the go-to problem solver for leadership, translating ambiguous business goals into actionable roadmaps.`,
      ],
      skillsTag: `${skillsList[0]}, ${skillsList[1]} and +5 skills`,
    },
    {
      period: dates.p1,
      duration: dates.d1,
      title: roleTitles[1],
      company: orgs[1].name,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Managed key client onboarding, account health, and stakeholder communications across multiple service lines.`,
        `Built executive spreadsheets and CRM dashboards that uncovered bottlenecks and lifted customer retention.`,
      ],
      skillsTag: `${skillsList[2]}, ${skillsList[3]} and +4 skills`,
    },
    {
      period: dates.p2,
      duration: dates.d2,
      title: roleTitles[2],
      company: orgs[2].name,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Conducted market research, competitive benchmarking, and operational audits at ${pct2} data accuracy.`,
        `Coordinated external vendors, remote contributors, and project timelines to ensure on-budget delivery.`,
      ],
      skillsTag: `${skillsList[4]}, ${skillsList[5]} and +4 skills`,
    },
    {
      period: dates.p3,
      duration: dates.d3,
      title: roleTitles[3],
      company: orgs[3].name,
      employmentType: 'Full-time',
      location: cleanLocation,
      bullets: [
        `Supported daily administrative operations, executive scheduling, quality assurance, and frontline client inquiries.`,
        `Recognized for rapid adaptability across tools, clear written documentation, and dependable execution.`,
      ],
      skillsTag: `${skillsList[6]}, ${skillsList[7]} and +3 skills`,
    },
  ];

  const education = [
    {
      institution: profile.education?.trim() || eduCountry.uni,
      degree: 'Bachelor of Business, Management & Applied Studies',
      detail: 'Relevant Focus: Strategy, Analytics, Communication & Operations',
      badge: (profile.education?.trim() || eduCountry.uniBadge)
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 3)
        .toUpperCase(),
    },
    {
      institution: eduCountry.highSchool,
      degree: eduCountry.hsDegree,
      detail: 'Academic Merit & Student Leadership',
      badge: eduCountry.hsBadge,
    },
  ];

  const companies = [
    { name: currentOrgName, subtitle: orgs[0].sub, badge: currentOrgName.slice(0, 3).toUpperCase() },
    { name: orgs[1].name, subtitle: orgs[1].sub, badge: orgs[1].badge },
    { name: orgs[2].name, subtitle: orgs[2].sub, badge: orgs[2].badge },
  ];

  const generalProfile: ExecutiveResumeProfile = {
    headline,
    currentRoleTitle: experience[0].title,
    currentOrg: currentOrgName,
    currentPeriod: experience[0].period,
    aboutParagraphs: [
      profile.bio?.trim() ||
        `Adaptable, high-ownership generalist with broad experience spanning operations, project delivery, data reporting, and client success.`,
      `Equally comfortable stepping into fast-moving startups, remote global teams, or established enterprises to organize workflows, solve complex problems, and deliver measurable results from day one.`,
    ],
    profileOverview: `Universal ATS-ready generalist profile combining ${skillsList[0]}, ${skillsList[1]}, and ${skillsList[2]} — engineered to apply across LinkedIn, Indeed, Upwork, corporate portals, and remote job boards worldwide.`,
    topSkills: skillsList,
    education,
    companies,
    experience,
    toolsFooter: [
      { category: 'Productivity & Docs', items: 'Microsoft 365, Google Workspace, Notion, Confluence' },
      { category: 'Projects & Agile', items: 'Asana, Trello, Jira, Monday.com, Slack, Teams' },
      { category: 'Data & CRM', items: 'Excel, Power BI, HubSpot, Salesforce, SQL Basics' },
      { category: 'AI & Automation', items: 'Zapier, AI Workflow Tools, SOP Design, QA Systems' },
    ],
  };

  const generalResumeMarkdown = [
    `# ${profile.fullName.toUpperCase()}`,
    `**${headline}** | ${cleanLocation} | ${profile.phone} | ${profile.email}`,
    '',
    '## UNIVERSAL GENERALIST SUMMARY (APPLY ANYWHERE)',
    ...generalProfile.aboutParagraphs,
    '',
    '## CORE TRANSFERABLE SKILLS',
    ...skillsList.map((s) => `- ${s}`),
    '',
    '## PROFESSIONAL EXPERIENCE',
    ...experience.flatMap((ex) => [
      `### ${ex.title} — ${ex.company} (${ex.period})`,
      `${ex.employmentType} • ${ex.location}`,
      ...ex.bullets.map((b) => `- ${b}`),
      '',
    ]),
    '## EDUCATION',
    ...education.map((ed) => `- **${ed.institution}** — ${ed.degree} (${ed.detail})`),
    '',
    '_Universal Generalist Resume: Ready for any job portal (LinkedIn, Indeed, Glassdoor, Upwork, Remote boards, or direct company applications). Replace any placeholder employer/institution names with your own verified details before submitting._',
  ].join('\n');

  return { generalProfile, generalResumeMarkdown };
}

async function generateWithGemini(
  profile: CandidateProfile,
  jobContext: { companyName: string; roleTitle: string; requirementsText: string; jobUrl: string }
) {
  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) {
    return { provider: 'template-fallback', ...buildFallbackDocuments(profile, jobContext) };
  }

  const variationSeed = crypto.randomInt(100000, 999999);
  const prompt = `You are an expert executive career coach and ATS resume writer (Variation Seed #${variationSeed}).
Generate BOTH a comprehensive ATS-optimized Full CV AND a crisp 1-Page Executive Resume tailored specifically to the job requirements below.
RULES:
- UNIQUENESS REQUIREMENT: Every single generation must be completely distinct in wording, phrasing, achievement metrics, organization names (where auto-drafted), and institution choices even if the exact same job link is submitted multiple times.
- Use the candidate's exact contact details (Full Name, Email, Phone, Location) provided below.
- Analyze the target job posting's role, seniority, industry, and country of interest (from the job posting or candidate's Location).
- STRICT LOCATION RULE: Deal ONLY with the exact location/address provided by the candidate (${profile.location || 'Remote'}). NEVER mention Kenya, Nairobi, or any other country/city that does not appear in the candidate's address.
- Where the candidate did NOT supply their own Headline, Skills, Experience, or Education (marked N/A or blank), draft complete, ATS-ready, role-matched sections aligned to the job requirements — using realistic companies, universities, and high schools located in the candidate's exact given city/region/country as editable placeholders, and add a short 1-line note at the very bottom reminding the applicant to replace any placeholder institution/employer names with their own verified details before submitting.
- Return ONLY valid JSON with keys:
  "jobTitle" (string),
  "companyName" (string),
  "keyRequirementsMatched" (array of 4-8 concise strings),
  "cvMarkdown" (string, full structured Markdown CV),
  "resumeMarkdown" (string, concise 1-page Markdown Resume),
  "coverPitch" (string, 3-5 sentence tailored application message),
  "executiveProfile" (object matching a sleek 2-column executive infographic resume with keys:
    "headline" (string),
    "currentRoleTitle" (string),
    "currentOrg" (string),
    "currentPeriod" (string, e.g. "Jan 2024 – Present"),
    "aboutParagraphs" (array of 2 concise paragraphs),
    "profileOverview" (string, 2-3 sentences for highlight box),
    "topSkills" (array of 10-12 concise skills aligned to the job description),
    "education" (array of 2 objects: university + high school in target country, { "institution": string, "degree": string, "detail": string, "badge": 2-4 uppercase letters }),
    "companies" (array of 3 organizations from the candidate's experience: { "name": string, "subtitle": string, "badge": 2-4 uppercase letters }),
    "experience" (array of 4-5 chronological objects — MUST be at least 4 roles: { "period": string, "duration": string, "title": string, "company": string, "employmentType": string, "location": string, "bullets": array of 2-3 impact bullets aligned to the job requirements, "skillsTag": string }),
    "toolsFooter" (array of 4 objects: { "category": string, "items": string })
  ).

CANDIDATE CONTACT & PROFILE INFORMATION:
- Full Name: ${profile.fullName}
- Email: ${profile.email}
- Phone: ${profile.phone}
- Location: ${profile.location}
- Headline / Current Role: ${profile.headline || 'N/A'}
- Current Organization: ${profile.currentOrg || 'N/A'}
- Personal Bio / About: ${profile.bio || 'N/A'}
- Skills: ${profile.skills || 'N/A'}
- Education: ${profile.education || 'N/A'}
- Experience Summary: ${profile.experienceSummary || 'N/A'}
- Base Resume / Notes:
${(profile.baseResumeText || '').slice(0, 4500)}

TARGET JOB DETAILS:
- Job URL: ${jobContext.jobUrl || 'N/A'}
- Company: ${jobContext.companyName || 'Detect from job posting'}
- Role Title: ${jobContext.roleTitle || 'Detect from job posting'}
- Job Requirements / Posting Content:
${jobContext.requirementsText.slice(0, 6500)}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.65,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!res.ok) {
      return { provider: 'template-fallback', ...buildFallbackDocuments(profile, jobContext) };
    }
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    if (!parsed?.cvMarkdown || !parsed?.resumeMarkdown) {
      return { provider: 'template-fallback', ...buildFallbackDocuments(profile, jobContext) };
    }
    const fallback = buildFallbackDocuments(profile, jobContext);
    return {
      provider: 'gemini-2.5-flash',
      jobTitle: String(parsed.jobTitle || jobContext.roleTitle || 'Target Role'),
      companyName: String(parsed.companyName || jobContext.companyName || 'Hiring Team'),
      keyRequirementsMatched: Array.isArray(parsed.keyRequirementsMatched)
        ? parsed.keyRequirementsMatched.map(String).slice(0, 8)
        : [],
      cvMarkdown: String(parsed.cvMarkdown),
      resumeMarkdown: String(parsed.resumeMarkdown),
      coverPitch: String(parsed.coverPitch || ''),
      executiveProfile:
        parsed.executiveProfile && typeof parsed.executiveProfile === 'object'
          ? { ...fallback.executiveProfile, ...parsed.executiveProfile }
          : fallback.executiveProfile,
    };
  } catch {
    return { provider: 'template-fallback', ...buildFallbackDocuments(profile, jobContext) };
  }
}

async function loadAdminStore(): Promise<AdminSideHustlesStore> {
  try {
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(ADMIN_SIDEHUSTLES_KEY);
    if (error || !data) return DEFAULT_STORE;
    const parsed = JSON.parse(await data.text());
    return {
      profile: { ...DEFAULT_STORE.profile, ...(parsed?.profile || {}) },
      statuses: parsed?.statuses && typeof parsed.statuses === 'object' ? parsed.statuses : {},
      updatedAt: parsed?.updatedAt || new Date().toISOString(),
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export async function GET(req: Request) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const store = await loadAdminStore();
  return NextResponse.json({ ok: true, store });
}

function sliceQuarterPreview(markdown: string): string {
  const lines = markdown.split('\n');
  const quarterLines = Math.max(6, Math.ceil(lines.length * 0.25));
  return lines.slice(0, quarterLines).join('\n');
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || 'generate');

    if (action === 'check_payment') {
      const result = await checkPaidCvOrder(String(body?.checkoutRequestId || ''));
      return NextResponse.json(result);
    }

    if (action === 'unlock') {
      const previewId = String(body?.previewId || '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (!previewId) {
        return NextResponse.json({ error: 'Missing previewId.' }, { status: 400 });
      }
      const admin = isAdminAuthorized(req);
      if (!admin && !isCvFreePromoActive()) {
        const checkoutId = String(body?.checkoutRequestId || '').trim();
        const payment = await checkPaidCvOrder(checkoutId);
        if (!payment.paid) {
          return NextResponse.json(
            { error: `M-Pesa payment of KSh ${CV_PRICE_KES.toLocaleString()} is required to unlock the full coloured PDF.` },
            { status: 402 }
          );
        }
      }
      const { data, error } = await supabaseAdmin.storage
        .from(BUCKET)
        .download(`_system/cv-orders/${previewId}.json`);
      if (error || !data) {
        return NextResponse.json({ error: 'Generated CV bundle not found or expired.' }, { status: 404 });
      }
      const fullBundle = JSON.parse(await data.text());
      return NextResponse.json({ ok: true, unlocked: true, ...fullBundle });
    }

    if (action === 'save_admin_profile') {
      if (!isAdminAuthorized(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const current = await loadAdminStore();
      const updated: AdminSideHustlesStore = {
        profile: { ...current.profile, ...(body?.profile || {}) },
        statuses:
          body?.statuses && typeof body.statuses === 'object'
            ? { ...current.statuses, ...body.statuses }
            : current.statuses,
        updatedAt: new Date().toISOString(),
      };
      await supabaseAdmin.storage
        .from(BUCKET)
        .upload(ADMIN_SIDEHUSTLES_KEY, Buffer.from(JSON.stringify(updated, null, 2)), {
          contentType: 'application/json',
          upsert: true,
        });
      return NextResponse.json({ ok: true, store: updated });
    }

    // action === 'preview' (free quarter-way preview) OR 'generate' (paid / admin / 24h free promo full)
    const isPreviewOnly = action === 'preview';
    const freePromo = isCvFreePromoActive();
    const admin = isAdminAuthorized(req);
    if (!isPreviewOnly && !admin && !freePromo) {
      const checkoutId = String(body?.checkoutRequestId || '').trim();
      const payment = await checkPaidCvOrder(checkoutId);
      if (!payment.paid) {
        return NextResponse.json(
          { error: `M-Pesa payment of KSh ${CV_PRICE_KES.toLocaleString()} is required before generating.` },
          { status: 402 }
        );
      }
    }

    const profile: CandidateProfile = {
      fullName: String(body?.profile?.fullName || '').trim(),
      email: String(body?.profile?.email || '').trim(),
      phone: String(body?.profile?.phone || '').trim(),
      location: String(body?.profile?.location || '').trim(),
      headline: String(body?.profile?.headline || '').trim(),
      currentOrg: String(body?.profile?.currentOrg || '').trim(),
      bio: String(body?.profile?.bio || '').trim(),
      experienceSummary: String(body?.profile?.experienceSummary || '').trim(),
      skills: String(body?.profile?.skills || '').trim(),
      education: String(body?.profile?.education || '').trim(),
      baseResumeText: String(body?.profile?.baseResumeText || '').trim(),
    };

    if (!profile.fullName || !profile.email || !profile.phone) {
      return NextResponse.json(
        { error: 'Please provide your Full Name, Email, and Phone Number before generating.' },
        { status: 400 }
      );
    }

    const jobUrl = String(body?.jobUrl || '').trim();
    const pastedJobDesc = String(body?.jobDescription || '').trim();
    const companyName = String(body?.companyName || '').trim();
    const roleTitle = String(body?.roleTitle || '').trim();
    const mode = String(body?.mode || 'tailored').trim().toLowerCase();

    let fetchedText = '';
    let fetchNote = '';
    if (jobUrl && mode !== 'generalist') {
      const fetched = await fetchJobRequirements(jobUrl);
      fetchedText = fetched.text;
      fetchNote = fetched.note || '';
    }

    const combinedRequirements = [fetchedText, pastedJobDesc].filter(Boolean).join('\n\n');
    if (mode !== 'generalist' && combinedRequirements.length < 40 && !companyName && !roleTitle) {
      return NextResponse.json(
        {
          error:
            fetchNote ||
            'Could not read enough requirements from that job link. Please paste a brief job description alongside the link.',
        },
        { status: 400 }
      );
    }

    const avoidTemplateId = String(body?.lastTemplateId || '').trim();
    const chosenTemplate = pickNextDistinctTemplate(avoidTemplateId);
    const generalTemplate = pickNextDistinctTemplate(chosenTemplate.id);
    const generalistBundle = buildGeneralistResumeBundle(profile);

    if (mode === 'generalist') {
      const generalPayload = {
        provider: 'generalist-engine',
        jobTitle: generalistBundle.generalProfile.headline,
        companyName: 'Any Employer / Universal Application',
        keyRequirementsMatched: generalistBundle.generalProfile.topSkills.slice(0, 6),
        cvMarkdown: generalistBundle.generalResumeMarkdown,
        resumeMarkdown: generalistBundle.generalResumeMarkdown,
        coverPitch: `Dear Hiring Team,\n\nI am excited to express my interest in joining your organization. As a versatile ${generalistBundle.generalProfile.headline} with proven strengths in ${generalistBundle.generalProfile.topSkills.slice(0, 3).join(', ')}, I adapt quickly across tools, teams, and priorities to deliver measurable results.\n\nBest regards,\n${profile.fullName}\n${profile.phone} | ${profile.email}`,
        executiveProfile: generalistBundle.generalProfile,
        generalProfile: generalistBundle.generalProfile,
        generalResumeMarkdown: generalistBundle.generalResumeMarkdown,
        generalTemplateId: generalTemplate.id,
        generalTemplateName: generalTemplate.name,
      };
      return NextResponse.json({
        ok: true,
        freePromo,
        unlocked: freePromo || admin,
        templateId: chosenTemplate.id,
        templateName: chosenTemplate.name,
        fetchNote: '',
        ...generalPayload,
      });
    }

    const generated = await generateWithGemini(profile, {
      companyName,
      roleTitle,
      requirementsText:
        combinedRequirements || `Company: ${companyName}. Role: ${roleTitle}. Payout/Focus: ${pastedJobDesc}`,
      jobUrl,
    });

    const enrichedGenerated = {
      ...generated,
      generalProfile: generalistBundle.generalProfile,
      generalResumeMarkdown: generalistBundle.generalResumeMarkdown,
      generalTemplateId: generalTemplate.id,
      generalTemplateName: generalTemplate.name,
    };

    if (isPreviewOnly) {
      if (freePromo) {
        return NextResponse.json({
          ok: true,
          freePromo: true,
          unlocked: true,
          templateId: chosenTemplate.id,
          templateName: chosenTemplate.name,
          fetchNote,
          ...enrichedGenerated,
        });
      }
      const previewId = crypto.randomBytes(10).toString('hex');
      const fullPayload = {
        templateId: chosenTemplate.id,
        templateName: chosenTemplate.name,
        fetchNote,
        ...enrichedGenerated,
      };
      await supabaseAdmin.storage
        .from(BUCKET)
        .upload(`_system/cv-orders/${previewId}.json`, Buffer.from(JSON.stringify(fullPayload, null, 2)), {
          contentType: 'application/json',
          upsert: true,
        });
      return NextResponse.json({
        ok: true,
        previewOnly: true,
        previewId,
        templateId: chosenTemplate.id,
        templateName: chosenTemplate.name,
        generalTemplateId: generalTemplate.id,
        generalTemplateName: generalTemplate.name,
        provider: generated.provider,
        jobTitle: generated.jobTitle,
        companyName: generated.companyName,
        keyRequirementsMatched: generated.keyRequirementsMatched,
        cvPreview: sliceQuarterPreview(generated.cvMarkdown),
        resumePreview: sliceQuarterPreview(generated.resumeMarkdown),
        fetchNote,
      });
    }

    return NextResponse.json({
      ok: true,
      templateId: chosenTemplate.id,
      templateName: chosenTemplate.name,
      fetchNote,
      ...enrichedGenerated,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate CV & Resume' },
      { status: 500 }
    );
  }
}
