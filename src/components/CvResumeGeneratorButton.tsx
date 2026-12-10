'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  GraduationCap,
  Link2,
  Loader2,
  Lock,
  MapPin,
  Printer,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { formatCvPromoRemaining, isCvFreePromoActive } from '@/lib/cv-promo';
import { downloadResumeDocx, downloadResumePdf } from '@/lib/resume-download';

interface ExecutiveResumeProfile {
  headline: string;
  currentRoleTitle: string;
  currentOrg: string;
  currentPeriod: string;
  aboutParagraphs: string[];
  profileOverview: string;
  topSkills: string[];
  education: Array<{ institution: string; degree: string; detail: string; badge: string }>;
  companies?: Array<{ name: string; subtitle: string; badge: string }>;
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

interface PreviewBundle {
  previewId: string;
  jobTitle: string;
  companyName: string;
  keyRequirementsMatched: string[];
  cvPreview: string;
  resumePreview: string;
}

type ResumeTemplateId =
  | 'navy-executive'
  | 'emerald-sidebar'
  | 'slate-minimalist'
  | 'burgundy-split'
  | 'royal-teal-modern';

const TEMPLATE_META: Record<
  ResumeTemplateId,
  {
    name: string;
    primary: string;
    gradient: string;
    softBg: string;
    accentText: string;
    layout: 'banner-left' | 'full-sidebar' | 'single-column' | 'inverted-right' | 'teal-cards';
  }
> = {
  'navy-executive': {
    name: 'Deep Navy Executive',
    primary: '#0b2c54',
    gradient: 'linear-gradient(135deg, #062142 0%, #0d3666 100%)',
    softBg: '#eef4fb',
    accentText: '#93c5fd',
    layout: 'banner-left',
  },
  'emerald-sidebar': {
    name: 'Emerald Full-Sidebar',
    primary: '#064e3b',
    gradient: 'linear-gradient(180deg, #064e3b 0%, #065f46 100%)',
    softBg: '#ecfdf5',
    accentText: '#6ee7b7',
    layout: 'full-sidebar',
  },
  'slate-minimalist': {
    name: 'Swiss Corporate Single-Column',
    primary: '#0f172a',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    softBg: '#f1f5f9',
    accentText: '#cbd5e1',
    layout: 'single-column',
  },
  'burgundy-split': {
    name: 'Modern Burgundy Split',
    primary: '#7f1d1d',
    gradient: 'linear-gradient(135deg, #5c1212 0%, #991b1b 100%)',
    softBg: '#fef2f2',
    accentText: '#fecaca',
    layout: 'inverted-right',
  },
  'royal-teal-modern': {
    name: 'Royal Teal Modern Cards',
    primary: '#0f766e',
    gradient: 'linear-gradient(135deg, #115e59 0%, #0d9488 100%)',
    softBg: '#f0fdfa',
    accentText: '#99f6e4',
    layout: 'teal-cards',
  },
};

const TEMPLATE_ORDER: ResumeTemplateId[] = [
  'navy-executive',
  'emerald-sidebar',
  'slate-minimalist',
  'burgundy-split',
  'royal-teal-modern',
];

interface FullBundle {
  jobTitle: string;
  companyName: string;
  keyRequirementsMatched: string[];
  cvMarkdown: string;
  resumeMarkdown: string;
  coverPitch: string;
  templateId?: ResumeTemplateId;
  templateName?: string;
  executiveProfile?: ExecutiveResumeProfile;
  generalProfile?: ExecutiveResumeProfile;
  generalResumeMarkdown?: string;
  generalTemplateId?: ResumeTemplateId;
  generalTemplateName?: string;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseHighlightedSkills(skillsTag?: string): string[] {
  if (!skillsTag) return [];
  return skillsTag
    .replace(/\band\s*\+\d+\s*skills?/gi, '')
    .replace(/\+\d+\s*skills?/gi, '')
    .split(/[•,|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CV'
  );
}

function renderColouredMarkdown(md: string) {
  return md.split('\n').map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    if (trimmed.startsWith('# ')) {
      return (
        <h2 key={idx} className="text-lg font-black text-[#0b2c54] tracking-tight border-b-2 border-[#0b2c54] pb-1">
          {trimmed.slice(2)}
        </h2>
      );
    }
    if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
      const heading = trimmed.replace(/^#{2,3}\s+/, '');
      return (
        <h3
          key={idx}
          className="text-xs font-black uppercase tracking-wider text-[#0b2c54] bg-[#eef4fb] border-l-4 border-[#0b2c54] px-2.5 py-1 rounded-r-md mt-2"
        >
          {heading}
        </h3>
      );
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={idx} className="flex items-start gap-2 text-xs text-slate-800 pl-1">
          <span className="text-[#0b2c54] font-black mt-0.5">✓</span>
          <span>{trimmed.slice(2).replace(/\*\*/g, '')}</span>
        </div>
      );
    }
    return (
      <p key={idx} className="text-xs text-slate-700 leading-relaxed">
        {trimmed.replace(/\*\*/g, '')}
      </p>
    );
  });
}

