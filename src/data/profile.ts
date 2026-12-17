// All content on the site comes from this file. It mirrors Ralph’s résumé.
// Edit here; pages, metadata, sitemap, structured data and the “Ask” agent all read from it.

export const profile = {
  name: 'Ralph Jenrey Loquellano',
  shortName: 'Ralph Jenrey',
  initials: 'RJ',
  role: 'Full-Stack & Mobile Engineer',
  tagline: 'I ship web, iOS, and Android products with secure payments, tested APIs, and reliable releases.',
  summary:
    'Full-stack and mobile engineer who owns delivery across web, iOS, and Android, from architecture and API design to app store releases and production support. Builds with TypeScript, React, Next.js, React Native, Flutter, Node.js, Laravel, and PostgreSQL. Built backend services that supported more than 3,000 concurrent users and shipped payment integrations with verified webhooks and idempotent updates. Uses automated tests, CI/CD, and rollback workflows to release safely.',
  location: 'Cebu, Philippines',
  email: 'loquellanoralphjenrey@gmail.com',
  phone: '+639057331813',
  phoneDisplay: '+63 905 733 1813',
  links: {
    linkedin: 'https://www.linkedin.com/in/ralph-jenrey-loquellano-78a169256/',
    github: 'https://github.com/ralphjenrey',
  },
  education: {
    degree: 'Bachelor of Science in Information Technology',
    school: 'Cebu Eastern College',
    city: 'Cebu City',
    honors: 'Cum Laude',
  },
  certifications: [
    {
      name: 'Responsive Web Design',
      issuer: 'freeCodeCamp',
      url: 'https://www.freecodecamp.org/certification/ralphjenrey/responsive-web-design',
    },
    {
      name: 'JavaScript Algorithms and Data Structures',
      issuer: 'freeCodeCamp',
      url: 'https://www.freecodecamp.org/certification/ralphjenrey/javascript-algorithms-and-data-structures',
    },
  ],
} as const

export type Project = {
  slug: string
  title: string
  kind: string
  client: string
  /** Leave empty to hide the dates. */
  period: string
  summary: string
  /** Meta description: aim for ~150–160 characters. */
  description: string
  overview: string
  outcomes: string[]
  stack: string[]
  keywords: string[]
  demo?: 'warehouse-stream'
}

