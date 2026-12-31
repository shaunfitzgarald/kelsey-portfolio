import type { FormationName } from '../content/profile';
import { profile, tools } from '../content/profile';

/**
 * Prepared answers, used only when the AI service cannot be reached.
 * The first entry with the most keyword hits wins.
 */
interface Prepared { words: RegExp; picture: FormationName; text: string; times?: boolean }

const PREPARED: Prepared[] = [
  { words: /\b(meet\w*|schedul\w*|book\w*|calendar|availab\w*|interview|appointment|times?|chat with|talk to)\b/gi, picture: 'calendar', times: true, text: 'You can book 30 minutes with Kelsey right here. Choose a time and add your details.' },
  { words: /\b(cape town|south africa|africa\w*|bridging gaps|intern\w*|students?|start\w*|early)\b/gi, picture: 'mountain', text: 'Kelsey started her career in Cape Town. She led East Africa sales at African Impact from 2015, then moved to Bridging Gaps in 2017, where she owned the full journey for 25+ international interns a year. She kept a 9.5/10 rating on GoOverseas and similar platforms and built partnerships with 50+ local organizations.' },
  { words: /\b(renew\w*|retention|retain\w*|studentcrowd|arr|92|churn|keep\w*|clients?|enterprise|saas|account manage\w*)\b/gi, picture: 'renewals', text: 'At StudentCrowd, Kelsey managed enterprise accounts worth £900K+ in ARR and reached a 92% annual renewal rate. She advised clients using student sentiment and performance trends, and ran webinars, strategy reviews and onboarding workshops to keep them engaged.' },
  { words: /\b(palo|medicare|revenue|results?|achiev\w*|accomplish\w*|impact|grow\w*|grew|30k|sales|legal|insurance|scal\w*|launch\w*|cpa)\b/gi, picture: 'revenue', text: 'At Palo Media Group, Kelsey scaled the Medicare vertical to $30K in weekly revenue by aligning publisher incentives with client volume and CPA targets. She also launched SSDI, Mass Tort and ACA programs and built the launch frameworks for tracking, compliance and sourcing.' },
  { words: /\b(adsync|lead\w*|team|manag\w*|director|dashboard\w*|segment\w*|tiers?|scorecard\w*|process\w*|recent|latest|last)\b/gi, picture: 'tiers', text: 'As Director of Customer Success at AdSync Media, Kelsey led alignment across Sales, Call Ops and Media Buying, a group of 10. She sorted accounts into tiers with red, yellow and green KPI dashboards, and launched a weekly scorecard that moved the team from reactive support to proactive growth.' },
  { words: /\b(partner\w*|relationship\w*|stakeholder\w*|collaborat\w*|cross.functional)\b/gi, picture: 'bridge', text: 'Partnerships run through every role Kelsey has held: 50+ organizations in Cape Town, universities and housing providers at StudentCrowd, law firms and insurance agencies at Palo, and top insurance firms at AdSync.' },
  { words: /\b(skills?|tools?|software|crm|hubspot|tableau|strengths?|good at|fit|qualif\w*|hire|role)\b/gi, picture: 'tiers', text: `Kelsey’s core skills are client retention strategy, cross-functional leadership, B2B account management, go-to-market strategy and consultative sales. She works in ${tools.slice(0, 7).join(', ')}.` },
  { words: /\b(educat\w*|degree|college|school|certif\w*|stud(y|ied))\b/gi, picture: 'mountain', text: 'Kelsey has an AAS in Business Communications from Santa Monica College (2020), plus an Inbound Sales Certification from HubSpot Academy and a Digital Marketing Certificate from Google.' },
  { words: /\b(contact|email|phone|reach|linkedin|where|based|live|location|resume|résumé|cv)\b/gi, picture: 'tree', text: `Kelsey is based in ${profile.location}. Email her at ${profile.email}, or ask me to find a time to meet.` },
];

export function preparedAnswer(question: string): Omit<Prepared, 'words'> {
  let best: Prepared | null = null;
  let score = 0;
  for (const p of PREPARED) {
    const hits = question.match(p.words)?.length ?? 0;
    if (hits > score) [best, score] = [p, hits];
  }
  if (best) return best;
  return {
    picture: 'tree',
    text: 'I can’t answer that one right now. I can tell you about Kelsey’s roles, results, skills and education, or find a time for you to ask her directly.',
  };
}
