'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';

interface SideHustleTarget {
  id: string;
  name: string;
  focus: string;
  url: string;
}

const SIDE_HUSTLE_TARGETS: SideHustleTarget[] = [
  { id: 'invisible-technologies', name: 'Invisible Technologies', focus: 'AI trainer, multilingual specialist, STEM evaluator & operations', url: 'https://www.invisible.co/' },
  { id: 'micro1', name: 'Micro1', focus: 'AI-vetted remote talent, Math/Science/Educators & software RLHF', url: 'https://www.micro1.ai/' },
  { id: 'mercor', name: 'Mercor', focus: 'AI model training contracts for educators, writers & STEM experts', url: 'https://mercor.com/' },
  { id: 'welocalize', name: 'Welocalize', focus: 'Search quality rating, ad evaluation & Swahili/English AI annotation', url: 'https://jobs.welocalize.com/' },
  { id: 'outlier', name: 'Outlier AI', focus: 'RLHF coding, math, education & generalist prompt/response evaluation', url: 'https://outlier.ai/' },
  { id: 'mindrift', name: 'Mindrift (Toloka)', focus: 'AI tutor, domain expert writing & reasoning evaluation', url: 'https://mindrift.ai/' },
  { id: 'dataannotation', name: 'DataAnnotation.tech', focus: 'Bilingual, coding, STEM & creative AI response grading', url: 'https://www.dataannotation.tech/' },
  { id: 'handshake-ai', name: 'Handshake AI', focus: 'Subject matter expert & academic reasoning evaluation', url: 'https://www.aitrainingjobs.it/ai-training-jobs-by-company/handshake-ai/' },
  { id: 'sama', name: 'Sama', focus: 'East Africa computer vision & AI data annotation teams', url: 'https://www.sama.com/' },
  { id: 'cloudfactory', name: 'CloudFactory', focus: 'Managed Kenya remote data labeling & QA workforce', url: 'https://www.cloudfactory.com/' },
  { id: 'remoat', name: 'Remotasks / Scale AI', focus: 'Coding, STEM, multimodal & rubric AI training tasks', url: 'https://www.remotasks.com/' },
  { id: 'appen', name: 'Appen', focus: 'Crowd search evaluation, transcription & Swahili language projects', url: 'https://crowdgen.com/' },
];

type AppStatus = 'NOT_STARTED' | 'TAILORED' | 'APPLIED' | 'ASSESSMENT' | 'ACCEPTED';