export const projects: Project[] = [
  {
    slug: 'kurofune-passport',
    title: 'Kurofune Passport',
    kind: 'iOS & Android app',
    client: 'KUROFUNE株式会社',
    period: '2026 – present',
    summary:
      'A React Native and Supabase app that helps Japanese companies digitize support services for specified skilled foreign workers.',
    description:
      'Case study: Kurofune Passport, a React Native and Supabase app for iOS and Android that digitizes support services for skilled foreign workers in Japan.',
    overview:
      'Kurofune Passport helps Japanese companies digitize the support services they provide to specified skilled foreign workers, from pre-employment guidance to housing assistance and periodic check-ins. I build and maintain it on iOS and Android.',
    outcomes: [
      'Protected sensitive worker data with Supabase Auth and Row Level Security, so each role can only read and write its own records',
      'Kept privileged logic in Supabase Edge Functions instead of the client',
      'Shipped fixes quickly through EAS builds and OTA updates',
      'Covered critical flows with Jest and React Native Testing Library',
      'Scoped new features with cross-functional teams, weighing stability risk before release',
    ],
    stack: ['React Native', 'Expo EAS', 'Supabase', 'Row Level Security', 'Edge Functions', 'Jest', 'React Native Testing Library'],
    keywords: ['react native', 'expo', 'supabase', 'mobile', 'ios', 'android', 'japan', 'security', 'rls', 'ota'],
  },
  {
    slug: 'euromovers-app-suite',
    title: 'Euromovers app suite',
    kind: 'Customer, admin & driver apps',
    client: 'EUROMOVERS Worldwide Alliance SCE mbH',
    period: '2025 – 2026',
    summary:
      'Three connected apps for a European removal and storage company: customer quotes with AI volume and price estimates, survey management, and driver job tracking.',
    description:
      'Case study: a Flutter and React.js suite for a European moving company, with Gemini object detection for volume and price estimates, Twilio, Odoo and Docker.',
    overview:
      'A suite of apps for a European removal and storage company: a customer app for moving requests and quotes, an admin app for survey management and virtual video surveys, and a driver app for job tracking with time and location capture.',
    outcomes: [
      'Added AI object detection with the Gemini API that identifies the items to be moved, calculates their total volume and produces a price estimate',
      'Connected messaging, payments and back-office workflows through Twilio, a payment gateway and Odoo APIs without duplicate entries',
      'Deployed on Ubuntu with Docker and Nginx, using load balancers and backup servers for zero-downtime releases and failover',
      'Set up GitHub Actions CI/CD that blocks merges on outdated dependencies and high or critical vulnerabilities',
      'Added a rollback workflow for failed releases',
      'Scheduled daily backups and monitored containers, CPU, RAM, storage and database queries, with audit logs on important transactions',
    ],
    stack: ['Flutter', 'React.js', 'Gemini API', 'Twilio', 'Odoo', 'Docker', 'Nginx', 'Ubuntu', 'GitHub Actions'],
    keywords: ['flutter', 'react', 'ai', 'gemini', 'object detection', 'computer vision', 'volume', 'price estimate', 'quote', 'twilio', 'odoo', 'payments', 'docker', 'nginx', 'devops', 'ci/cd', 'logistics', 'europe', 'mobile'],
  },
  {
    slug: 'warehouse-demo',
    title: 'Harbor Logistics warehouse',
    kind: 'Warehouse management',
    client: 'Harbor Logistics Suite demo',
    period: '',
    summary: 'A Laravel and React warehouse management preview for browsing inventory and searching shipment records.',
    description: 'Explore the warehouse module of Harbor Logistics Suite, a Laravel and React demo with inventory lists, shipment search and receiving records.',
    overview: 'The warehouse module brings inventory, shipment records and receiving information into one place. The preview uses fictional records and is designed for read-only browsing and search.',
    outcomes: [
      'Browse warehouse inventory and filter shipment records',
      'Review receiving information associated with a shipment',
    ],
    stack: ['Laravel', 'React', 'MongoDB', 'Docker'],
    keywords: ['warehouse', 'logistics', 'inventory', 'shipments', 'laravel', 'react', 'mongodb', 'docker'],
    demo: 'warehouse-stream',
  },
  {
    slug: 'ez-party',
    title: 'EZ Party',
    kind: 'Event-planning platform',
    client: 'EZ PARTY PH',
    period: '2025 – 2026',
    summary:
      'An event-planning platform connecting hosts with vendors for bookings, RSVPs, gift registries and a social feed.',
    description:
      'Case study: EZ Party, a Flutter and MongoDB event-planning platform with PayMongo and HitPay payments, verified webhooks and idempotent booking updates.',
    overview:
      'I developed and published an event-planning platform that connects hosts with vendors for bookings, RSVP management, gift registries and a social feed, with a dashboard for vendor earnings and payouts.',
    outcomes: [
      'Processed PayMongo and HitPay payments through verified webhooks',
      'Made status updates idempotent, so retries or late callbacks could not double-book or double-pay',
      'Designed MongoDB models and indexes around the platform’s main read paths',
      'Built a vendor dashboard for earnings and payouts',
    ],
    stack: ['Flutter', 'MongoDB', 'PayMongo', 'HitPay', 'Webhooks'],
    keywords: ['flutter', 'mongodb', 'payments', 'paymongo', 'hitpay', 'webhooks', 'events', 'mobile', 'philippines'],
  },
  {
    slug: 'ai-video-story-canvas',
    title: 'AI video story canvas',
    kind: 'Generative AI video tool',
    client: 'FluxFusion Dev',
    period: '2023 – 2026',
    summary:
      'A Figma-like canvas for making AI videos such as AI dramas, linking storyline, image and video generation on self-hosted GPUs.',
    description:
      'Case study: a Figma-like node canvas for AI video and AI dramas, generating images and video with MiniMax H3, LTX-2.5 and Wan2.2 on Vast.ai GPUs.',
    overview:
      'A Figma-like canvas for producing AI videos such as AI dramas. Creators lay out the story as connected nodes, from storyline to generated images to generated video clips, and each step feeds the next. Generation runs on self-hosted GPUs rented through Vast.ai, and every task has an AI agent helper that works with the creator’s own model account.',
    outcomes: [
      'Built a node-based canvas where storyline, image and video steps connect, so changes flow through the whole story',
      'Ran MiniMax H3, LTX-2.5 and Wan2.2 on self-hosted Vast.ai GPUs for image and video generation',
      'Added an agent helper to every task that connects to the user’s own OpenAI, Claude or Gemini subscription or API key',
    ],
    stack: ['Node-based canvas', 'Vast.ai GPUs', 'MiniMax H3', 'LTX-2.5', 'Wan2.2', 'OpenAI API', 'Claude API', 'Gemini API', 'AI agents'],
    keywords: ['ai', 'video', 'generative', 'ai drama', 'storyboard', 'canvas', 'figma', 'node', 'gpu', 'vast.ai', 'minimax', 'ltx', 'wan', 'agent', 'agents', 'openai', 'claude', 'gemini', 'image generation'],
  },
  {
    slug: 'ai-email-and-recipe-generator',
    title: 'AI email replies & recipe generator',
    kind: 'AI automation',
    client: 'EGS Enggist & Grandjean Software',
    period: '2024 – 2025',
    summary:
      'An automated email reply system and a recipe generator built on the OpenAI API, with output validation and a human fallback.',
    description:
      'Case study: an automated email reply system and recipe generator on the OpenAI API, validating model output and falling back to human review.',
    overview:
      'For a Swiss software company I built an automated email reply system and a recipe generator on the OpenAI API, working in AngularJS and .NET. For their CALCMENU product I also built scrapers for popular recipe websites that turn a recipe into a complete PDF, with nutrition facts, allergens and more.',
    outcomes: [
      'Checked model output against expected formats before it reached users',
      'Fell back to human review whenever a response did not fit',
      'Scraped popular recipe websites for CALCMENU and generated complete recipe PDFs with nutrition facts, allergens and more',
    ],
    stack: ['OpenAI API', 'AngularJS', '.NET', 'Web scraping', 'PDF generation'],
    keywords: ['ai', 'openai', 'calcmenu', 'scraping', 'scraper', 'pdf', 'nutrition', 'allergens', 'llm', 'automation', 'angular', '.net', 'switzerland', 'email', 'recipe'],
  },
  {
    slug: 'facial-recognition-attendance',
    title: 'Facial recognition attendance',
    kind: 'Computer vision system',
    client: 'EGS Enggist & Grandjean Software',
    period: '2024 – 2025',
    summary:
      'Biometric face-recognition attendance added to CALCMENU’s existing attendance system, using the office’s handheld camera and AWS Rekognition.',
    description:
      'Case study: biometric face-recognition attendance for CALCMENU, connecting an office handheld camera to AWS Rekognition and cutting manual work by 70%.',
    overview:
      'CALCMENU already had an attendance system, but staff still checked people in by hand. I added biometric attendance on top of it: the office’s physical handheld camera captures the employee’s face, AWS Rekognition matches it, and the existing system records the attendance. Built in AngularJS and .NET.',
    outcomes: [
      'Added biometric face-recognition check-in to CALCMENU’s existing attendance system instead of replacing it',
      'Connected the office’s physical handheld camera to AWS Rekognition for face matching',
      'Reduced manual human intervention by 70%',
      'Added a manual fallback for uncertain matches',
    ],
    stack: ['AWS Rekognition', 'Biometrics', 'Camera integration', 'AngularJS', '.NET'],
    keywords: ['ai', 'aws', 'rekognition', 'facial recognition', 'face recognition', 'biometric', 'biometrics', 'camera', 'calcmenu', 'computer vision', 'angular', '.net', 'attendance'],
  },
  {
    slug: 'password-manager',
    title: 'Password manager',
    kind: 'Secure web app',
    client: 'Personal project',
    period: '',
    summary:
      'A Next.js and Supabase password manager with a 6-digit PIN as a second factor, Row Level Security and encrypted entries.',
    description:
      'Case study: a password manager built with Next.js and Supabase, with PIN two-factor authentication, bcrypt-hashed PINs, Row Level Security and encryption.',
    overview:
      'A password manager for keeping logins organized by company or group. Users sign in with Supabase Auth (email or Google), then confirm with a 6-digit PIN before they can see anything. Each user can only reach their own data, and secrets stay on the server.',
    outcomes: [
      'Added a 6-digit PIN as a second factor after sign-in, hashed with bcrypt and backed by a signed PIN cookie',
      'Protected every table with Row Level Security, so users can only read and write their own groups, entries and PIN',
      'Stored password entries encrypted, with the encryption key kept server-side only',
      'Organized logins by company or group, with search, filters, copy to clipboard and show/hide',
      'Supported email and Google sign-in through Supabase Auth, keeping the Google client secret out of the app',
    ],
    stack: ['Next.js', 'Supabase', 'Supabase Auth', 'Row Level Security', 'bcrypt', 'Google OAuth', 'Vercel'],
    keywords: ['password', 'password manager', 'security', '2fa', 'two-factor', 'pin', 'encryption', 'bcrypt', 'supabase', 'rls', 'next.js', 'nextjs', 'auth', 'oauth', 'google'],
  },
]

