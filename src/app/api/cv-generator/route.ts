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
    location: 'Nairobi, Kenya',
    headline: 'Educator, Curriculum Specialist & Web Developer',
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
  return `${title ? `Page Title: ${title}\n\n` : ''}${stripped}`.slice(0, 8000);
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

function buildFallbackDocuments(
  profile: CandidateProfile,
  jobContext: { companyName: string; roleTitle: string; requirementsText: string; jobUrl: string }
) {
  const skillsList = (profile.skills || 'Communication, Research, Digital Literacy, Problem Solving')
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
  const role = jobContext.roleTitle || 'Target Role';
  const company = jobContext.companyName || 'Hiring Team';

  const cvMarkdown = [
    `# ${profile.fullName.toUpperCase()}`,
    `${profile.location || 'Kenya'} • ${profile.phone} • ${profile.email}`,
    '',
    `## TARGET ROLE: ${role}${company ? ` — ${company}` : ''}`,
    '',
    '## PROFESSIONAL SUMMARY',
    profile.experienceSummary?.trim() ||
      `Results-driven ${profile.headline || 'professional'} applying for ${role}${company ? ` at ${company}` : ''}. Experienced in delivering high-accuracy work, meeting strict deadlines, and aligning deliverables with organizational goals.`,
    '',
    '## CORE COMPETENCIES & SKILLS',
    ...skillsList.map((s) => `- ${s}`),
    '',
    '## EXPERIENCE & BACKGROUND',
    profile.baseResumeText?.trim() ||
      profile.experienceSummary?.trim() ||
      `- ${profile.headline || 'Specialist'}: Delivered measurable outcomes, quality assurance, and collaborative execution.`,
    '',
    '## EDUCATION & CREDENTIALS',
    profile.education?.trim() || '- Relevant Academic & Professional Qualifications (Available on request)',
  ].join('\n');

  const resumeMarkdown = [
    `# ${profile.fullName}`,
    `**${profile.headline || role}** | ${profile.location || 'Kenya'} | ${profile.phone} | ${profile.email}`,
    '',
    '### Summary',
    profile.experienceSummary?.trim() ||
      `Qualified candidate for ${role}${company ? ` at ${company}` : ''} bringing ${skillsList.slice(0, 4).join(', ')}.`,
    '',
    '### Key Skills',
    skillsList.slice(0, 8).join(' • '),
    '',
    '### Highlights',
    profile.baseResumeText?.trim().slice(0, 900) ||
      '- Proven track record of accuracy, clear communication, and timely delivery.',
    '',
    '### Education',
    profile.education?.trim() || 'Relevant Degree / Diploma & Certifications',
  ].join('\n');

  const executiveProfile: ExecutiveResumeProfile = {
    headline: profile.headline?.trim() || role,
    currentRoleTitle: profile.headline?.trim() || role,
    currentOrg: profile.currentOrg?.trim() || company,
    currentPeriod: '2024 – Present',
    aboutParagraphs: [
      profile.bio?.trim() ||
        profile.experienceSummary?.trim() ||
        `Results-driven ${profile.headline || role} applying for ${role}${company ? ` at ${company}` : ''}.`,
      `Focused on high-accuracy execution, measurable outcomes, and clear stakeholder communication.`,
    ],
    profileOverview:
      profile.experienceSummary?.trim() ||
      `Seasoned ${profile.headline || role} combining strategic execution, analytical rigor, and modern digital tools to deliver immediate impact.`,
    topSkills: skillsList.slice(0, 10),
    education: [
      {
        institution: profile.education?.trim() || 'University of Nairobi',
        degree: `Relevant Academic & Professional Credentials`,
        detail: `Focus: ${role} & Applied Competencies`,
        badge: (profile.education?.trim() || 'UON')
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .slice(0, 3)
          .toUpperCase(),
      },
    ],
    experience: [
      {
        period: '2024 – Present',
        duration: 'Current',
        title: profile.headline?.trim() || role,
        company: profile.currentOrg?.trim() || 'Independent / Advisory Practice',
        employmentType: 'Full-time',
        location: profile.location || 'Kenya',
        bullets: [
          `Delivered end-to-end projects aligned with ${role} KPIs and quality standards.`,
          `Collaborated across cross-functional teams to improve operational turnaround and client satisfaction.`,
        ],
        skillsTag: skillsList.slice(0, 4).join(', '),
      },
    ],
    toolsFooter: [
      { category: 'Core Expertise', items: skillsList.slice(0, 4).join(', ') },
      { category: 'Operations & Delivery', items: 'Project Planning, Reporting, Quality Assurance' },
      { category: 'Digital Tools', items: 'Google Workspace, Microsoft Office, CRM & Analytics' },
      { category: 'Communication', items: 'Stakeholder Management, Presentations, Client Success' },
    ],
  };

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

async function generateWithGemini(
  profile: CandidateProfile,
  jobContext: { companyName: string; roleTitle: string; requirementsText: string; jobUrl: string }
) {
  const apiKey = await resolveGeminiApiKey();
  if (!apiKey) {
    return { provider: 'template-fallback', ...buildFallbackDocuments(profile, jobContext) };
  }

  const prompt = `You are an expert executive career coach and ATS resume writer.
Generate BOTH a comprehensive ATS-optimized Full CV AND a crisp 1-Page Executive Resume tailored specifically to the job requirements below.
RULES:
- Use the candidate's exact contact details (Full Name, Email, Phone, Location) provided below.
- Analyze the target job posting's role, seniority, industry, and country of interest (from the job posting or candidate's Location).
- Where the candidate did NOT supply their own Headline, Skills, Experience, or Education (marked N/A or blank), draft complete, ATS-ready, role-matched sections aligned to the job requirements — including a realistic education section using well-known, respected universities and high schools in the target country as editable placeholders (e.g., for Kenya: University of Nairobi / Kenyatta University & Alliance High School / Kenya High; for US/UK/etc.: well-known local universities/high schools in that country), and add a short 1-line note at the very bottom reminding the applicant to replace any placeholder institution/employer names with their own verified details before submitting.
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
    "topSkills" (array of 8-12 concise skills),
    "education" (array of 1-2 objects: { "institution": string, "degree": string, "detail": string, "badge": 2-4 uppercase letters }),
    "experience" (array of 3-5 chronological objects: { "period": string, "duration": string, "title": string, "company": string, "employmentType": string, "location": string, "bullets": array of 2-3 impact bullets, "skillsTag": string }),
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
            temperature: 0.35,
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
      location: String(body?.profile?.location || 'Kenya').trim(),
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

    let fetchedText = '';
    let fetchNote = '';
    if (jobUrl) {
      const fetched = await fetchJobRequirements(jobUrl);
      fetchedText = fetched.text;
      fetchNote = fetched.note || '';
    }

    const combinedRequirements = [fetchedText, pastedJobDesc].filter(Boolean).join('\n\n');
    if (combinedRequirements.length < 40 && !companyName && !roleTitle) {
      return NextResponse.json(
        {
          error:
            fetchNote ||
            'Could not read enough requirements from that job link. Please paste a brief job description alongside the link.',
        },
        { status: 400 }
      );
    }

    const generated = await generateWithGemini(profile, {
      companyName,
      roleTitle,
      requirementsText:
        combinedRequirements || `Company: ${companyName}. Role: ${roleTitle}. Payout/Focus: ${pastedJobDesc}`,
      jobUrl,
    });

    if (isPreviewOnly) {
      if (freePromo) {
        return NextResponse.json({
          ok: true,
          freePromo: true,
          unlocked: true,
          fetchNote,
          ...generated,
        });
      }
      const previewId = crypto.randomBytes(10).toString('hex');
      const fullPayload = {
        fetchNote,
        ...generated,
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
      fetchNote,
      ...generated,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate CV & Resume' },
      { status: 500 }
    );
  }
}
