'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Megaphone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface SavedSocialGroup {
  id: string;
  name: string;
  url: string;
  category: 'contest' | 'teachers_cbc' | 'side_hustles' | 'promoters';
  policyNote: string;
  lastPostedAt?: string;
  postsCount: number;
}

interface PostTemplate {
  id: string;
  category: 'contest' | 'teachers_cbc' | 'side_hustles' | 'promoters';
  title: string;
  policyTip: string;
  mainPost: string;
  firstCommentLink: string;
}

const CREATIVE_POSTS: PostTemplate[] = [
  {
    id: 'contest-parents',
    category: 'contest',
    title: '🏆 National CBC Contest — Parents & Motivation Angle',
    policyTip: 'Best for Kenyan Parents & School PTA Groups. Value-first, inspiring tone.',
    mainPost: `Parents, here is a great way to keep our learners sharp and rewarded this term! 📚🏆

The Kenya National CBC Academic Contest (Primary Grades 1–6, Junior Grades 6–9 & Senior Grades 10–12) is currently registering its First 100 Founding Students.

What makes it worth joining:
✅ Every learner in the First 100 receives a FREE Revision Prep Pack & an Official National Ranking Certificate
🥇 1st Place: Brand New Laptop + KSh 20,000 School Fees + Full Uniform
🥈 2nd Place: KSh 10,000 + Uniform
🥉 3rd Place: KSh 5,000 + Uniform

Entry is KSh 500 per subject test, and if parents/teachers register 5 learners together, the 6th learner enters FREE!
Drop "CONTEST" in the comments or check the first comment for the official registration portal.`,
    firstCommentLink: 'Official National Contest Registration Portal: https://www.cbcmaterials.shop/contest',
  },
  {
    id: 'contest-teachers',
    category: 'contest',
    title: '🏫 National Contest — Teachers & Class Group 5+1 Offer',
    policyTip: 'Best for Kenyan Teachers, JSS & Headteacher Groups.',
    mainPost: `Fellow Kenyan educators — are you looking for an authentic, high-motivation national assessment to benchmark your top learners in Primary (1–6), JSS (6–9), or Senior School (10–12)?

The National CBC Contest is now open for the First 100 Founding Students:
• 2-Hour, 100-Mark KNEC-style subject assessments
• Official branded Participation & National Ranking Certificates for learners
• Top prizes: Brand New Laptop + KSh 20,000 School Fees + Uniforms
• Special School/Teacher Offer: Register 5 students and the 6th student enters FREE!

Registration link is in the first comment below so we keep the group clean.`,
    firstCommentLink: 'Register learners here (Primary, Junior & Senior): https://www.cbcmaterials.shop/contest',
  },
  {
    id: 'contest-weekly',
    category: 'contest',
    title: '🌙 Friday Night Weekly CBC Test (KSh 50 Low-Barrier Entry)',
    policyTip: 'Great for Student & Youth Study Groups — super low KSh 50 entry converts fast.',
    mainPost: `Quick Friday Night Academic Challenge for Kenyan learners (Grades 6–9)! 🌙✍️

Instead of scrolling all evening, test your mastery in Maths, English, Kiswahili, or Integrated Science in our Weekly Friday Night Challenge:
• Entry is just KSh 50
• 1st Place wins a KSh 1,500 Shopping Voucher
• Top Referrer wins KSh 1,000!

Comment "READY" or check the first comment for the link.`,
    firstCommentLink: 'Join Friday Night Test (KSh 50): https://www.cbcmaterials.shop/weekly-challenge',
  },
  {
    id: 'cbc-kjsea',
    category: 'teachers_cbc',
    title: '📘 Majibu ya KJSEA, KEYA & KPSEA Marking Schemes (Swahili + English)',
    policyTip: 'Matches #1 Kenyan Google & Facebook search demand ("Majibu ya KJSEA").',
    mainPost: `Walimu na wazazi wa CBC (PP1–Grade 12) 👋📚

Kama unatafuta Mitihani ya KJSEA, KPSEA, KEYA (Grade 3) pamoja na Majibu ya KJSEA (Official Marking Schemes), Schemes of Work za 2026 (Term 1, 2 & 3), na Lesson Plans zilizo tayari kwa Word (.DOCX) na PDF — vyote vimepangwa kulingana na mtaala wa KICD.

Kila faili ni KSh 50 tu na unapata papo hapo. Kiungo rasmi kiko kwenye maoni ya kwanza (first comment).`,
    firstCommentLink: 'Pakua Majibu ya KJSEA, KPSEA & 2026 Schemes hapa: https://www.cbcmaterials.shop/topics/knec-examinations',
  },
  {
    id: 'cbc-schemes',
    category: 'teachers_cbc',
    title: '📋 2026 KICD Rationalized Schemes of Work (Editable Word + PDF)',
    policyTip: 'Best for Kenyan CBC Teachers, TSC & JSS Groups.',
    mainPost: `Saving Kenyan teachers hours of late-night typing this term! ⏱️📘

All 2026 KICD Rationalized Schemes of Work (Term 1, Term 2 & Term 3), 1:1 synchronized Lesson Plans, and Records of Work Covered (PP1 through Grade 12 Senior School) are available in Editable Microsoft Word (.DOCX) + Print PDF.

Every scheme cites exact KICD Orange Book pages (KLB, Mentor, Oxford, Moran, Longhorn) in the official 10-column TSC format for KSh 50. Link in the first comment!`,
    firstCommentLink: 'Download 2026 Editable Schemes & Lesson Plans: https://www.cbcmaterials.shop/topics/schemes-of-work',
  },
  {
    id: 'cbc-tutors',
    category: 'teachers_cbc',
    title: '👩‍🏫 Holiday Tutors & Teaching Gigs Across All 47 Counties',
    policyTip: 'Great for Parents looking for holiday tuition AND teachers looking for extra income.',
    mainPost: `Are you a parent looking for a verified home or online CBC tutor (PP1–Grade 12), OR a qualified Kenyan teacher looking for holiday/weekend tuition gigs in your county? 🇰🇪🎓

We match parents with vetted subject tutors across Nairobi, Kiambu, Mombasa, Nakuru, Kisumu, Eldoret, Kakamega, Thika & all 47 counties. Link in the first comment to book a tutor or join the teacher queue!`,
    firstCommentLink: 'Book a CBC Tutor / Register as a Teacher: https://www.cbcmaterials.shop/tutors-kenya',
  },
  {
    id: 'hustle-cv-free',
    category: 'side_hustles',
    title: '✨ FREE 24H Offer — AI Job-Link Executive CV & Resume Maker',
    policyTip: 'Highest viral share rate in Kenyan Job Seekers, Graduates & Side Hustles groups!',
    mainPost: `Job seekers & freelancers in Kenya — don't miss this 24-hour FREE window! 🚀📄

Most people get rejected by ATS systems because they send the same plain CV to every job. Today (for 24 hours only, normally KSh 1,500), you can paste ANY job link (Kenya or remote abroad) and instantly download:
1. A tailored Coloured Executive Resume (PDF + Editable Word .docx)
2. A Universal Generalist Resume you can use on any website
3. Full ATS CV & Cover Pitch

Completely FREE for the next 24 hours — link is in the first comment. Share with a friend who is job hunting!`,
    firstCommentLink: 'Generate Your Free Executive CV & Resume (24H Offer): https://www.cbcmaterials.shop/cv-generator-kenya',
  },
  {
    id: 'hustle-interview-free',
    category: 'side_hustles',
    title: '🎙️ FREE 24H Offer — Live Interview Helper & Chrome Extension',
    policyTip: 'Best for Remote Jobs, Online Writing, Virtual Assistant & Tech Groups.',
    mainPost: `Have an upcoming online job interview and get nervous structuring your answers? 🎙️💼

For the next 24 hours, our LIVE INTERVIEW HELPER is completely FREE to try! It listens to practice interview questions via your mic, drafts crisp spoken-ready STAR answers, gives smart follow-up questions to ask the interviewer, and even includes a downloadable Chrome Extension.

Check the first comment to try it free today!`,
    firstCommentLink: 'Try LIVE INTERVIEW HELPER Free (24H Offer): https://www.cbcmaterials.shop',
  },
  {
    id: 'hustle-remote-hub',
    category: 'side_hustles',
    title: '💻 48 Remote AI Training & Side Hustle Platforms Paying in USD',
    policyTip: 'Best for Kenyan Side Hustles, Campus Students & Online Work Groups.',
    mainPost: `Looking for legit remote AI training, RLHF evaluation, and online side-hustle platforms accessible from Kenya? 🌍💻

We compiled a clean directory of 48 remote AI training companies (including Outlier, Mercor, Micro1, Mindrift, Welocalize, Sama & more) plus an AI Job-Link CV Maker (FREE for 24 hours today!) to help you tailor your resume before applying.

Link in the first comment below!`,
    firstCommentLink: 'Explore Remote Side Hustles + Free 24H CV Maker: https://www.cbcmaterials.shop',
  },
  {
    id: 'promoter-recruit',
    category: 'promoters',
    title: '🤝 Earn 30% Direct M-Pesa Commission Promoting CBCMaterials',
    policyTip: 'Best for Campus Hustlers, Teachers & WhatsApp Status Influencers.',
    mainPost: `Want to earn extra income straight to your M-Pesa from your phone? 📱💰

We are onboarding Kenyan promoters (teachers, campus students & active WhatsApp/Facebook group admins) to share CBCMaterials.shop (CBC Schemes, KJSEA Exams, Tutors, National Contests & AI CV Maker).

✅ You get your own unique referral link
✅ Earn 30% direct M-Pesa commission on EVERY customer who buys through your link!

Comment "PROMOTER" or DM us on WhatsApp (0728595160) to get your unique 30% link today.`,
    firstCommentLink: 'WhatsApp 0728595160 or visit https://www.cbcmaterials.shop to join as a 30% Promoter!',
  },
];

