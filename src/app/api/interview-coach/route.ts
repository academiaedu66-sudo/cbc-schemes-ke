import { NextResponse } from 'next/server';
import { resolveGeminiApiKey } from '@/lib/counselling';
import { supabaseAdmin } from '@/lib/supabase';

export const maxDuration = 30;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

interface CoachResponse {
  provider: string;
  question: string;
  directAnswer: string;
  keyPoints: string[];
  star: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  followUpTip: string;
}

function buildSmartFallbackAnswer(
  question: string,
  roleTitle: string,
  companyName: string,
  resumeContext: string,
  intent: string = 'answer',
  transcriptHistory: string = ''
): CoachResponse {
  const q = question.toLowerCase();
  const role = roleTitle || 'this role';
  const company = companyName || 'your organization';
  const hasResume = resumeContext.trim().length > 20;

  if (intent === 'recap') {
    const snippet = transcriptHistory.trim().slice(-400);
    return {
      provider: 'smart-coach-fallback',
      question: 'Live Session Recap',
      directAnswer: snippet
        ? `Session Recap for ${role} (${company}): Key discussion points covered so far include: "${snippet}". Stay focused on linking each upcoming question back to measurable outcomes and your readiness to contribute in the first 90 days.`
        : `Session Recap for ${role} (${company}): Keep your answers structured around impact, clear examples, and how your background solves ${company}'s immediate priorities.`,
      keyPoints: [
        `Target alignment: ${role} at ${company}`,
        'Emphasize measurable results & clear ownership',
        'Ask 1–2 thoughtful questions at the end',
      ],
      star: {
        situation: `Ongoing interview discussion for ${role}.`,
        task: 'Keep messaging consistent, confident, and outcome-driven.',
        action: 'Tie every answer to concrete metrics and team impact.',
        result: 'Leaves a sharp, memorable executive impression.',
      },
      followUpTip: `Closing question: "What are the top priorities you'd want me to focus on in my first 30–90 days?"`,
    };
  }

  if (intent === 'follow_up') {
    return {
      provider: 'smart-coach-fallback',
      question: 'Smart Follow-Up Questions to Ask',
      directAnswer: `Here are 3 high-impact follow-up questions you can ask ${company} right now:\n1. "What does exceptional performance look like in the first 90 days for this ${role}?"\n2. "What is the biggest bottleneck or opportunity the team is tackling this quarter?"\n3. "How does this role collaborate across other departments to drive results?"`,
      keyPoints: [
        'Ask about 90-day success metrics (shows ownership)',
        'Ask about current team bottlenecks (shows problem-solving)',
        'Ask about team culture & feedback cadence',
      ],
      star: {
        situation: 'Great candidates interview the company back.',
        task: 'Demonstrate strategic thinking and genuine interest.',
        action: 'Ask specific, forward-looking questions tied to team goals.',
        result: 'Positions you as a peer-level problem solver rather than a passive applicant.',
      },
      followUpTip: 'Pick 1–2 of the questions above and listen closely to weave their answer into your closing pitch.',
    };
  }

  if (intent === 'shorter') {
    return {
      provider: 'smart-coach-fallback',
      question,
      directAnswer: `In short: I combine hands-on experience in ${role} with structured execution and measurable results. I focus on clarifying goals early, removing bottlenecks, and delivering reliable outcomes—which is exactly what I'd bring to ${company}.`,
      keyPoints: [
        'Keep it under 20 seconds (2 punchy sentences)',
        'State your core value + 1 concrete proof point',
        'Pause confidently after finishing',
      ],
      star: {
        situation: 'Fast-paced interview exchange.',
        task: 'Deliver a crisp, memorable answer without rambling.',
        action: 'Lead with the bottom line, then support with 1 fact.',
        result: 'Keeps the interviewer engaged and invites follow-up.',
      },
      followUpTip: 'If they lean in, offer to share a specific project example.',
    };
  }

  if (/(tell me about yourself|introduce yourself|walk me through your|background)/i.test(q)) {
    return {
      provider: 'smart-coach-fallback',
      question,
      directAnswer: `I am a results-focused professional with progressive experience aligned to ${role}. Over my career, I have combined hands-on execution with cross-functional collaboration—streamlining workflows, solving operational bottlenecks, and delivering measurable outcomes. Most recently, I led key initiatives that improved team delivery efficiency and stakeholder satisfaction. I am excited about ${company} because this role lets me bring that structured execution and adaptability directly to your team's goals.`,
      keyPoints: [
        'Present: Highlight your current role and strongest 2–3 core strengths.',
        'Past: Mention 1 quantified achievement that proves impact.',
        `Future: Connect your skills directly to what ${company} needs right now.`,
      ],
      star: {
        situation: `In my recent work aligned to ${role}, teams needed clearer execution and faster turnaround.`,
        task: 'I was responsible for owning core deliverables, coordinating stakeholders, and maintaining high quality.',
        action: 'I introduced structured tracking, prioritized high-impact tasks, and communicated proactively across teams.',
        result: 'Delivered consistent on-time milestones and measurably improved overall team performance.',
      },
      followUpTip: `Ask back: "What does success in the first 90 days look like for the person stepping into ${role}?"`,
    };
  }

  if (/(weakness|improve|mistake|failed|failure|challenge|difficult|conflict)/i.test(q)) {
    return {
      provider: 'smart-coach-fallback',
      question,
      directAnswer: `A challenge I encountered earlier was taking on too many parallel tasks without pushing back early on scope, which created tight deadlines. I addressed it by adopting structured priority frameworks, breaking projects into transparent milestones, and flagging trade-offs early with stakeholders. Since making that shift, my delivery reliability and team alignment have stayed consistently high—even under tight deadlines.`,
      keyPoints: [
        'Keep the challenge real, specific, and non-fatal to the role.',
        'Spend 70% of your answer on the concrete system you built to fix it.',
        'Close with a measurable positive outcome.',
      ],
      star: {
        situation: 'A high-priority project experienced shifting requirements and compressed timelines.',
        task: 'Needed to protect quality and delivery dates without burning out the team or surprising leadership.',
        action: 'Ran a quick scope-alignment check, documented clear priorities, and instituted brief daily progress updates.',
        result: 'Delivered the core scope on schedule with zero critical defects and stronger stakeholder trust.',
      },
      followUpTip: 'Ask back: "How does the team typically handle shifting priorities or tight deadlines here?"',
    };
  }

  if (/(why should we hire|why this company|why do you want|what makes you|stand out)/i.test(q)) {
    return {
      provider: 'smart-coach-fallback',
      question,
      directAnswer: `Three things make me a strong fit for ${role} at ${company}. First, I bring hands-on experience in the exact core skills this position requires, so I can ramp up quickly. Second, I operate with high ownership—I don't just flag problems, I bring structured solutions and follow through to measurable results. Third, I genuinely align with ${company}'s direction and want to contribute long-term value to the team.`,
      keyPoints: [
        'Anchor on 3 clear reasons (Skills match, Ownership, Culture/Mission fit).',
        hasResume ? 'Tie directly to your recent achievements on your resume.' : 'Mention a real past result with numbers.',
        'Keep the tone confident and collaborative.',
      ],
      star: {
        situation: `Teams hiring for ${role} need someone who can deliver results quickly with minimal hand-holding.`,
        task: 'Bridge strategy and day-to-day execution while keeping quality high.',
        action: 'Combine domain expertise, data-backed decisions, and clear cross-team communication.',
        result: 'Faster ramp-up, fewer bottlenecks, and measurable impact within the first quarter.',
      },
      followUpTip: `Ask back: "What is the biggest bottleneck ${company} is hoping this hire will help solve first?"`,
    };
  }

  if (/(salary|compensation|pay|expectation|rate)/i.test(q)) {
    return {
      provider: 'smart-coach-fallback',
      question,
      directAnswer: `I am flexible and primarily focused on finding the right role where I can deliver strong impact at ${company}. Based on the scope of ${role}, my background, and current market benchmarks for this level, I would expect a competitive package aligned with your band. Could you share the budgeted compensation range for this position so we can make sure we are aligned?`,
      keyPoints: [
        'Stay calm, collaborative, and anchor on market value + role scope.',
        'Invite the interviewer to share their approved range first.',
        'Consider total compensation (base, bonuses, flexibility, growth).',
      ],
      star: {
        situation: 'Compensation alignment ensures long-term mutual fit.',
        task: 'Communicate value professionally without pricing yourself out prematurely.',
        action: 'Reference market benchmarks and politely ask for the role band.',
        result: 'Keeps negotiations constructive and transparent.',
      },
      followUpTip: 'Ask back: "Beyond base pay, how does the team evaluate performance and growth reviews?"',
    };
  }

  return {
    provider: 'smart-coach-fallback',
    question,
    directAnswer: `That is a great question. In my experience aligned to ${role}, I approach this by first clarifying the core objective and success metrics, then breaking the work into clear, actionable steps. For example, in a recent project I identified key bottlenecks, aligned stakeholders around a practical plan, and tracked progress using measurable checkpoints—which improved both speed and quality. I would apply that exact same structured, results-oriented mindset here at ${company}.`,
    keyPoints: [
      'Start with a clear 1-sentence thesis answering the question directly.',
      'Back it up with 1 concrete example (action + measurable result).',
      `Connect the takeaway directly back to ${role} at ${company}.`,
    ],
    star: {
      situation: `A cross-functional initiative required clear direction and reliable execution relevant to "${question.slice(0, 70)}".`,
      task: 'Deliver high-quality outcomes on time while balancing stakeholder expectations.',
      action: 'Diagnosed root causes, organized a step-by-step execution plan, and maintained clear communication.',
      result: 'Achieved measurable improvements in turnaround time, accuracy, and stakeholder satisfaction.',
    },
    followUpTip: `Ask back: "How does your team currently approach this area, and where do you see room for improvement?"`,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (String(body?.action || '') === 'check_subscription') {
      const checkoutId = String(body?.checkoutRequestId || '').trim();
      if (!checkoutId) {
        return NextResponse.json({ paid: false, status: 'MISSING_ID' }, { headers: CORS_HEADERS });
      }
      const { data: order } = await supabaseAdmin
        .from('orders')
        .select('checkout_request_id, status, amount, mpesa_receipt_number')
        .eq('checkout_request_id', checkoutId)
        .maybeSingle();
      const status = String(order?.status || 'PENDING').toUpperCase();
      const paid = status === 'PAID' || status === 'COMPLETED' || status === 'SUCCESS';
      const expiresAt = paid
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : undefined;
      return NextResponse.json(
        { paid, status, receipt: order?.mpesa_receipt_number || undefined, expiresAt },
        { headers: CORS_HEADERS }
      );
    }

    const question = String(body?.question || '').trim();
    const roleTitle = String(body?.roleTitle || '').trim();
    const companyName = String(body?.companyName || '').trim();
    const resumeContext = String(body?.resumeContext || '').trim().slice(0, 3500);
    const intent = String(body?.intent || 'answer').trim().toLowerCase();
    const transcriptHistory = String(body?.transcriptHistory || '').trim().slice(0, 3500);

    if (intent !== 'recap' && intent !== 'follow_up' && (!question || question.length < 3)) {
      return NextResponse.json(
        { error: 'Please speak or type an interview question first.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const effectiveQuestion =
      question || (intent === 'recap' ? 'Summarize our interview session so far' : 'Give me 3 smart follow-up questions to ask');

    const fallback = buildSmartFallbackAnswer(
      effectiveQuestion,
      roleTitle,
      companyName,
      resumeContext,
      intent,
      transcriptHistory
    );
    const apiKey = await resolveGeminiApiKey();
    if (!apiKey) {
      return NextResponse.json({ ok: true, ...fallback }, { headers: CORS_HEADERS });
    }

    const intentInstruction =
      intent === 'recap'
        ? 'Provide a crisp real-time recap of the interview conversation so far and highlight the strongest themes to reinforce.'
        : intent === 'follow_up'
          ? 'Generate 3 sharp, strategic follow-up questions the candidate can ask the interviewer right now based on the role and discussion.'
          : intent === 'shorter'
            ? 'Give an ultra-concise 2-sentence (15-20 second) punchy spoken answer — zero fluff.'
            : intent === 'star'
              ? 'Craft a tight, quantified STAR-method story (Situation, Task, Action, Result) the candidate can speak in 45 seconds.'
              : 'Craft a natural, confident, spoken-ready 3–5 sentence answer the candidate can speak aloud in 45–60 seconds; first-person "I...", crisp, human, zero fluff.';

    const prompt = `You are a sharp, ultra-fast real-time interview copilot.
MODE: ${intent.toUpperCase()} — ${intentInstruction}

LATEST QUESTION / PROMPT:
"${effectiveQuestion}"

RECENT TRANSCRIPT / CONTEXT:
${transcriptHistory || 'N/A'}

CANDIDATE CONTEXT:
- Target Role: ${roleTitle || 'General / Cross-Functional Role'}
- Target Company: ${companyName || 'Hiring Organization'}
- Candidate Background / Resume Notes: ${resumeContext || 'Experienced, adaptable professional ready to deliver measurable results.'}

INSTRUCTIONS:
- Return ONLY valid JSON with keys:
  "directAnswer": (string),
  "keyPoints": (array of 3–4 short scannable cue bullets, max 12 words each),
  "star": { "situation": string, "task": string, "action": string, "result": string },
  "followUpTip": (string, 1 smart follow-up question or coaching tip).`;

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.45,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(15000),
        }
      );

      if (!res.ok) {
        return NextResponse.json({ ok: true, ...fallback }, { headers: CORS_HEADERS });
      }
      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(rawText);
      if (!parsed?.directAnswer) {
        return NextResponse.json({ ok: true, ...fallback }, { headers: CORS_HEADERS });
      }
      return NextResponse.json(
        {
          ok: true,
          provider: 'gemini-2.5-flash',
          question,
          directAnswer: String(parsed.directAnswer),
          keyPoints: Array.isArray(parsed.keyPoints)
            ? parsed.keyPoints.map(String).slice(0, 4)
            : fallback.keyPoints,
          star:
            parsed.star && typeof parsed.star === 'object'
              ? {
                  situation: String(parsed.star.situation || fallback.star.situation),
                  task: String(parsed.star.task || fallback.star.task),
                  action: String(parsed.star.action || fallback.star.action),
                  result: String(parsed.star.result || fallback.star.result),
                }
              : fallback.star,
          followUpTip: String(parsed.followUpTip || fallback.followUpTip),
        },
        { headers: CORS_HEADERS }
      );
    } catch {
      return NextResponse.json({ ok: true, ...fallback }, { headers: CORS_HEADERS });
    }
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate interview answer.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