function openExecutivePdfPrint(opts: {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  photoDataUrl: string;
  templateId?: ResumeTemplateId;
  exec?: ExecutiveResumeProfile;
  fallbackTitle: string;
  fallbackMarkdown: string;
}) {
  const win = window.open('', '_blank', 'width=960,height=1150');
  if (!win) {
    window.print();
    return;
  }

  const { fullName, email, phone, location, photoDataUrl, exec } = opts;
  const tpl = TEMPLATE_META[opts.templateId || 'navy-executive'] || TEMPLATE_META['navy-executive'];
  const initials = escapeHtml(getInitials(fullName));
  const avatarRadius = tpl.layout === 'teal-cards' ? '16px' : '9999px';
  const avatarHtml = photoDataUrl
    ? `<img src="${photoDataUrl}" alt="${escapeHtml(fullName)}" style="width:108px;height:108px;border-radius:${avatarRadius};object-fit:cover;border:4px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.28);" />`
    : `<div style="width:108px;height:108px;border-radius:${avatarRadius};background:rgba(255,255,255,0.18);border:4px solid #ffffff;color:#fff;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;">${initials}</div>`;

  if (exec) {
    const orgBadge = escapeHtml(getInitials(exec.currentOrg || 'CO'));
    const isSingleCol = tpl.layout === 'single-column';
    const isInverted = tpl.layout === 'inverted-right';
    const isFullSidebar = tpl.layout === 'full-sidebar';
    const skillsHtml = (exec.topSkills || [])
      .map(
        (s) =>
          `<div style="display:flex;align-items:flex-start;gap:7px;margin:5px 0;font-size:11.5px;color:${isFullSidebar ? '#ecfdf5' : '#1e293b'};"><span style="display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:9999px;background:${isFullSidebar ? '#34d399' : tpl.primary};color:${isFullSidebar ? '#064e3b' : '#fff'};font-size:9px;font-weight:900;flex-shrink:0;margin-top:1px;">✓</span><span>${escapeHtml(s)}</span></div>`
      )
      .join('');

    const eduHtml = (exec.education || [])
      .map(
        (ed) =>
          `<div style="display:flex;gap:10px;margin:10px 0;align-items:flex-start;">
            <div style="min-width:42px;height:36px;border-radius:8px;background:${isFullSidebar ? 'rgba(255,255,255,0.14)' : tpl.softBg};color:${isFullSidebar ? '#fff' : tpl.primary};font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;">${escapeHtml(ed.badge || 'EDU')}</div>
            <div>
              <div style="font-weight:800;font-size:12px;color:${isFullSidebar ? '#fff' : '#0f172a'};">${escapeHtml(ed.institution)}</div>
              <div style="font-size:11px;color:${isFullSidebar ? '#d1fae5' : '#334155'};margin-top:2px;">${escapeHtml(ed.degree)}</div>
              <div style="font-size:10.5px;color:${isFullSidebar ? '#a7f3d0' : '#64748b'};margin-top:1px;">${escapeHtml(ed.detail)}</div>
            </div>
          </div>`
      )
      .join('');

    const companiesHtml = (exec.companies || [])
      .map(
        (co) =>
          `<div style="display:flex;gap:10px;margin:8px 0;align-items:center;">
            <div style="min-width:38px;height:32px;border-radius:8px;background:${isFullSidebar ? 'rgba(255,255,255,0.14)' : tpl.softBg};border:1px solid ${isFullSidebar ? 'rgba(255,255,255,0.2)' : '#cbd5e1'};color:${isFullSidebar ? '#fff' : tpl.primary};font-weight:900;font-size:10px;display:flex;align-items:center;justify-content:center;">${escapeHtml(co.badge || 'ORG')}</div>
            <div>
              <div style="font-weight:800;font-size:11.5px;color:${isFullSidebar ? '#fff' : '#0f172a'};">${escapeHtml(co.name)}</div>
              <div style="font-size:10.5px;color:${isFullSidebar ? '#a7f3d0' : '#64748b'};">${escapeHtml(co.subtitle)}</div>
            </div>
          </div>`
      )
      .join('');

    const expHtml = (exec.experience || [])
      .map(
        (ex) =>
          `<div style="display:grid;grid-template-columns:86px 40px 1fr;gap:10px;padding:10px 0;border-bottom:1px solid #e2e8f0;">
            <div style="font-size:10.5px;color:${tpl.primary};font-weight:700;line-height:1.35;">${escapeHtml(ex.period)}<div style="color:#64748b;font-weight:500;">(${escapeHtml(ex.duration)})</div></div>
            <div style="width:36px;height:36px;border-radius:8px;background:${tpl.softBg};border:1px solid #cbd5e1;color:${tpl.primary};font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;">${escapeHtml(getInitials(ex.company))}</div>
            <div>
              <div style="font-weight:800;font-size:12.5px;color:#0f172a;">${escapeHtml(ex.title)}</div>
              <div style="font-size:11px;color:#475569;margin:2px 0 5px;">${escapeHtml(ex.company)} • ${escapeHtml(ex.employmentType)} • ${escapeHtml(ex.location)}</div>
              ${(ex.bullets || []).map((b) => `<div style="font-size:11px;color:#1e293b;margin:2px 0;line-height:1.4;">• ${escapeHtml(b)}</div>`).join('')}
              ${(() => {
                const pills = parseHighlightedSkills(ex.skillsTag);
                if (pills.length === 0) return '';
                return `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">${pills
                  .map(
                    (sk) =>
                      `<span style="display:inline-block;padding:2px 8px;border-radius:9999px;background:${tpl.softBg};border:1px solid ${tpl.primary}33;color:${tpl.primary};font-size:10px;font-weight:700;">${escapeHtml(sk)}</span>`
                  )
                  .join('')}</div>`;
              })()}
            </div>
          </div>`
      )
      .join('');

    const gridCols = isSingleCol ? '1fr' : isInverted ? '66% 34%' : '34% 66%';
    const sidebarHtml = `<div class="sidebar" style="padding:22px 20px;${isFullSidebar ? `background:${tpl.gradient};color:#fff;` : `border-${isInverted ? 'left' : 'right'}:1px solid #e2e8f0;`}">
      ${isFullSidebar ? `<div style="text-align:center;margin-bottom:16px;">${avatarHtml}<div style="font-size:20px;font-weight:900;margin-top:10px;">${escapeHtml(fullName)}</div><div style="font-size:11.5px;color:${tpl.accentText};margin-top:2px;">${escapeHtml(exec.headline)}</div><div style="font-size:10.5px;color:#d1fae5;margin-top:6px;">${escapeHtml(location)}<br/>${escapeHtml(phone)} • ${escapeHtml(email)}</div></div>` : ''}
      <div class="sec-title" style="color:${isFullSidebar ? '#a7f3d0' : tpl.primary};"><span class="sec-dot" style="background:${isFullSidebar ? '#34d399' : tpl.primary};color:${isFullSidebar ? '#064e3b' : '#fff'};">👤</span> ABOUT</div>
      ${(exec.aboutParagraphs || []).map((p) => `<p style="font-size:11.5px;line-height:1.5;color:${isFullSidebar ? '#ecfdf5' : '#334155'};margin:6px 0;">${escapeHtml(p)}</p>`).join('')}
      <div class="sec-title" style="color:${isFullSidebar ? '#a7f3d0' : tpl.primary};"><span class="sec-dot" style="background:${isFullSidebar ? '#34d399' : tpl.primary};color:${isFullSidebar ? '#064e3b' : '#fff'};">⚙</span> TOP SKILLS &amp; EXPERTISE</div>
      ${skillsHtml}
      <div class="sec-title" style="color:${isFullSidebar ? '#a7f3d0' : tpl.primary};"><span class="sec-dot" style="background:${isFullSidebar ? '#34d399' : tpl.primary};color:${isFullSidebar ? '#064e3b' : '#fff'};">🎓</span> EDUCATION</div>
      ${eduHtml}
      ${companiesHtml ? `<div class="sec-title" style="color:${isFullSidebar ? '#a7f3d0' : tpl.primary};"><span class="sec-dot" style="background:${isFullSidebar ? '#34d399' : tpl.primary};color:${isFullSidebar ? '#064e3b' : '#fff'};">🏢</span> COMPANIES</div>${companiesHtml}` : ''}
      <div class="overview-box" style="background:${isFullSidebar ? 'rgba(255,255,255,0.12)' : tpl.softBg};color:${isFullSidebar ? '#ecfdf5' : '#1e293b'};">
        <div style="font-weight:900;font-size:11px;color:${isFullSidebar ? '#a7f3d0' : tpl.primary};margin-bottom:4px;">★ PROFILE OVERVIEW</div>
        ${escapeHtml(exec.profileOverview)}
      </div>
    </div>`;

    const mainExpHtml = `<div class="right" style="padding:22px 26px;">
      <div class="sec-title" style="color:${tpl.primary};"><span class="sec-dot" style="background:${tpl.primary};">💼</span> PROFESSIONAL EXPERIENCE (${(exec.experience || []).length})</div>
      ${expHtml}
    </div>`;

    const bannerHtml = isFullSidebar
      ? ''
      : `<div class="banner" style="background:${tpl.gradient};">
      <div class="banner-left">
        ${avatarHtml}
        <div>
          <div style="font-size:28px;font-weight:900;letter-spacing:-0.01em;">${escapeHtml(fullName)} <span style="font-size:16px;color:${tpl.accentText};">✔</span></div>
          <div style="font-size:14px;color:#ffffff;opacity:0.92;font-weight:600;margin-top:2px;">${escapeHtml(exec.headline)}</div>
          <div style="font-size:11.5px;color:${tpl.accentText};margin-top:6px;">${escapeHtml(exec.currentOrg)} • ${escapeHtml(location)}</div>
          <div style="font-size:11px;color:#ffffff;opacity:0.85;margin-top:3px;">${escapeHtml(phone)} • ${escapeHtml(email)}</div>
        </div>
      </div>
      <div style="min-width:210px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.22);border-radius:10px;padding:12px 14px;">
        <div style="font-size:10px;letter-spacing:0.08em;color:${tpl.accentText};font-weight:800;margin-bottom:6px;">CURRENT ROLE</div>
        <div style="display:flex;gap:10px;align-items:center;">
          <div style="width:42px;height:42px;border-radius:8px;background:#fff;color:${tpl.primary};font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${orgBadge}</div>
          <div>
            <div style="font-size:12.5px;font-weight:800;color:#fff;line-height:1.25;">${escapeHtml(exec.currentRoleTitle)}</div>
            <div style="font-size:11px;color:#fff;opacity:0.9;margin-top:2px;">${escapeHtml(exec.currentOrg)}</div>
            <div style="font-size:10px;color:${tpl.accentText};margin-top:1px;">${escapeHtml(exec.currentPeriod)}</div>
          </div>
        </div>
      </div>
    </div>`;

    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(fullName)} — ${escapeHtml(tpl.name)} Resume</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 18px; background: #e2e8f0; color: #0f172a; }
    .page { max-width: 860px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 12px 32px rgba(15,23,42,0.18); }
    .banner { color: #ffffff; padding: 24px 28px; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
    .banner-left { display: flex; align-items: center; gap: 18px; }
    .body { display: grid; grid-template-columns: ${gridCols}; }
    .sec-title { display: flex; align-items: center; gap: 8px; font-weight: 900; font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; margin: 16px 0 8px; }
    .sec-title:first-child { margin-top: 0; }
    .sec-dot { width: 22px; height: 22px; border-radius: 9999px; color: #fff; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; }
    .overview-box { margin-top: 16px; border-radius: 10px; padding: 12px 14px; font-size: 11px; line-height: 1.5; }
    @media print { body { background: #fff; padding: 0; } .page { box-shadow: none; border-radius: 0; } }
  </style>
</head>
<body>
  <div class="page">
    ${bannerHtml}
    <div class="body">
      ${isInverted ? `${mainExpHtml}${sidebarHtml}` : `${sidebarHtml}${mainExpHtml}`}
    </div>
  </div>
  <script>setTimeout(() => { window.print(); }, 350);</script>
</body>
</html>`);
    win.document.close();
    return;
  }

  // Fallback markdown coloured PDF
  const htmlLines = opts.fallbackMarkdown
    .split('\n')
    .map((line) => {
      const t = line.trim();
      if (!t) return '<div style="height:8px"></div>';
      if (t.startsWith('# ')) return `<h1 style="margin:0 0 6px;font-size:22px;color:#0b2c54;">${escapeHtml(t.slice(2))}</h1>`;
      if (t.startsWith('## ') || t.startsWith('### ')) {
        return `<h2 style="margin:14px 0 6px;padding:5px 10px;background:#eef4fb;border-left:4px solid #0b2c54;color:#0b2c54;font-size:12px;text-transform:uppercase;">${escapeHtml(t.replace(/^#{2,3}\s+/, ''))}</h2>`;
      }
      if (t.startsWith('- ') || t.startsWith('* ')) {
        return `<div style="display:flex;gap:8px;margin:3px 0;font-size:12px;color:#1e293b;"><span style="color:#0b2c54;font-weight:900;">✓</span><span>${escapeHtml(t.slice(2).replace(/\*\*/g, ''))}</span></div>`;
      }
      return `<p style="margin:4px 0;font-size:12px;line-height:1.55;color:#334155;">${escapeHtml(t.replace(/\*\*/g, ''))}</p>`;
    })
    .join('');

  win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(fullName)} - ${escapeHtml(opts.fallbackTitle)}</title><style>*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}body{font-family:'Segoe UI',Arial,sans-serif;margin:0;padding:24px;background:#f8fafc;}.sheet{max-width:820px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #cbd5e1;}.banner{background:#0b2c54;color:#fff;padding:22px 28px;display:flex;align-items:center;gap:16px;}.content{padding:22px 28px;}</style></head><body><div class="sheet"><div class="banner">${avatarHtml}<div><h1 style="margin:0;font-size:22px;">${escapeHtml(fullName)}</h1><p style="margin:4px 0 0;font-size:12px;color:#bfdbfe;">${escapeHtml(location)} • ${escapeHtml(phone)} • ${escapeHtml(email)}</p></div></div><div class="content">${htmlLines}</div></div><script>setTimeout(()=>window.print(),350);</script></body></html>`);
  win.document.close();
}

