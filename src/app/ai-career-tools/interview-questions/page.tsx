import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Mic, Sparkles } from 'lucide-react';
import InterviewCoachButton from '@/components/InterviewCoachButton';
import CvResumeGeneratorButton from '@/components/CvResumeGeneratorButton';
import AffiliatePartnersStrip from '@/components/AffiliatePartnersStrip';
import SiteFooter from '@/components/SiteFooter';
import { SITE_URL } from '@/lib/seo-catalog';

export const metadata: Metadata = {
  title: 'Top 20 Job Interview Questions & STAR Answers (USA, UK & Canada 2026) | Free Practice Guide',
  description:
    'Master the 20 most asked job interview questions in the USA, UK, and Canada with spoken-ready STAR-method sample answers, quick cues, and our real-time AI Live Interview Helper.',
  keywords: [
    'top 20 job interview questions and answers USA UK Canada',
    'STAR method interview answers examples',
    'tell me about yourself best answer',
    'greatest weakness interview answer',
    'salary expectation interview answer',
    'behavioral interview questions and answers',
  ],
  alternates: {
    canonical: `${SITE_URL}/ai-career-tools/interview-questions`,
  },
};

const TOP_INTERVIEW_QA: Array<{ q: string; category: string; answer: string; tip: string }> = [
  {
    category: 'Opening',
    q: '1. Tell me about yourself.',
    answer:
      'Use the Present–Past–Future formula: "I am currently a [Role] focused on [Key Skill], where I recently [Quantified Result]. Before that, I built a strong foundation in [Relevant Area] across [Industry]. I am excited about this role because it lets me bring that structured execution directly to your team’s upcoming priorities."',
    tip: 'Keep it 45–60 seconds — never recite your life story.',
  },
  {
    category: 'Motivation',
    q: '2. Why do you want to work for this company?',
    answer:
      'Connect one specific company product, mission, or growth milestone to your exact skill set: "I have followed your expansion in [Area], and my background in [Skill 1] and [Skill 2] aligns directly with the outcomes your team is scaling this year."',
    tip: 'Mention one real detail from their website or recent news.',
  },
  {
    category: 'Strengths',
    q: '3. What is your greatest strength?',
    answer:
      'Pick one role-critical strength and prove it immediately with a number: "My greatest strength is turning messy workflows into repeatable systems. In my last role, I automated weekly reporting and cut turnaround time by 32%."',
    tip: 'Always pair a strength with proof.',
  },
  {
    category: 'Self-Awareness',
    q: '4. What is your biggest weakness?',
    answer:
      'Share a real, non-fatal habit and spend 70% of your answer on the system you built to fix it: "Earlier in my career I over-committed to parallel requests. Now I use milestone scoping and clear weekly priorities, which has kept my delivery rate above 98%."',
    tip: 'Avoid clichés like "I work too hard."',
  },
  {
    category: 'Behavioral (STAR)',
    q: '5. Tell me about a time you handled a difficult stakeholder or conflict.',
    answer:
      'Situation: Two teams disagreed on launch scope. Task: Align both without delaying delivery. Action: Held a 20-minute data review focusing on shared customer metrics and proposed a phased rollout. Result: Shipped on time with full leadership buy-in.',
    tip: 'Stay neutral and respectful — never badmouth former colleagues.',
  },
  {
    category: 'Behavioral (STAR)',
    q: '6. Describe a time you failed or made a mistake.',
    answer:
      'Own the mistake without excuses, explain how you caught and fixed it fast, and share the permanent checklist or safeguard you created so it never happened again.',
    tip: 'Interviewers test accountability and learning speed.',
  },
  {
    category: 'Compensation',
    q: '7. What are your salary expectations?',
    answer:
      '"I am focused on finding the right role where I can deliver strong value. Based on market benchmarks for this scope and my experience, I expect a competitive package—could you share the budgeted range for this position so we ensure alignment?"',
    tip: 'Always ask for their approved range first when possible.',
  },
  {
    category: 'Value Fit',
    q: '8. Why should we hire you over other candidates?',
    answer:
      'Anchor on 3 pillars: exact skills match, high ownership (solving problems without micromanagement), and proven measurable results in a similar environment.',
    tip: 'Summarize in 3 crisp points.',
  },
  {
    category: 'Execution',
    q: '9. How do you handle tight deadlines and competing priorities?',
    answer:
      'Explain your triage system: clarify business impact first, lock must-have deliverables, communicate trade-offs early, and track daily milestones transparently.',
    tip: 'Mention real tools you use (Jira, Asana, Notion, Excel).',
  },
  {
    category: 'Remote Work',
    q: '10. How do you stay productive and communicate effectively while working remotely?',
    answer:
      'Highlight async written updates, clear daily goals, proactive Slack/Teams communication across time zones, and documenting decisions so teammates are never blocked.',
    tip: 'Crucial for US/UK/Canada hybrid and remote roles.',
  },
  {
    category: 'Leadership',
    q: '11. Tell me about a time you took initiative without being asked.',
    answer:
      'Share an example where you spotted a recurring bottleneck, built a lightweight fix or SOP on your own initiative, and measurably saved the team time or money.',
    tip: 'Demonstrates high ownership.',
  },
  {
    category: 'Growth',
    q: '12. Where do you see yourself in 3 to 5 years?',
    answer:
      '"In the next 3–5 years, I want to deepen my impact as a trusted specialist/leader in [Domain], mentor junior teammates, and grow alongside a team solving meaningful problems here."',
    tip: 'Show ambition that fits their career ladder.',
  },
  {
    category: 'Transition',
    q: '13. Why are you leaving your current role?',
    answer:
      'Frame it forward, not backward: "I learned a great deal in my current role, and I am now ready for a larger scope where I can apply my [Skills] to higher-impact challenges."',
    tip: 'Keep it positive and brief.',
  },
  {
    category: 'Problem Solving',
    q: '14. Tell me about a complex problem you solved with limited data.',
    answer:
      'Walk through how you broke the problem into testable assumptions, gathered quick customer or team feedback, ran a small pilot, and iterated based on real metrics.',
    tip: 'Show structured thinking.',
  },
  {
    category: 'Adaptability',
    q: '15. Describe a time priorities changed suddenly mid-project.',
    answer:
      'Explain how you stayed calm, re-aligned stakeholders on what shifted, re-allocated effort cleanly, and delivered the revised target without burning out the team.',
    tip: 'Startups and fast-moving teams love this.',
  },
  {
    category: 'Teamwork',
    q: '16. Tell me about a successful cross-functional project you contributed to.',
    answer:
      'Highlight how you translated technical or operational details clearly for non-technical partners and kept shared milestones visible from kickoff to launch.',
    tip: 'Focus on your specific contribution ("I did X") within the team win.',
  },
  {
    category: 'Feedback',
    q: '17. How do you handle constructive criticism?',
    answer:
      '"I welcome direct feedback early—I listen carefully, ask clarifying questions to make sure I understand the expectation, and immediately apply the adjustment on the next deliverable."',
    tip: 'Give a brief example of feedback that made you better.',
  },
  {
    category: 'First 90 Days',
    q: '18. What would you focus on in your first 30, 60, and 90 days?',
    answer:
      'Days 1–30: Learn systems, meet stakeholders, and understand KPIs. Days 31–60: Deliver 1–2 quick measurable wins. Days 61–90: Own core workflows independently and propose process improvements.',
    tip: 'This answer instantly signals seniority.',
  },
  {
    category: 'Culture',
    q: '19. What kind of management style brings out your best work?',
    answer:
      '"I thrive with clear goals, open communication, and autonomy to execute—paired with regular check-ins so we stay aligned on priorities."',
    tip: 'Signals you are low-maintenance and reliable.',
  },
  {
    category: 'Closing',
    q: '20. Do you have any questions for us?',
    answer:
      'Always ask 2 sharp questions: (1) "What does exceptional performance look like in the first 90 days?" and (2) "What is the biggest bottleneck the team is hoping this hire will help solve first?"',
    tip: 'Never say "No, I have no questions."',
  },
];

export default function GlobalInterviewQuestionsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: TOP_INTERVIEW_QA.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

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
                🇺🇸 USA Resume
              </Link>
              <Link href="/ai-career-tools/uk-cv-builder" className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-bold">
                🇬🇧 UK CV
              </Link>
              <Link href="/ai-career-tools/canada-resume-builder" className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-bold">
                🇨🇦 Canada Resume
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
          <section className="text-center space-y-4 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-black px-3.5 py-1 uppercase tracking-wider">
              <Mic className="w-3.5 h-3.5" />
              USA • UK • CANADA INTERVIEW MASTER GUIDE (2026)
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Top 20 Job Interview Questions &amp; Spoken-Ready STAR Answers
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Study the 20 highest-frequency interview questions asked by US, UK, and Canadian employers — or launch our real-time **LIVE INTERVIEW HELPER** to practice spoken answers tailored to your exact role.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <InterviewCoachButton hero />
              <CvResumeGeneratorButton />
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {TOP_INTERVIEW_QA.map((item, idx) => (
              <article
                key={idx}
                className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300">
                    {item.category}
                  </span>
                  <h2 className="text-sm sm:text-base font-black text-white leading-snug">
                    {item.q}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
                <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Pro Tip: {item.tip}</span>
                </p>
              </article>
            ))}
          </section>

          <AffiliatePartnersStrip dark />

          <section className="rounded-2xl bg-gradient-to-r from-[#0b2c54] to-emerald-900 border border-white/15 p-6 text-center space-y-3">
            <Sparkles className="w-6 h-6 text-amber-300 mx-auto" />
            <h2 className="text-lg font-black">Practice Out Loud With Real-Time AI Feedback</h2>
            <p className="text-xs sm:text-sm text-slate-200 max-w-xl mx-auto">
              Open **LIVE INTERVIEW HELPER** to transcribe spoken interview questions, get instant spoken-ready STAR answers, and download the pinnable Chrome Extension.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <InterviewCoachButton hero />
              <CvResumeGeneratorButton />
            </div>
          </section>
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
