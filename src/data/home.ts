// What the home page says. Projects are in the order they appear; `figure` is the sculpture beside each,
// and `caseStudy` the file in content/work it links to once that is written.
export const projects = [
  {
    figure: 1,
    caseStudy: '',
    short: 'Prescriptions',
    where: 'RagaAI, 2026 to now',
    title: ['Prescriptions,', 'without the paperwork.'],
    text: 'I built e-prescribing and prior authorization end to end: formulary checks, insurer questions, approvals, denials and appeals. It also estimates what a patient will pay, from real-time checks with 100+ insurers.',
    facts: [
      ['used by', '300+ clinicians, 30 US clinics'],
      ['covers', 'checks, approvals, denials, appeals'],
    ],
  },
  {
    figure: 2,
    caseStudy: 'component-library',
    short: 'Components',
    where: 'RagaAI, 2026 to now',
    title: ['Forty parts', 'that fit every time.'],
    text: 'I started and led a shared component library for the admin app, the CMS and an AI scheduling agent. It replaced 158 components that had each been made by hand.',
    facts: [
      ['reach', '73% of admin pages, 88% in Storybook'],
      ['built with', 'Turborepo, Storybook, Vitest'],
    ],
  },
  {
    figure: 3,
    caseStudy: 'agent-console',
    short: 'Agent console',
    where: 'LeadSquared, 2023 to 2026',
    title: ['A support console,', '40% lighter.'],
    text: 'Service Cloud is where 500+ agents at 50+ companies spend their day. I led the work to cut its bundle, then rebuilt the ticket page around virtualized lists.',
    facts: [
      ['result', '2.5 s faster load, 35% quicker to use'],
      ['built with', 'Webpack, React Virtuoso, New Relic'],
    ],
  },
  {
    figure: 4,
    caseStudy: 'process-builder',
    short: 'Routing',
    where: 'LeadSquared, 2023 to 2026',
    title: ['Every ticket', 'finds its way.'],
    text: 'Teams used to be assigned by hand, from dropdowns. I designed and built Process Builder, a drag and drop editor where you draw the route and its conditions instead.',
    facts: [
      ['in use', '50+ live workflows, 3 enterprise clients'],
      ['built with', 'React Flow'],
    ],
  },
  {
    figure: 5,
    caseStudy: 'advanced-search',
    short: 'Search',
    where: 'LeadSquared, 2023 to 2026',
    title: ['Finding the one', 'in the dark.'],
    text: 'The first search in the product that could combine conditions, nest them and use custom fields. I published it as a versioned npm library, so no team had to build its own.',
    facts: [
      ['in use', '4 production apps'],
      ['shipped as', 'a versioned npm library'],
    ],
  },
];

// `drawing` is a key of drawings.ts.
export const machines = [
  {
    title: 'Component libraries',
    drawing: 'arch',
    text: 'One shared package instead of 158 one-off parts. 40 components, documented in Storybook and tested in Vitest.',
  },
  {
    title: 'Workflow editors',
    drawing: 'gears',
    text: 'Rules you draw instead of configure, with conditions on every path. 50+ workflows went live on the last one.',
  },
  {
    title: 'Faster frontends',
    drawing: 'pulley',
    text: 'Code splitting, lazy loading and lists that only draw what you see. The last bundle lost 40% of its weight.',
  },
  {
    title: 'Search and filters',
    drawing: 'astrolabe',
    text: 'Nested conditions, custom fields and the right operators for each. Built once, used by 4 apps.',
  },
  {
    title: 'Data migrations',
    drawing: 'screw',
    text: 'A step by step wizard, from field mapping to going live. It moved 14+ companies off other systems.',
  },
  {
    title: 'Product analytics',
    drawing: 'sundial',
    text: '200+ events, funnels that show where people drop off, and alerts, with patient details redacted.',
  },
] as const;

// Newest first. Months are inclusive; an empty `to` means until today.
export const jobs = [
  { from: '2026-05', to: '', at: 'RagaAI', role: 'Software development engineer' },
  { from: '2023-08', to: '2026-04', at: 'LeadSquared', role: 'Software engineer, frontend' },
  { from: '2022-08', to: '2023-07', at: 'LeadSquared', role: 'Frontend intern' },
  { from: '2021-06', to: '2022-01', at: 'Samsung R&D Institute', role: 'Research intern' },
];