const CATEGORY_LABELS: Record<PostTemplate['category'], string> = {
  contest: '🏆 National Contests',
  teachers_cbc: '📚 Teachers & CBC / KJSEA',
  side_hustles: '💼 Side Hustles & Free 24H Tools',
  promoters: '🤝 30% Promoters',
};

export default function AdminSocialCampaignHub({ password }: { password: string }) {
  const [open, setOpen] = useState(false);
  const [activeCat, setActiveCat] = useState<PostTemplate['category']>('contest');
  const [groups, setGroups] = useState<SavedSocialGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  // Add group form
  const [groupName, setGroupName] = useState('');
  const [groupUrl, setGroupUrl] = useState('');
  const [groupPolicy, setGroupPolicy] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);

  const loadGroups = async () => {
    if (!password) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/social-campaigns', {
        headers: { 'x-admin-password': password },
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setGroups(data.groups || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && password) {
      const t = setTimeout(() => void loadGroups(), 0);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, password]);

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !groupUrl.trim()) return;
    setSavingGroup(true);
    try {
      const res = await fetch('/api/admin/social-campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({
          action: 'add_group',
          name: groupName.trim(),
          url: groupUrl.trim(),
          category: activeCat,
          policyNote: groupPolicy.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setGroups(data.groups || []);
        setGroupName('');
        setGroupUrl('');
        setGroupPolicy('');
      }
    } finally {
      setSavingGroup(false);
    }
  };

  const handleMarkPosted = async (id: string) => {
    const res = await fetch('/api/admin/social-campaigns', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': password,
      },
      body: JSON.stringify({ action: 'mark_posted', id }),
    });
    const data = await res.json();
    if (res.ok && data?.ok) setGroups(data.groups || []);
  };

  const handleDeleteGroup = async (id: string) => {
    const res = await fetch('/api/admin/social-campaigns', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': password,
      },
      body: JSON.stringify({ action: 'delete_group', id }),
    });
    const data = await res.json();
    if (res.ok && data?.ok) setGroups(data.groups || []);
  };

  const copyText = (txt: string, key: string) => {
    navigator.clipboard.writeText(txt);
    setCopiedId(key);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const postedTodayCount = groups.filter(
    (g) => g.lastPostedAt && g.lastPostedAt.startsWith(todayPrefix)
  ).length;
  const visiblePosts = CREATIVE_POSTS.filter((p) => p.category === activeCat);
  const visibleGroups = groups.filter((g) => g.category === activeCat);

  return (
    <section className="bg-white border-2 border-indigo-200 rounded-2xl shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-5 py-4 bg-gradient-to-r from-[#0b2c54] via-indigo-900 to-emerald-900 text-white flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <Megaphone className="w-5 h-5 text-amber-300 shrink-0" />
          <div>
            <h2 className="font-black text-sm sm:text-base">
              Facebook &amp; Social Groups Campaign Hub (Policy-Safe Posts + Group Tracker)
            </h2>
            <p className="text-[11px] text-sky-200">
              10 creative, policy-friendly Kenyan posts (National Contest, CBC/KJSEA, Free 24H CV/Interview &amp; Promoters) + safe daily posting tracker.
            </p>
          </div>
        </div>
        <span className="bg-amber-300 text-slate-950 font-black text-xs px-3 py-1.5 rounded-xl">
          {open ? 'Hide Campaign Hub ▲' : 'Open Campaign Hub ▼'}
        </span>
      </button>

      {open && (
        <div className="p-5 space-y-5">
          {/* Safety & Daily Pace Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                <strong>Account-Safe Posting Pace:</strong> Post manually to <strong>5–10 groups per day</strong> using different templates below, and put links in the <strong>first comment</strong> for strict groups so Facebook never restricts your account.
              </span>
            </div>
            <span className="font-black bg-white border border-emerald-300 px-2.5 py-1 rounded-lg">
              Posted Today: {postedTodayCount} / 10 Safe Target
            </span>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CATEGORY_LABELS) as Array<PostTemplate['category']>).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition ${
                  activeCat === cat
                    ? 'bg-[#0b2c54] text-white shadow'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          {/* Ready-to-Post Creative Policy-Friendly Templates */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Ready-to-Post Creative Messages ({visiblePosts.length})
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {visiblePosts.map((post) => (
                <div
                  key={post.id}
                  className="border border-slate-200 rounded-2xl p-4 bg-slate-50 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <p className="font-black text-sm text-slate-900">{post.title}</p>
                    <p className="text-[11px] font-semibold text-indigo-700">{post.policyTip}</p>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white border border-slate-200 rounded-xl p-3 leading-relaxed">
                      {post.mainPost}
                    </pre>
                    <div className="text-[11px] bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 text-amber-950">
                      <strong>1st Comment Link:</strong> {post.firstCommentLink}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyText(post.mainPost, `post_${post.id}`)}
                      className="inline-flex items-center gap-1.5 bg-[#0b2c54] hover:bg-slate-900 text-white text-xs font-black px-3 py-2 rounded-xl cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === `post_${post.id}` ? 'Post Copied!' : 'Copy Main Post'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(post.firstCommentLink, `cmt_${post.id}`)}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-3 py-2 rounded-xl cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === `cmt_${post.id}` ? 'Link Copied!' : 'Copy 1st Comment Link'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Saved Kenyan Facebook Groups Directory & Tracker */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                Your Saved Facebook Groups ({visibleGroups.length} in this category • {groups.length} total)
              </h3>
              <button
                type="button"
                onClick={() => void loadGroups()}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0b2c54] hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <form onSubmit={handleAddGroup} className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <input
                type="text"
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group Name (e.g. Kenyan CBC Teachers Hub)"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                required
                value={groupUrl}
                onChange={(e) => setGroupUrl(e.target.value)}
                placeholder="Facebook Group URL (https://facebook.com/groups/...)"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={groupPolicy}
                onChange={(e) => setGroupPolicy(e.target.value)}
                placeholder="Group Policy Note (e.g. Link in 1st comment only)"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={savingGroup}
                className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-3 py-2 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{savingGroup ? 'Saving...' : 'Save Group'}</span>
              </button>
            </form>

            {visibleGroups.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                No groups saved under {CATEGORY_LABELS[activeCat]} yet. Paste any Facebook group URL you have joined above to track your daily posts safely.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {visibleGroups.map((g) => {
                  const postedToday = Boolean(g.lastPostedAt && g.lastPostedAt.startsWith(todayPrefix));
                  return (
                    <div
                      key={g.id}
                      className="border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-white"
                    >
                      <div>
                        <p className="font-black text-slate-900">{g.name}</p>
                        <p className="text-[11px] text-slate-600">{g.policyNote}</p>
                        <p className="text-[10.5px] text-slate-500 mt-0.5">
                          Posts logged: <strong>{g.postsCount}</strong>
                          {g.lastPostedAt ? ` • Last posted: ${new Date(g.lastPostedAt).toLocaleString()}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={g.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-sky-600 hover:bg-sky-700 text-white font-black text-[11px] px-2.5 py-1.5 rounded-lg"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open Group</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleMarkPosted(g.id)}
                          className={`inline-flex items-center gap-1 font-black text-[11px] px-2.5 py-1.5 rounded-lg cursor-pointer ${
                            postedToday
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-800 hover:bg-slate-900 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{postedToday ? 'Posted Today ✓' : 'Mark Posted'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteGroup(g.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="Delete group"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