export type Role = {
  id: string
  title: string
  org: string
  meta: string
  dates: string
  start: string // ISO yyyy-mm, for structured data
  end?: string
  points: string[]
  projects?: string[]
}

export const experience: Role[] = [
  {
    id: 'kurofune',
    title: 'Application Engineer',
    org: 'KUROFUNE株式会社',
    meta: 'Japan · Hybrid',
    dates: 'February 2026 – Present',
    start: '2026-02',
    points: [
      'Build and maintain Kurofune Passport (iOS/Android), a React Native and Supabase app for specified skilled foreign workers in Japan.',
      'Protect sensitive worker data with Supabase Auth and Row Level Security, keeping privileged logic in Edge Functions.',
      'Ship fixes quickly through EAS builds and OTA updates, with Jest and React Native Testing Library covering critical flows.',
      'Scope new features with cross-functional teams, weighing stability risk before release.',
    ],
    projects: ['kurofune-passport'],
  },
  {
    id: 'niru',
    title: 'Automation Engineer (Part-time)',
    org: 'Niru Commerce',
    meta: 'Part-time, alongside KUROFUNE · Web scraping, browser automation, WhatsApp',
    dates: 'August 2026 – December 2026',
    start: '2026-08',
    end: '2026-12',
    points: [
      'Automated booking work across multiple platforms with web scraping and browser automation, helping the business handle bookings faster.',
      'Integrated WhatsApp for AI customer service, so customers get answers without waiting on staff.',
      'Built Google Sheets syncing that brings bookings from the different platforms into one up-to-date view.',
    ],
  },
  {
    id: 'euromovers',
    title: 'Freelance Full-Stack & Mobile Engineer',
    org: 'EUROMOVERS Worldwide Alliance SCE mbH',
    meta: 'Europe · Remote · Flutter, React.js',
    dates: 'February 2025 – June 2026',
    start: '2025-02',
    end: '2026-06',
    points: [
      'Built customer, admin and driver apps for a European removal and storage company.',
      'Added Gemini-powered object detection that identifies items to move, calculates their volume and estimates the price.',
      'Connected Twilio, payment gateway and Odoo APIs, keeping records consistent and avoiding duplicate entries.',
      'Ran zero-downtime releases on Ubuntu with Docker, Nginx, load balancers and backup servers.',
      'Set up GitHub Actions CI/CD with dependency and vulnerability gates and a rollback workflow.',
    ],
    projects: ['euromovers-app-suite'],
  },
  {
    id: 'ez-party',
    title: 'Freelance Full-Stack & Mobile Engineer',
    org: 'EZ PARTY PH',
    meta: 'Philippines · Remote · Flutter, MongoDB',
    dates: 'July 2025 – January 2026',
    start: '2025-07',
    end: '2026-01',
    points: [
      'Developed and published an event-planning platform connecting hosts with vendors.',
      'Processed PayMongo and HitPay payments through verified webhooks and idempotent status updates.',
      'Designed MongoDB models and indexes around the platform’s main read paths.',
    ],
    projects: ['ez-party'],
  },
  {
    id: 'fluxfusion',
    title: 'Freelance Full-Stack Engineer',
    org: 'FluxFusion Dev',
    meta: 'Philippines · Remote · Node, Python, PHP, .NET, Angular, Android',
    dates: 'December 2023 – January 2026',
    start: '2023-12',
    end: '2026-01',
    points: [
      'Delivered 20+ custom projects (15+ university thesis systems, 5+ for local businesses), choosing the stack that fit each one across Node.js, Python, PHP, .NET, Angular and Android.',
      'AI video canvas: built a Figma-like canvas for AI videos and AI dramas that links storyline, image and video generation, running MiniMax H3, LTX-2.5 and Wan2.2 on self-hosted Vast.ai GPUs, with an agent helper on each task that works with the user’s own OpenAI, Claude or Gemini subscription or API key.',
      'High-concurrency backend: built MongoDB and Firebase backend services that supported over 3,000 concurrent users.',
      'Added Jest and Playwright tests and CI/CD pipelines so releases were repeatable and low-risk.',
    ],
    projects: ['ai-video-story-canvas'],
  },
  {
    id: 'egs',
    title: 'Software Engineer (Part-time)',
    org: 'EGS Enggist & Grandjean Software',
    meta: 'Switzerland · Remote · AngularJS, .NET',
    dates: 'October 2024 – March 2025',
    start: '2024-10',
    end: '2025-03',
    points: [
      'Built an automated email reply system and a recipe generator on the OpenAI API, validating output and falling back to human review.',
      'Built scrapers for popular recipe websites in CALCMENU that generate complete recipe PDFs with nutrition facts, allergens and more.',
      'Added biometric attendance to CALCMENU’s existing attendance system, using AWS Rekognition face recognition connected to the office’s handheld camera, reducing manual human intervention by 70%.',
    ],
    projects: ['ai-email-and-recipe-generator', 'facial-recognition-attendance'],
  },
]

export const skills: { group: string; items: string[] }[] = [
  { group: 'Core', items: ['TypeScript', 'React', 'Next.js', 'React Native', 'Expo (EAS Build & OTA)', 'Flutter', 'Node.js', 'Supabase', 'PostgreSQL', 'GitHub Actions CI/CD', 'AI integration (Gemini, OpenAI, Claude)'] },
  { group: 'Also worked with', items: ['PHP/Laravel', 'MongoDB', 'Firebase', 'Docker', 'AWS', 'Nginx', 'Jest', 'Playwright', 'PayMongo', 'HitPay', 'Twilio', 'Odoo', 'AWS Rekognition', 'Web scraping', 'Browser automation', 'Self-hosted GPU inference (Vast.ai)'] },
  { group: 'Familiar with', items: ['.NET', 'Angular', 'Django', 'Flask', 'NestJS'] },
]

export const getProject = (slug: string) => projects.find((p) => p.slug === slug)
