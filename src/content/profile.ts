/**
 * The single source of facts for the page AND the assistant.
 * Everything here comes from Kelsey's résumé (public/kelsey_stephenson_resume_2025.pdf).
 * Edit this file and both the site and the chatbot update together.
 */

export type FormationName =
  | 'name'
  | 'mountain'
  | 'renewals'
  | 'revenue'
  | 'tiers'
  | 'bridge'
  | 'calendar'
  | 'tree'
  | 'thinking';

export interface Role {
  title: string;
  company: string;
  dates: string;
  location: string;
  about: string;
  points: string[];
}

export const profile = {
  name: 'Kelsey Sinclaire Stephenson',
  headline: 'Customer success, strategic partnerships and account growth',
  location: 'San Diego, CA',
  email: 'kelseystephenson6@gmail.com',
  phone: '+1 (929) 423-7429',
  linkedin: 'https://www.linkedin.com/in/kelsey-stephenson-8339aa193/',
  resumePdf: '/kelsey_stephenson_resume_2025.pdf',
  summary:
    'Customer success leader with 9+ years of experience in account management, client retention and sales across fast-paced industries. Builds lasting business relationships, drives account expansion and speeds up growth with data-driven strategy and processes that scale.',
};

export const roles: Role[] = [
  {
    title: 'Director of Customer Success',
    company: 'AdSync Media',
    dates: 'May 2024 to June 2025',
    location: 'Remote',
    about:
      'A performance publishing company specializing in high-volume lead generation for the insurance industry, with a focus on Medicare Advantage. Kelsey was promoted from Head of Customer Success to Director and led growth and retention across insurance buyers and performance marketing partners.',
    points: [
      'Owned and grew relationships with top insurance firms and performance marketing agencies, leading account strategy, pricing conversations and client communications, virtually and at industry events.',
      'Built a performance tracking system to spot optimization opportunities, guide pricing decisions and improve RPC.',
      'Worked with Ops and Tech to resolve campaign inefficiencies and advise on API integrations, routing and pacing.',
      'Developed a tier-based segmentation model (Premium+, Premium, Optimizable and others) with red/yellow/green KPI dashboards to prioritize high-impact accounts and target re-engagement.',
      'Led alignment across Sales, Call Ops and Media Buying (10 team members), steering growth planning, account pacing and delivery.',
      'Launched a weekly scorecard that moved the team from reactive support to proactive, data-driven growth.',
    ],
  },
  {
    title: 'Head of Legal & Insurance Programs',
    company: 'Palo Media Group',
    dates: 'Aug 2023 to May 2024',
    location: 'Remote',
    about:
      'A performance marketing network and client acquisition platform for legal, insurance and health. Kelsey was hired to lead demand-side growth and rebuild foundational strategy during a critical operational transition.',
    points: [
      'Launched and scaled high-volume verticals including Medicare, SSDI, Mass Tort and ACA by matching strategic buyers with vetted publishers.',
      'Scaled the Medicare vertical to $30K in weekly revenue by aligning publisher incentives with client volume and CPA targets.',
      'Built launch frameworks for CPA tracking, compliance and sourcing.',
      'Led weekly strategy meetings across media, affiliate, ops and leadership teams.',
      'Owned client relationships across law firms, insurance agencies, performance marketing networks and lead generation companies.',
    ],
  },
  {
    title: 'Account Manager',
    company: 'StudentCrowd',
    dates: 'Jan 2021 to June 2023',
    location: 'Remote',
    about:
      'The UK’s leading platform for student accommodation reviews and market insights, supporting universities and student housing providers.',
    points: [
      'Managed enterprise accounts in student accommodation, driving £900K+ in ARR with a 92% annual renewal rate.',
      'Upsold 300+ monthly ad placements while driving adoption of SaaS insights and MarTech tools.',
      'Advised clients on campaign strategy, booking flow and market positioning using student sentiment and performance trends.',
      'Led webinars, strategy reviews and onboarding workshops.',
    ],
  },
  {
    title: 'Sales & Client Experience Manager',
    company: 'Bridging Gaps',
    dates: 'Feb 2017 to Mar 2020',
    location: 'Cape Town, South Africa',
    about:
      'A purpose-driven education startup offering customized internships in Cape Town, focused on personal and professional growth and aligned with ethical tourism.',
    points: [
      'Owned the full journey for 25+ international students a year, from first sales call to in-country onboarding, mentorship and wrap-up.',
      'Designed bespoke internship placements across nonprofits, healthcare, tech, creative and more.',
      'Maintained a 9.5/10 rating on GoOverseas and similar platforms.',
      'Drove high conversion through relationship-based discovery calls.',
      'Cultivated long-term partnerships with 50+ Cape Town organizations.',
    ],
  },
  {
    title: 'Sales Associate',
    company: 'African Impact',
    dates: 'Sept 2015 to Jan 2017',
    location: 'Cape Town, South Africa',
    about:
      'A social enterprise offering volunteer and educational programs across Africa.',
    points: [
      'Led sales for the East Africa region, matching students and universities with high-impact learning programs.',
      'Helped design and position volunteer programs across healthcare, education and conservation.',
      'Supported inbound sales growth with personal guidance for international audiences.',
      'Partnered with global marketing and operations teams on program visibility and participant experience.',
    ],
  },
];