const COUNTRY_DIAL_CODES = [
  { code: '+254', flag: '🇰🇪', name: 'Kenya' },
  { code: '+256', flag: '🇺🇬', name: 'Uganda' },
  { code: '+255', flag: '🇹🇿', name: 'Tanzania' },
  { code: '+250', flag: '🇷🇼', name: 'Rwanda' },
  { code: '+234', flag: '🇳🇬', name: 'Nigeria' },
  { code: '+27', flag: '🇿🇦', name: 'South Africa' },
  { code: '+233', flag: '🇬🇭', name: 'Ghana' },
  { code: '+1', flag: '🇺🇸', name: 'USA / Canada' },
  { code: '+44', flag: '🇬🇧', name: 'United Kingdom' },
  { code: '+61', flag: '🇦🇺', name: 'Australia' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: '+91', flag: '🇮🇳', name: 'India' },
  { code: '+49', flag: '🇩🇪', name: 'Germany' },
];

export default function CvResumeGeneratorButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [jobUrl, setJobUrl] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+254');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [searchingAddr, setSearchingAddr] = useState(false);
  const [showAddrDropdown, setShowAddrDropdown] = useState(false);
  const [headline, setHeadline] = useState('');
  const [currentOrg, setCurrentOrg] = useState('');
  const [bio, setBio] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [skills, setSkills] = useState('');
  const [education, setEducation] = useState('');
  const [experienceSummary, setExperienceSummary] = useState('');

  const [step, setStep] = useState<'FORM' | 'PREVIEW' | 'PAYING' | 'DONE'>('FORM');
  const [busyPreview, setBusyPreview] = useState(false);
  const [preview, setPreview] = useState<PreviewBundle | null>(null);
  const [bundle, setBundle] = useState<FullBundle | null>(null);
  const [checkoutRequestId, setCheckoutRequestId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeDoc, setActiveDoc] = useState<'EXECUTIVE' | 'GENERAL' | 'CV' | 'RESUME' | 'PITCH'>('EXECUTIVE');
  const [selectedTemplate, setSelectedTemplate] = useState<ResumeTemplateId>('navy-executive');
  const [generalTemplate, setGeneralTemplate] = useState<ResumeTemplateId>('emerald-sidebar');
  const [copiedDoc, setCopiedDoc] = useState('');
  const [downloadingType, setDownloadingType] = useState<'' | 'pdf' | 'docx'>('');
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    const kick = setTimeout(() => setNowMs(Date.now()), 0);
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      clearTimeout(kick);
      clearInterval(id);
    };
  }, []);

  const freePromo = nowMs > 0 && isCvFreePromoActive(nowMs);
  const promoLeft = nowMs > 0 ? formatCvPromoRemaining(nowMs) : '';

  const formattedDisplayPhone = (() => {
    const clean = phone.trim();
    if (!clean) return '';
    if (clean.startsWith('+')) return clean;
    const stripped = clean.replace(/^0+/, '');
    return `${countryCode} ${stripped}`;
  })();

  // Live Address Search via OpenStreetMap Nominatim (free, global)
  useEffect(() => {
    const q = location.trim();
    if (!showAddrDropdown || q.length < 3) return;
    let active = true;
    const timer = setTimeout(async () => {
      setSearchingAddr(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=0&limit=5&q=${encodeURIComponent(q)}`
        );
        if (!res.ok) return;
        const rows = (await res.json()) as Array<{ display_name?: string }>;
        if (!active) return;
        const names = rows
          .map((r) => String(r.display_name || '').trim())
          .filter(Boolean)
          .slice(0, 5);
        setAddressSuggestions(names);
      } catch {
        // ignore network errors
      } finally {
        if (active) setSearchingAddr(false);
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [location, showAddrDropdown]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Please choose a profile photo under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const unlockFullPdf = async (paidCheckoutId: string) => {
    if (!preview) return;
    setStatusMsg('Payment verified! Unlocking your full coloured CV & Resume PDF...');
    try {
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'unlock',
          previewId: preview.previewId,
          checkoutRequestId: paidCheckoutId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Payment not confirmed yet. Please enter your M-Pesa PIN and retry.');
        return;
      }
      if (data?.templateId && TEMPLATE_META[data.templateId as ResumeTemplateId]) {
        setSelectedTemplate(data.templateId as ResumeTemplateId);
      }
      if (data?.generalTemplateId && TEMPLATE_META[data.generalTemplateId as ResumeTemplateId]) {
        setGeneralTemplate(data.generalTemplateId as ResumeTemplateId);
      }
      setBundle(data);
      setActiveDoc(data?.executiveProfile ? 'EXECUTIVE' : 'CV');
      setStep('DONE');
      setStatusMsg('');
      setErrorMsg('');
    } catch {
      setErrorMsg('Network error unlocking full coloured PDF.');
    }
  };

  useEffect(() => {
    if (step !== 'PAYING' || !checkoutRequestId) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/cv-generator', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'check_payment', checkoutRequestId }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data?.paid) {
          clearInterval(timer);
          void unlockFullPdf(checkoutRequestId);
        } else if (data?.status === 'FAILED' || data?.status === 'CANCELLED' || data?.status === 'CANCELED') {
          clearInterval(timer);
          setErrorMsg('M-Pesa payment was cancelled or failed. Try again to unlock the full coloured PDF.');
          setStep('PREVIEW');
        }
      } catch {
        // retry on next tick
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, checkoutRequestId]);

  const handleGeneratePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!jobUrl.trim() && !jobDescription.trim()) {
      setErrorMsg('Please paste the job link (or job requirements).');
      return;
    }
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg('Please enter your Full Name, Email, and Phone Number first.');
      return;
    }

    setBusyPreview(true);
    try {
      let lastTemplateId = '';
      try {
        lastTemplateId = window.localStorage.getItem('cbc_last_cv_template') || '';
        window.localStorage.setItem(
          'cbc_lead_profile',
          JSON.stringify({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim() })
        );
      } catch { }
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'preview',
          lastTemplateId,
          jobUrl: jobUrl.trim(),
          jobDescription: jobDescription.trim(),
          profile: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: formattedDisplayPhone || phone.trim(),
            location: location.trim(),
            headline: headline.trim(),
            currentOrg: currentOrg.trim(),
            bio: bio.trim(),
            skills: skills.trim(),
            education: education.trim(),
            experienceSummary: experienceSummary.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate preview from that job link.');
        return;
      }
      if (data?.templateId && TEMPLATE_META[data.templateId as ResumeTemplateId]) {
        setSelectedTemplate(data.templateId as ResumeTemplateId);
        try {
          window.localStorage.setItem('cbc_last_cv_template', String(data.templateId));
        } catch { }
      }
      if (data?.generalTemplateId && TEMPLATE_META[data.generalTemplateId as ResumeTemplateId]) {
        setGeneralTemplate(data.generalTemplateId as ResumeTemplateId);
      }
      if (data?.unlocked && data?.cvMarkdown && data?.resumeMarkdown) {
        setBundle(data);
        setActiveDoc(data?.executiveProfile ? 'EXECUTIVE' : 'CV');
        setStep('DONE');
        return;
      }
      setPreview(data);
      setActiveDoc('CV');
      setStep('PREVIEW');
    } catch {
      setErrorMsg('Network error reading job link.');
    } finally {
      setBusyPreview(false);
    }
  };

  const handleStartStkPayment = async () => {
    setErrorMsg('');
    setStep('PAYING');
    setStatusMsg(`Sending KSh 1,500 M-Pesa STK Push to ${phone.trim()}...`);
    try {
      const res = await fetch('/api/mpesa/stkpush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phone.trim(),
          serviceType: 'CV_RESUME_GENERATOR',
          buyerName: fullName.trim(),
          bookTitle: `Coloured Executive CV & Resume PDF (${fullName.trim()}) — KSh 1,500`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.checkoutRequestId) {
        setErrorMsg(data?.error || 'Could not initiate M-Pesa STK Push. Check your Safaricom number.');
        setStep('PREVIEW');
        return;
      }
      setCheckoutRequestId(data.checkoutRequestId);
      setStatusMsg(
        `Check your phone (${phone.trim()}) and enter your M-Pesa PIN for KSh 1,500 to unlock the full coloured CV & Resume PDF!`
      );
    } catch {
      setErrorMsg('Network error initiating M-Pesa STK Push.');
      setStep('PREVIEW');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMsg('');
          setOpen(true);
        }}
        className={
          compact
            ? 'inline-flex items-center gap-2 bg-gradient-to-r from-[#0b2c54] to-indigo-700 hover:from-[#08203f] hover:to-indigo-800 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer'
            : 'w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#0b2c54] via-indigo-700 to-emerald-700 hover:from-[#08203f] hover:via-indigo-800 hover:to-emerald-800 text-white font-black text-sm px-5 py-3.5 rounded-2xl shadow-lg transition cursor-pointer'
        }
      >
        <Sparkles className="w-4 h-4 shrink-0" />
        <span suppressHydrationWarning>
          {freePromo
            ? 'Paste Job Link → Generate Executive CV & Resume (FREE Today — 24h Offer)'
            : 'Paste Job Link → Generate Best CV & Resume (KSh 1,500)'}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[94vh] overflow-y-auto text-slate-900">
            <div className="sticky top-0 z-10 bg-gradient-to-r from-[#062142] via-[#0b2c54] to-[#0f3d75] text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-300" />
                  Coloured Executive AI Job-Link CV &amp; Resume Generator
                </h3>
                <p className="text-xs text-sky-100 mt-0.5" suppressHydrationWarning>
                  {freePromo
                    ? `🎉 FREE for 24 hours (${promoLeft}) • Full Navy Executive CV + 1-Page Resume PDF free today (normally KSh 1,500)`
                    : 'Preview 25% free • Unlock & download the full coloured Executive CV + Resume PDF for KSh 1,500'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
                  {errorMsg}
                </div>
              )}

              {step === 'FORM' && (
                <form onSubmit={handleGeneratePreview} className="space-y-4">
                  <div className="bg-[#eef4fb] border border-[#bfd5f0] rounded-xl p-3.5 space-y-2.5">
                    <label className="block text-xs font-black text-[#0b2c54] uppercase tracking-wide">
                      1. Paste the Job Link You Are Applying For
                    </label>
                    <div className="relative">
                      <Link2 className="w-4 h-4 text-[#0b2c54] absolute left-3 top-3" />
                      <input
                        type="url"
                        value={jobUrl}
                        onChange={(e) => setJobUrl(e.target.value)}
                        placeholder="https://company.com/careers/job-opening..."
                        className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0b2c54]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Optional: paste job requirements if the job page requires login..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0b2c54]"
                    />
                  </div>

                  {/* Step 2: Profile Information (Photo + Contact + Headline + Bio) */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-black text-slate-900 uppercase tracking-wide" suppressHydrationWarning>
                        {freePromo
                          ? '2. Your Profile Information (Photo, Contact & Role)'
                          : '2. Your Profile Information (Photo, Contact & M-Pesa)'}
                      </p>
                      <label className="inline-flex items-center gap-2 bg-[#0b2c54] hover:bg-[#08203f] text-white text-[11px] font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                        <Camera className="w-3.5 h-3.5" />
                        <span>{photoDataUrl ? 'Change Profile Photo' : 'Upload Profile Photo (Optional)'}</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      {photoDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photoDataUrl}
                          alt="Profile preview"
                          className="w-14 h-14 rounded-full object-cover border-2 border-[#0b2c54] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#0b2c54] text-white font-black text-sm flex items-center justify-center shrink-0">
                          {getInitials(fullName || 'YOU')}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Full Name *"
                          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email Address *"
                          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <div className="flex gap-1.5">
                          <select
                            aria-label="Country Dial Code"
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="px-2 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl shrink-0"
                          >
                            {COUNTRY_DIAL_CODES.map((c) => (
                              <option key={`${c.name}-${c.code}`} value={c.code}>
                                {c.flag} {c.code}
                              </option>
                            ))}
                          </select>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder={
                              freePromo
                                ? 'Phone (e.g. 712345678) *'
                                : 'M-Pesa Phone (e.g. 712345678) *'
                            }
                            className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                          />
                        </div>
                        <div className="relative">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
                          <input
                            type="text"
                            required
                            value={location}
                            onFocus={() => setShowAddrDropdown(true)}
                            onBlur={() => setTimeout(() => setShowAddrDropdown(false), 180)}
                            onChange={(e) => {
                              setLocation(e.target.value);
                              setShowAddrDropdown(true);
                            }}
                            placeholder="Search your address / city / country *"
                            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                          />
                          {showAddrDropdown && (searchingAddr || addressSuggestions.length > 0) && (
                            <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-lg max-h-44 overflow-y-auto">
                              {searchingAddr && (
                                <div className="px-3 py-2 text-[11px] text-slate-500">Searching addresses...</div>
                              )}
                              {addressSuggestions.map((addr, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setLocation(addr);
                                    setShowAddrDropdown(false);
                                    setAddressSuggestions([]);
                                  }}
                                  className="w-full text-left px-3 py-2 text-[11px] text-slate-800 hover:bg-[#eef4fb] border-b last:border-b-0 border-slate-100 flex items-start gap-1.5 cursor-pointer"
                                >
                                  <MapPin className="w-3 h-3 text-[#0b2c54] shrink-0 mt-0.5" />
                                  <span className="line-clamp-2">{addr}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Current Role / Title (e.g. Business Development Executive)"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="text"
                        value={currentOrg}
                        onChange={(e) => setCurrentOrg(e.target.value)}
                        placeholder="Current Company / School (optional)"
                        className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Short About / Profile Bio (optional — leave blank to auto-draft from the job link)..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    />

                    <details className="text-xs text-slate-700">
                      <summary className="cursor-pointer font-bold text-[#0b2c54] hover:underline">
                        Optional: Add your own Education, Skills or Past Experience
                      </summary>
                      <div className="mt-2.5 space-y-2.5">
                        <input
                          type="text"
                          value={education}
                          onChange={(e) => setEducation(e.target.value)}
                          placeholder="Your University / College / High School (optional)"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <input
                          type="text"
                          value={skills}
                          onChange={(e) => setSkills(e.target.value)}
                          placeholder="Key Skills (comma-separated, optional)"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <textarea
                          rows={2}
                          value={experienceSummary}
                          onChange={(e) => setExperienceSummary(e.target.value)}
                          placeholder="Past work experience / achievements (optional)..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                      </div>
                    </details>
                  </div>

                  <button
                    type="submit"
                    disabled={busyPreview}
                    className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#0b2c54] to-emerald-600 hover:from-[#08203f] hover:to-emerald-700 text-white font-black text-sm py-3.5 px-5 rounded-xl shadow-md transition cursor-pointer disabled:opacity-60"
                  >
                    {busyPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span suppressHydrationWarning>
                      {busyPreview
                        ? 'Reading Job Link & Designing Executive Resume...'
                        : freePromo
                          ? 'Generate Full Executive Coloured CV & Resume PDF (FREE Today)'
                          : 'Generate Coloured CV & Resume Preview (Free)'}
                    </span>
                  </button>
                </form>
              )}

              {(step === 'PREVIEW' || step === 'PAYING') && preview && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(['CV', 'RESUME'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveDoc(tab)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer ${
                          activeDoc === tab ? 'bg-[#0b2c54] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tab === 'CV' ? 'Full Coloured CV (25% Preview)' : '1-Page Coloured Resume (25% Preview)'}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl overflow-hidden border-2 border-[#0b2c54]/30 shadow-md bg-white">
                    <div className="bg-gradient-to-r from-[#062142] to-[#0d3666] text-white px-5 py-4 flex items-center gap-4">
                      {photoDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photoDataUrl}
                          alt={fullName}
                          className="w-14 h-14 rounded-full object-cover border-2 border-white shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-white/15 border-2 border-white text-white font-black text-base flex items-center justify-center shrink-0">
                          {getInitials(fullName)}
                        </div>
                      )}
                      <div>
                        <h4 className="font-black text-base tracking-wide">{fullName}</h4>
                        <p className="text-[11px] text-sky-200 mt-0.5">
                          {location} • {phone} • {email}
                        </p>
                      </div>
                    </div>
                    <div className="p-4 space-y-2">
                      {renderColouredMarkdown(activeDoc === 'RESUME' ? preview.resumePreview : preview.cvPreview)}

                      <div className="relative mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 overflow-hidden">
                        <div className="blur-xs select-none opacity-45 space-y-2 pointer-events-none">
                          <div className="h-3 bg-sky-200 rounded w-1/3" />
                          <div className="h-2.5 bg-slate-300 rounded w-full" />
                          <div className="h-2.5 bg-slate-300 rounded w-5/6" />
                          <div className="h-3 bg-indigo-200 rounded w-1/4 mt-3" />
                          <div className="h-2.5 bg-slate-300 rounded w-11/12" />
                        </div>
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-center space-y-2.5">
                          <Lock className="w-6 h-6 text-[#0b2c54]" />
                          <p className="text-xs font-black text-slate-900">
                            75% Remaining Locked — Unlock Full Executive Coloured CV &amp; Resume PDF (KSh 1,500)
                          </p>
                          {step === 'PREVIEW' ? (
                            <button
                              type="button"
                              onClick={() => void handleStartStkPayment()}
                              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-5 py-2.5 rounded-xl shadow cursor-pointer"
                            >
                              <Smartphone className="w-4 h-4" />
                              <span>Pay KSh 1,500 via M-Pesa STK Push to View Whole PDF</span>
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{statusMsg}</span>
                              </div>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => void unlockFullPdf(checkoutRequestId)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2 rounded-xl cursor-pointer"
                                >
                                  I&apos;ve Entered PIN — Unlock Whole PDF
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 'DONE' && bundle && (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-emerald-900 space-y-1">
                      <p className="font-black">
                        Unlocked Executive Coloured CV &amp; Resume for {bundle.jobTitle} ({bundle.companyName})
                      </p>
                      {bundle.keyRequirementsMatched.length > 0 && (
                        <p>
                          <span className="font-bold">Matched requirements:</span>{' '}
                          {bundle.keyRequirementsMatched.join(' • ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'EXECUTIVE', label: '1. Job-Tailored Resume' },
                          { id: 'GENERAL', label: '2. General Resume (Apply Anywhere)' },
                          { id: 'CV', label: '3. Full ATS CV' },
                          { id: 'RESUME', label: '4. 1-Page Text' },
                          { id: 'PITCH', label: '5. Cover Pitch' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveDoc(tab.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                            activeDoc === tab.id
                              ? tab.id === 'GENERAL'
                                ? 'bg-emerald-700 text-white'
                                : 'bg-[#0b2c54] text-white'
                              : tab.id === 'GENERAL'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeDoc === 'GENERAL') {
                            const idx = TEMPLATE_ORDER.indexOf(generalTemplate);
                            const next = TEMPLATE_ORDER[(idx + 1) % TEMPLATE_ORDER.length];
                            setGeneralTemplate(next);
                          } else {
                            const idx = TEMPLATE_ORDER.indexOf(selectedTemplate);
                            const next = TEMPLATE_ORDER[(idx + 1) % TEMPLATE_ORDER.length];
                            setSelectedTemplate(next);
                          }
                        }}
                        className="text-xs font-black px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 cursor-pointer"
                      >
                        🎨 Format: {TEMPLATE_META[activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate].name} (Switch)
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep('FORM')}
                        className="text-xs font-bold text-[#0b2c54] hover:underline cursor-pointer"
                      >
                        Edit Profile / New Job
                      </button>
                    </div>
                  </div>

                  {activeDoc === 'GENERAL' && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-black">🌐 Universal Generalist Resume (Apply Anywhere):</span>{' '}
                        Smart cross-industry resume engineered to pass ATS and apply on any job website (LinkedIn, Indeed, Upwork, Remote boards, or company career portals) using a distinct visual layout.
                      </div>
                    </div>
                  )}

                  {/* Quick Top Download Bar */}
                  <div className="flex flex-wrap items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl p-2.5">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 px-1">
                      Download:
                    </span>
                    <button
                      type="button"
                      disabled={downloadingType !== ''}
                      onClick={async () => {
                        setDownloadingType('pdf');
                        try {
                          const tplId = activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate;
                          const tpl = TEMPLATE_META[tplId] || TEMPLATE_META['navy-executive'];
                          await downloadResumePdf({
                            fullName,
                            email,
                            phone: formattedDisplayPhone || phone,
                            location,
                            primaryHex: tpl.primary,
                            filePrefix: activeDoc === 'GENERAL' ? 'Generalist_Resume' : activeDoc === 'EXECUTIVE' ? 'Tailored_Resume' : activeDoc,
                            exec:
                              activeDoc === 'GENERAL'
                                ? bundle.generalProfile
                                : activeDoc === 'EXECUTIVE'
                                  ? bundle.executiveProfile
                                  : undefined,
                            fallbackMarkdown:
                              activeDoc === 'GENERAL'
                                ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                                : activeDoc === 'RESUME'
                                  ? bundle.resumeMarkdown
                                  : activeDoc === 'PITCH'
                                    ? bundle.coverPitch
                                    : bundle.cvMarkdown,
                          });
                        } finally {
                          setDownloadingType('');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black px-3.5 py-2 rounded-lg shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      {downloadingType === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Download PDF (.pdf)</span>
                    </button>
                    <button
                      type="button"
                      disabled={downloadingType !== ''}
                      onClick={async () => {
                        setDownloadingType('docx');
                        try {
                          const tplId = activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate;
                          const tpl = TEMPLATE_META[tplId] || TEMPLATE_META['navy-executive'];
                          await downloadResumeDocx({
                            fullName,
                            email,
                            phone: formattedDisplayPhone || phone,
                            location,
                            primaryHex: tpl.primary,
                            filePrefix: activeDoc === 'GENERAL' ? 'Generalist_Resume' : activeDoc === 'EXECUTIVE' ? 'Tailored_Resume' : activeDoc,
                            exec:
                              activeDoc === 'GENERAL'
                                ? bundle.generalProfile
                                : activeDoc === 'EXECUTIVE'
                                  ? bundle.executiveProfile
                                  : undefined,
                            fallbackMarkdown:
                              activeDoc === 'GENERAL'
                                ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                                : activeDoc === 'RESUME'
                                  ? bundle.resumeMarkdown
                                  : activeDoc === 'PITCH'
                                    ? bundle.coverPitch
                                    : bundle.cvMarkdown,
                          });
                        } finally {
                          setDownloadingType('');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-black px-3.5 py-2 rounded-lg shadow-xs cursor-pointer disabled:opacity-60"
                    >
                      {downloadingType === 'docx' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Download Word (.docx)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openExecutivePdfPrint({
                          fullName,
                          email,
                          phone: formattedDisplayPhone || phone,
                          location,
                          photoDataUrl,
                          templateId: activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate,
                          exec:
                            activeDoc === 'GENERAL'
                              ? bundle.generalProfile
                              : activeDoc === 'EXECUTIVE'
                                ? bundle.executiveProfile
                                : undefined,
                          fallbackTitle:
                            activeDoc === 'GENERAL'
                              ? 'Universal Generalist Resume'
                              : activeDoc === 'RESUME'
                                ? 'Resume'
                                : 'Curriculum Vitae',
                          fallbackMarkdown:
                            activeDoc === 'GENERAL'
                              ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                              : activeDoc === 'RESUME'
                                ? bundle.resumeMarkdown
                                : activeDoc === 'PITCH'
                                  ? bundle.coverPitch
                                  : bundle.cvMarkdown,
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-[#0b2c54] hover:bg-slate-900 text-white text-xs font-black px-3.5 py-2 rounded-lg shadow-xs cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Visual PDF</span>
                    </button>
                  </div>

                  {((activeDoc === 'EXECUTIVE' && bundle.executiveProfile) ||
                    (activeDoc === 'GENERAL' && bundle.generalProfile)) ? (
                    (() => {
                      const activeExec =
                        activeDoc === 'GENERAL' ? bundle.generalProfile! : bundle.executiveProfile!;
                      const activeTplId = activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate;
                      const tpl = TEMPLATE_META[activeTplId] || TEMPLATE_META['navy-executive'];
                      const isFullSidebar = tpl.layout === 'full-sidebar';
                      const isSingleCol = tpl.layout === 'single-column';
                      const isInverted = tpl.layout === 'inverted-right';
                      const sidebarEl = (
                        <div
                          className={`${isSingleCol ? 'md:col-span-12' : 'md:col-span-4'} p-4 sm:p-5 border-b md:border-b-0 ${isInverted ? 'md:border-l' : 'md:border-r'} border-slate-200 space-y-4`}
                          style={isFullSidebar ? { background: tpl.gradient, color: '#fff' } : undefined}
                        >
                          {isFullSidebar && (
                            <div className="text-center pb-2 border-b border-white/15">
                              {photoDataUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={photoDataUrl}
                                  alt={fullName}
                                  className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md mx-auto"
                                />
                              ) : (
                                <div className="w-20 h-20 rounded-full bg-white/15 border-4 border-white text-white font-black text-2xl flex items-center justify-center mx-auto">
                                  {getInitials(fullName)}
                                </div>
                              )}
                              <h4 className="text-lg font-black mt-2">{fullName}</h4>
                              <p className="text-xs text-emerald-200">{activeExec.headline}</p>
                              <p className="text-[11px] text-emerald-100 mt-1">{location}</p>
                              <p className="text-[10.5px] text-emerald-200">{formattedDisplayPhone || phone} • {email}</p>
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <h5
                              className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                              style={{ color: isFullSidebar ? '#a7f3d0' : tpl.primary }}
                            >
                              <User className="w-3.5 h-3.5" /> About
                            </h5>
                            {(activeExec.aboutParagraphs || []).map((p, idx) => (
                              <p key={idx} className={`text-[11.5px] leading-relaxed ${isFullSidebar ? 'text-emerald-50' : 'text-slate-700'}`}>
                                {p}
                              </p>
                            ))}
                          </div>

                          <div className="space-y-1.5">
                            <h5
                              className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                              style={{ color: isFullSidebar ? '#a7f3d0' : tpl.primary }}
                            >
                              <Sparkles className="w-3.5 h-3.5" /> Top Skills &amp; Expertise
                            </h5>
                            <ul className="space-y-1">
                              {(activeExec.topSkills || []).map((skill, idx) => (
                                <li key={idx} className={`flex items-start gap-2 text-[11.5px] ${isFullSidebar ? 'text-emerald-50' : 'text-slate-800'}`}>
                                  <span
                                    className="w-4 h-4 rounded-full text-[9px] font-black inline-flex items-center justify-center shrink-0 mt-0.5"
                                    style={{ background: isFullSidebar ? '#34d399' : tpl.primary, color: isFullSidebar ? '#064e3b' : '#fff' }}
                                  >
                                    ✓
                                  </span>
                                  <span>{skill}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="space-y-2">
                            <h5
                              className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                              style={{ color: isFullSidebar ? '#a7f3d0' : tpl.primary }}
                            >
                              <GraduationCap className="w-3.5 h-3.5" /> Education
                            </h5>
                            {(activeExec.education || []).map((ed, idx) => (
                              <div key={idx} className="flex items-start gap-2.5">
                                <div
                                  className="min-w-[38px] h-9 rounded-lg font-black text-[10px] flex items-center justify-center px-1"
                                  style={{ background: isFullSidebar ? 'rgba(255,255,255,0.14)' : tpl.softBg, color: isFullSidebar ? '#fff' : tpl.primary }}
                                >
                                  {ed.badge}
                                </div>
                                <div className="text-[11px]">
                                  <p className={`font-black ${isFullSidebar ? 'text-white' : 'text-slate-900'}`}>{ed.institution}</p>
                                  <p className={isFullSidebar ? 'text-emerald-100' : 'text-slate-700'}>{ed.degree}</p>
                                  <p className={`text-[10.5px] ${isFullSidebar ? 'text-emerald-200' : 'text-slate-500'}`}>{ed.detail}</p>
                                </div>
                              </div>
                            ))}
                          </div>

                          {activeExec.companies && activeExec.companies.length > 0 && (
                            <div className="space-y-2">
                              <h5
                                className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                                style={{ color: isFullSidebar ? '#a7f3d0' : tpl.primary }}
                              >
                                <Briefcase className="w-3.5 h-3.5" /> Companies
                              </h5>
                              {activeExec.companies.map((co, idx) => (
                                <div key={idx} className="flex items-center gap-2.5">
                                  <div
                                    className="min-w-[36px] h-8 rounded-lg border font-black text-[10px] flex items-center justify-center px-1"
                                    style={{
                                      background: isFullSidebar ? 'rgba(255,255,255,0.14)' : tpl.softBg,
                                      borderColor: isFullSidebar ? 'rgba(255,255,255,0.2)' : '#e2e8f0',
                                      color: isFullSidebar ? '#fff' : tpl.primary,
                                    }}
                                  >
                                    {co.badge}
                                  </div>
                                  <div className="text-[11px]">
                                    <p className={`font-black leading-tight ${isFullSidebar ? 'text-white' : 'text-slate-900'}`}>{co.name}</p>
                                    <p className={`text-[10px] ${isFullSidebar ? 'text-emerald-200' : 'text-slate-500'}`}>{co.subtitle}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div
                            className="rounded-xl p-3 space-y-1"
                            style={{ background: isFullSidebar ? 'rgba(255,255,255,0.12)' : tpl.softBg }}
                          >
                            <h5
                              className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1"
                              style={{ color: isFullSidebar ? '#a7f3d0' : tpl.primary }}
                            >
                              <Star className="w-3.5 h-3.5" /> Profile Overview
                            </h5>
                            <p className={`text-[11px] leading-relaxed ${isFullSidebar ? 'text-emerald-50' : 'text-slate-700'}`}>
                              {activeExec.profileOverview}
                            </p>
                          </div>
                        </div>
                      );

                      const expEl = (
                        <div className={`${isSingleCol ? 'md:col-span-12' : 'md:col-span-8'} p-4 sm:p-5 space-y-3`}>
                          <h5
                            className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                            style={{ color: tpl.primary }}
                          >
                            <Briefcase className="w-3.5 h-3.5" /> Professional Experience (
                            {(activeExec.experience || []).length})
                          </h5>
                          <div className="divide-y divide-slate-200">
                            {(activeExec.experience || []).map((ex, idx) => (
                              <div key={idx} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                <div className="sm:col-span-3 text-[11px]">
                                  <p className="font-bold" style={{ color: tpl.primary }}>{ex.period}</p>
                                  <p className="text-slate-500 text-[10.5px]">({ex.duration})</p>
                                </div>
                                <div className="sm:col-span-9 flex items-start gap-2.5">
                                  <div
                                    className="w-8 h-8 rounded-lg border border-slate-200 font-black text-[10px] flex items-center justify-center shrink-0"
                                    style={{ background: tpl.softBg, color: tpl.primary }}
                                  >
                                    {getInitials(ex.company)}
                                  </div>
                                  <div className="space-y-1 text-xs">
                                    <p className="font-black text-slate-900">{ex.title}</p>
                                    <p className="text-[11px] text-slate-600">
                                      {ex.company} • {ex.employmentType} • {ex.location}
                                    </p>
                                    <ul className="space-y-0.5 text-[11px] text-slate-700">
                                      {(ex.bullets || []).map((b, bIdx) => (
                                        <li key={bIdx}>• {b}</li>
                                      ))}
                                    </ul>
                                    {parseHighlightedSkills(ex.skillsTag).length > 0 && (
                                      <div className="flex flex-wrap gap-1.5 pt-1">
                                        {parseHighlightedSkills(ex.skillsTag).map((sk, sIdx) => (
                                          <span
                                            key={sIdx}
                                            className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border"
                                            style={{
                                              background: tpl.softBg,
                                              borderColor: `${tpl.primary}33`,
                                              color: tpl.primary,
                                            }}
                                          >
                                            {sk}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );

                      return (
                        <div className="rounded-2xl overflow-hidden border border-slate-300 shadow-lg bg-white">
                          {!isFullSidebar && (
                            <div
                              className="text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                              style={{ background: tpl.gradient }}
                            >
                              <div className="flex items-center gap-4">
                                {photoDataUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={photoDataUrl}
                                    alt={fullName}
                                    className={`w-20 h-20 ${tpl.layout === 'teal-cards' ? 'rounded-2xl' : 'rounded-full'} object-cover border-4 border-white shadow-md shrink-0`}
                                  />
                                ) : (
                                  <div
                                    className={`w-20 h-20 ${tpl.layout === 'teal-cards' ? 'rounded-2xl' : 'rounded-full'} bg-white/15 border-4 border-white text-white font-black text-2xl flex items-center justify-center shrink-0`}
                                  >
                                    {getInitials(fullName)}
                                  </div>
                                )}
                                <div>
                                  <h4 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-1.5">
                                    <span>{fullName}</span>
                                    <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: tpl.accentText }} />
                                  </h4>
                                  <p className="text-xs sm:text-sm font-semibold opacity-90">
                                    {activeExec.headline}
                                  </p>
                                  <p className="text-[11px] mt-1" style={{ color: tpl.accentText }}>
                                    {activeExec.currentOrg} • {location}
                                  </p>
                                  <p className="text-[11px] opacity-85">
                                    {formattedDisplayPhone || phone} • {email}
                                  </p>
                                </div>
                              </div>

                              <div className="bg-white/10 border border-white/20 rounded-xl p-3 min-w-[210px]">
                                <p className="text-[10px] font-black tracking-wider uppercase mb-1.5" style={{ color: tpl.accentText }}>
                                  Current Role
                                </p>
                                <div className="flex items-center gap-2.5">
                                  <div
                                    className="w-10 h-10 rounded-lg bg-white font-black text-xs flex items-center justify-center shrink-0"
                                    style={{ color: tpl.primary }}
                                  >
                                    {getInitials(activeExec.currentOrg || 'CO')}
                                  </div>
                                  <div className="text-xs">
                                    <p className="font-black text-white leading-tight">
                                      {activeExec.currentRoleTitle}
                                    </p>
                                    <p className="text-[11px] opacity-90">{activeExec.currentOrg}</p>
                                    <p className="text-[10px]" style={{ color: tpl.accentText }}>{activeExec.currentPeriod}</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-12">
                            {isInverted ? (
                              <>
                                {expEl}
                                {sidebarEl}
                              </>
                            ) : (
                              <>
                                {sidebarEl}
                                {expEl}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="rounded-2xl overflow-hidden border border-slate-300 shadow-sm bg-white">
                      <div className="bg-[#0b2c54] text-white px-5 py-4">
                        <h4 className="font-black text-base">{fullName}</h4>
                        <p className="text-[11px] text-sky-200 mt-0.5">
                          {location} • {phone} • {email}
                        </p>
                      </div>
                      <div className="p-4 max-h-80 overflow-y-auto space-y-2">
                        {renderColouredMarkdown(
                          activeDoc === 'RESUME'
                            ? bundle.resumeMarkdown
                            : activeDoc === 'PITCH'
                              ? bundle.coverPitch
                              : bundle.cvMarkdown
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={downloadingType !== ''}
                      onClick={async () => {
                        setDownloadingType('pdf');
                        try {
                          const tplId = activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate;
                          const tpl = TEMPLATE_META[tplId] || TEMPLATE_META['navy-executive'];
                          await downloadResumePdf({
                            fullName,
                            email,
                            phone: formattedDisplayPhone || phone,
                            location,
                            primaryHex: tpl.primary,
                            filePrefix: activeDoc === 'GENERAL' ? 'Generalist_Resume' : activeDoc === 'EXECUTIVE' ? 'Tailored_Resume' : activeDoc,
                            exec:
                              activeDoc === 'GENERAL'
                                ? bundle.generalProfile
                                : activeDoc === 'EXECUTIVE'
                                  ? bundle.executiveProfile
                                  : undefined,
                            fallbackMarkdown:
                              activeDoc === 'GENERAL'
                                ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                                : activeDoc === 'RESUME'
                                  ? bundle.resumeMarkdown
                                  : activeDoc === 'PITCH'
                                    ? bundle.coverPitch
                                    : bundle.cvMarkdown,
                          });
                        } finally {
                          setDownloadingType('');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer shadow disabled:opacity-60"
                    >
                      {downloadingType === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Download PDF (.pdf)</span>
                    </button>
                    <button
                      type="button"
                      disabled={downloadingType !== ''}
                      onClick={async () => {
                        setDownloadingType('docx');
                        try {
                          const tplId = activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate;
                          const tpl = TEMPLATE_META[tplId] || TEMPLATE_META['navy-executive'];
                          await downloadResumeDocx({
                            fullName,
                            email,
                            phone: formattedDisplayPhone || phone,
                            location,
                            primaryHex: tpl.primary,
                            filePrefix: activeDoc === 'GENERAL' ? 'Generalist_Resume' : activeDoc === 'EXECUTIVE' ? 'Tailored_Resume' : activeDoc,
                            exec:
                              activeDoc === 'GENERAL'
                                ? bundle.generalProfile
                                : activeDoc === 'EXECUTIVE'
                                  ? bundle.executiveProfile
                                  : undefined,
                            fallbackMarkdown:
                              activeDoc === 'GENERAL'
                                ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                                : activeDoc === 'RESUME'
                                  ? bundle.resumeMarkdown
                                  : activeDoc === 'PITCH'
                                    ? bundle.coverPitch
                                    : bundle.cvMarkdown,
                          });
                        } finally {
                          setDownloadingType('');
                        }
                      }}
                      className="inline-flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer shadow disabled:opacity-60"
                    >
                      {downloadingType === 'docx' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Download Word (.docx)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openExecutivePdfPrint({
                          fullName,
                          email,
                          phone: formattedDisplayPhone || phone,
                          location,
                          photoDataUrl,
                          templateId: activeDoc === 'GENERAL' ? generalTemplate : selectedTemplate,
                          exec:
                            activeDoc === 'GENERAL'
                              ? bundle.generalProfile
                              : activeDoc === 'EXECUTIVE'
                                ? bundle.executiveProfile
                                : undefined,
                          fallbackTitle:
                            activeDoc === 'GENERAL'
                              ? 'Universal Generalist Resume'
                              : activeDoc === 'RESUME'
                                ? 'Resume'
                                : 'Curriculum Vitae',
                          fallbackMarkdown:
                            activeDoc === 'GENERAL'
                              ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                              : activeDoc === 'RESUME'
                                ? bundle.resumeMarkdown
                                : activeDoc === 'PITCH'
                                  ? bundle.coverPitch
                                  : bundle.cvMarkdown,
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-gradient-to-r from-[#0b2c54] to-emerald-600 hover:from-[#08203f] hover:to-emerald-700 text-white text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer shadow"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Visual PDF</span>
                    </button>
                    {activeDoc !== 'GENERAL' && bundle.generalProfile && (
                      <button
                        type="button"
                        onClick={() => setActiveDoc('GENERAL')}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-4 py-2.5 rounded-xl cursor-pointer shadow"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Next: General Resume (Apply Anywhere) →</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const txt =
                          activeDoc === 'GENERAL'
                            ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                            : activeDoc === 'RESUME'
                              ? bundle.resumeMarkdown
                              : activeDoc === 'PITCH'
                                ? bundle.coverPitch
                                : bundle.cvMarkdown;
                        navigator.clipboard.writeText(txt);
                        setCopiedDoc(activeDoc);
                        setTimeout(() => setCopiedDoc(''), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedDoc === activeDoc ? 'Copied!' : 'Copy Text'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const txt =
                          activeDoc === 'GENERAL'
                            ? bundle.generalResumeMarkdown || bundle.resumeMarkdown
                            : activeDoc === 'RESUME'
                              ? bundle.resumeMarkdown
                              : activeDoc === 'PITCH'
                                ? bundle.coverPitch
                                : bundle.cvMarkdown;
                        const blob = new Blob([txt], { type: 'text/markdown;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${fullName.replace(/\s+/g, '_') || 'Candidate'}_${activeDoc}.md`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Markdown</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