export default function AdminSideHustlesPanel({ password }: { password: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [customJobUrl, setCustomJobUrl] = useState('');

  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phone: '',
    location: 'Nairobi, Kenya',
    headline: 'Educator, Curriculum Specialist & Web Developer',
    skills: 'Curriculum Design, Teaching, AI Data Evaluation, Web Development, Research',
    education: '',
    experienceSummary: '',
    baseResumeText: '',
  });

  const [statuses, setStatuses] = useState<Record<string, AppStatus>>({});
  const [generated, setGenerated] = useState<{
    company: string;
    cvMarkdown: string;
    resumeMarkdown: string;
    coverPitch: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'CV' | 'RESUME' | 'PITCH'>('RESUME');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || loaded || !password) return;
    (async () => {
      try {
        const res = await fetch('/api/cv-generator', {
          headers: { 'x-admin-password': password },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.store?.profile) {
          setProfile((prev) => ({ ...prev, ...data.store.profile }));
        }
        if (data?.store?.statuses) {
          setStatuses(data.store.statuses);
        }
        setLoaded(true);
      } catch {
        // ignore
      }
    })();
  }, [isOpen, loaded, password]);

  const saveStore = async (nextStatuses?: Record<string, AppStatus>) => {
    setSaving(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          action: 'save_admin_profile',
          profile,
          statuses: nextStatuses || statuses,
        }),
      });
      if (res.ok) {
        setStatusMsg('Base resume & application statuses saved.');
      } else {
        const err = await res.json();
        setStatusMsg(err.error || 'Failed to save.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResumeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.pdf')) {
      setStatusMsg(
        'PDF selected — please also verify/paste your real name, email, phone & summary below so tailored CVs never use sample template text.'
      );
      return;
    }
    const text = await file.text();
    setProfile((prev) => ({ ...prev, baseResumeText: text.slice(0, 8000) }));
    setStatusMsg(`Loaded ${file.name} into Base Resume.`);
  };

  const handleTailorForTarget = async (target: { id: string; name: string; focus: string; url: string }) => {
    if (!profile.fullName.trim() || !profile.email.trim() || !profile.phone.trim()) {
      setStatusMsg('Enter your real Full Name, Email, and Phone Number first before tailoring.');
      return;
    }
    setBusyId(target.id);
    setStatusMsg('');
    try {
      const res = await fetch('/api/cv-generator', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          action: 'generate',
          jobUrl: target.url,
          companyName: target.name,
          roleTitle: target.focus,
          jobDescription: `Company: ${target.name}. Role Focus: ${target.focus}`,
          profile,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Could not tailor resume.');
        return;
      }
      setGenerated({
        company: target.name,
        cvMarkdown: data.cvMarkdown,
        resumeMarkdown: data.resumeMarkdown,
        coverPitch: data.coverPitch,
      });
      const next = { ...statuses, [target.id]: 'TAILORED' as AppStatus };
      setStatuses(next);
      void saveStore(next);
      setStatusMsg(`Tailored CV + Resume ready for ${target.name}!`);
    } finally {
      setBusyId('');
    }
  };

  const currentOutput =
    generated &&
    (activeTab === 'CV'
      ? generated.cvMarkdown
      : activeTab === 'RESUME'
        ? generated.resumeMarkdown
        : generated.coverPitch);

  return (
    <section className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full px-5 py-4 bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 text-white flex items-center justify-between gap-3 cursor-pointer"
      >
        <div className="flex items-center gap-3 text-left">
          <Briefcase className="w-5 h-5 text-indigo-300 shrink-0" />
          <div>
            <h3 className="font-black text-sm sm:text-base">
              Side Hustles Resume Tailor &amp; Job-Link CV Generator (Admin)
            </h3>
            <p className="text-xs text-indigo-200">
              Upload your base resume, tailor role-specific CV + Resume for any side hustle or job link, and track applications
            </p>
          </div>
        </div>
        {isOpen ? <ChevronUp className="w-5 h-5 shrink-0" /> : <ChevronDown className="w-5 h-5 shrink-0" />}
      </button>

      {isOpen && (
        <div className="p-5 space-y-5 text-slate-900">
          {statusMsg && (
            <div className="bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-semibold px-3.5 py-2.5 rounded-xl">
              {statusMsg}
            </div>
          )}

          {/* Base Resume & Contact Profile */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-black text-xs uppercase tracking-wide text-slate-800">
                1. Base Resume &amp; Real Contact Details (Used for All Tailored Applications)
              </h4>
              <label className="inline-flex items-center gap-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Load .txt / .md Resume</span>
                <input type="file" accept=".txt,.md,.pdf" onChange={handleResumeFile} className="hidden" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="Real Full Name *"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
              <input
                type="email"
                placeholder="Real Email *"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
              <input
                type="tel"
                placeholder="Real Phone *"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Location"
                value={profile.location}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Headline / Role"
                value={profile.headline}
                onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Education"
                value={profile.education}
                onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <input
              type="text"
              placeholder="Skills (comma-separated)"
              value={profile.skills}
              onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
            />
            <textarea
              rows={3}
              placeholder="Paste your Base Resume / Experience text here..."
              value={profile.baseResumeText}
              onChange={(e) => setProfile({ ...profile, baseResumeText: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveStore()}
                className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black px-4 py-2 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Base Resume</span>
              </button>

              <div className="flex-1 flex gap-2 min-w-[240px]">
                <input
                  type="url"
                  value={customJobUrl}
                  onChange={(e) => setCustomJobUrl(e.target.value)}
                  placeholder="Or paste any external job link to tailor free as Admin..."
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
                <button
                  type="button"
                  disabled={!customJobUrl.trim() || Boolean(busyId)}
                  onClick={() =>
                    void handleTailorForTarget({
                      id: 'custom-link',
                      name: 'Custom Job Link',
                      focus: 'Tailored from Job URL',
                      url: customJobUrl.trim(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {busyId === 'custom-link' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Tailor Link</span>
                </button>
              </div>
            </div>
          </div>

          {/* Side Hustle Companies Table */}
          <div className="space-y-2">
            <h4 className="font-black text-xs uppercase tracking-wide text-slate-800">
              2. Tailor Resume &amp; Track Applications for Side Hustles
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SIDE_HUSTLE_TARGETS.map((t) => {
                const st = statuses[t.id] || 'NOT_STARTED';
                return (
                  <div
                    key={t.id}
                    className="border border-slate-200 rounded-xl p-3 flex flex-col justify-between gap-2 bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-xs text-slate-900">{t.name}</span>
                        <select
                          value={st}
                          onChange={(e) => {
                            const next = { ...statuses, [t.id]: e.target.value as AppStatus };
                            setStatuses(next);
                            void saveStore(next);
                          }}
                          className="text-[11px] font-bold border border-slate-200 rounded-lg px-2 py-1 bg-slate-50"
                        >
                          <option value="NOT_STARTED">Not Started</option>
                          <option value="TAILORED">Resume Tailored</option>
                          <option value="APPLIED">Applied</option>
                          <option value="ASSESSMENT">Assessment</option>
                          <option value="ACCEPTED">Accepted</option>
                        </select>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">{t.focus}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => void handleTailorForTarget(t)}
                        className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black px-3 py-1.5 rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {busyId === t.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>Tailor CV &amp; Resume</span>
                      </button>
                      <a
                        href={t.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        <span>Open Portal</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {generated && currentOutput && (
            <div className="border border-indigo-200 rounded-xl p-4 bg-indigo-50/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-black text-xs text-indigo-950">
                  Generated for {generated.company}
                </h4>
                <div className="flex gap-1.5">
                  {(['RESUME', 'CV', 'PITCH'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer ${
                        activeTab === tab ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs bg-white border border-slate-200 rounded-xl p-3.5 max-h-72 overflow-y-auto">
                {currentOutput}
              </pre>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(currentOutput);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([currentOutput], { type: 'text/markdown;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${generated.company.replace(/\s+/g, '_')}_${activeTab}.md`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