export const skills = [
  'Client success and retention strategy',
  'Cross-functional leadership',
  'Stakeholder engagement',
  'B2B partnerships and strategic account management',
  'SaaS adoption and enablement',
  'Go-to-market strategy',
  'Data-driven growth planning',
  'Consultative sales and upselling',
];

export const tools = [
  'HubSpot',
  'Pipedrive',
  'Google Workspace',
  'Google Sheets',
  'Notion',
  'Tableau',
  'Canva',
  'Task management tools',
];

export const education = [
  { name: 'AAS in Business Communications', from: 'Santa Monica College', year: '2020' },
  { name: 'Critical Thinking in Business Seminar', from: 'Ndala Live', year: '2023' },
  { name: 'Inbound Sales Certification', from: 'HubSpot Academy', year: '2021' },
  { name: 'Digital Marketing Certificate', from: 'Google', year: '2020' },
  { name: 'Strengths Coaching & Mentorship', from: 'Clifton Strengths', year: '2018 to 2020' },
];

export interface Chapter {
  formation: FormationName;
  ground: string;
  when: string;
  title: string;
  body: string;
  question: string;
  ask: string;
}

export const chapters: Chapter[] = [
  {
    formation: 'mountain',
    ground: '#cfe2f3',
    when: 'Cape Town, 2015 to 2020',
    title: 'It started under Table Mountain',
    body: 'Kelsey spent more than four years selling and running programs for students a long way from home. She looked after 25+ interns a year from first call to farewell, worked with 50+ local organizations, and kept a 9.5/10 rating while doing it.',
    question: 'What did Kelsey do in Cape Town?',
    ask: 'Ask about Cape Town',
  },
  {
    formation: 'renewals',
    ground: '#ddd6f7',
    when: 'StudentCrowd, 2021 to 2023',
    title: 'Then clients kept renewing',
    body: 'At the UK’s leading student housing review platform, she managed enterprise accounts worth £900K+ in annual recurring revenue. They renewed at 92% a year.',
    question: 'How did Kelsey reach a 92% renewal rate?',
    ask: 'Ask about renewals',
  },
  {
    formation: 'revenue',
    ground: '#d3e8dc',
    when: 'Palo Media Group, 2023 to 2024',
    title: 'She built a program to $30K a week',
    body: 'Hired in the middle of an operational transition, Kelsey launched Medicare, SSDI, Mass Tort and ACA programs. Medicare reached $30K in weekly revenue once publisher incentives matched what clients needed.',
    question: 'How did Kelsey grow the Medicare vertical?',
    ask: 'Ask about growth',
  },
  {
    formation: 'tiers',
    ground: '#e3dbf4',
    when: 'AdSync Media, 2024 to 2025',
    title: 'And taught a team where to look first',
    body: 'Promoted to Director of Customer Success, she sorted every account into tiers, gave each one a red, yellow or green signal, and ran a weekly scorecard. A 10-person cross-functional group stopped reacting and started planning.',
    question: 'How does Kelsey lead a customer success team?',
    ask: 'Ask about leadership',
  },
];

/** Shown beside each petal formation while the assistant is talking. */
export const captions: Record<FormationName, string> = {
  name: 'Kelsey Sinclaire Stephenson',
  mountain: 'Table Mountain, where her career began',
  renewals: 'Annual renewal rate at StudentCrowd',
  revenue: 'Weekly Medicare revenue at Palo Media Group',
  tiers: 'Her account tiers at AdSync Media',
  bridge: '50+ partner organizations in Cape Town',
  calendar: 'Pick a time that suits you',
  tree: 'Jacarandas bloom in San Diego and South Africa',
  thinking: '',
};
