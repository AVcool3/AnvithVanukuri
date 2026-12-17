/* ==========================================================================
   js/data.js  —  THE CONTENT
   --------------------------------------------------------------------------
   Every word on the site that is "about you" lives in this one object.
   Both versions of the site read from it:
     - the space version   (index.html  -> js/core.js + js/planets/*.js)
     - the plain notebook  (classic.html -> script.js)
   so you only ever edit content here.

   `planets` on an experience says which planet(s) show it in the space version:
     "earth" = me + philosophy, "mars" = tech, "jupiter" = finance, "venus" = research.
   ========================================================================== */
export const profile = {
  name: "Anvith Vanukuri",

  // Shown as the small line above the name in the hero.
  location: "Evanston, Illinois",
  program: "MMSS + Computer Science, Northwestern",

  // The one-sentence statement under the name. Keep it short; it's set large.
  statement:
    "A student of markets and measurement. I like finding the right number for a thing, then building something simple around it.",

  // "01 · Notes". Each string becomes a paragraph.
  about: [
    "I study Mathematical Methods in the Social Sciences and Computer Science at Northwestern. The through-line in what I do is measurement: I started out fitting orbits to double stars with Monte Carlo methods in a community-college physics lab, and I now spend most of my time sizing positions for a student fund, doing diligence on private companies, and building a tool that turns an investor's opinion into a number.",
    "Away from the numbers, most of the questions I care about come from Hindu philosophy: what duty asks of you, why people suffer, and whether a good outcome can justify a bad act. I don't think karma alone explains suffering, and I side with Joseph Dowd that Krishna's hardest choices in the Mahabharata make sense once you read him as maximizing dharma.",
    "Markets raise a similar question for me. When I pitch a stock, I look for the gap between the headline number and what's actually locked in.",
  ],

  // The italic note that sits in the margin beside the paragraphs above.
  marginNote:
    "A rough rule I keep coming back to: the interesting part is rarely the model. It's deciding what to measure and how much to trust it.",

  // "02 · Shelf". One row per book. `idea` is what stuck with you;
  // `take` is an optional personal note shown underneath ("" hides it).
  books: [
    { title: "Bhagavad Gita", by: "attributed to Vyasa", theme: "dharma", idea: "Krishna tells Arjuna to do his duty and let go of what the results will be. You owe the world your action, not the outcome you were hoping for.", take: "" },
    { title: "Inferno", by: "Dante Alighieri · c. 1320", theme: "justice", idea: "In Dante's hell every punishment mirrors its sin. The sin itself becomes permanent; nothing is added from outside.", take: "" },
    { title: "Caste", by: "Isabel Wilkerson · 2020", theme: "society", idea: "American racism works like a caste system: a hidden ranking that people enforce without ever being told to.", take: "" },
    { title: "Gang Leader for a Day", by: "Sudhir Venkatesh · 2008", theme: "society", idea: "A sociology student spends years inside a Chicago gang and finds an economy with its own taxes, management, and rules.", take: "" },
    { title: "The Courage to Be Disliked", by: "Ichiro Kishimi & Fumitake Koga · 2013", theme: "self", idea: "Your past doesn't decide who you are. Being free means accepting that some people won't like you for it.", take: "" },
    { title: "The Physics of Wall Street", by: "James Owen Weatherall · 2013", theme: "markets", idea: "Physicists' models changed finance. They break when people forget what the models assume.", take: "" },
    { title: "The Beginning of Infinity", by: "David Deutsch · 2011", theme: "knowledge", idea: "Progress comes from good explanations, ones that are hard to vary, and there's no limit to how far that can go.", take: "" },
  ],

  // "03 · Questions". Philosophy papers: the central question + your answer.
  // `take` "" hides "my take"; `url` "" hides the link.
  readings: [
    {
      title: "Maximizing Dharma: Krsna's Consequentialism in the Mahabharata",
      meta: "Joseph Dowd · 2011",
      question: "Can Krishna's apparently immoral actions be justified by maximizing dharma?",
      take: "Yes. I agree with Dowd.",
      url: "https://philarchive.org/rec/DOWMDK",
      tags: ["dharma", "consequentialism", "mahabharata"],
    },
    {
      title: "Is the Theory of Karman the Solution to the Problem of Evil?",
      meta: "Elisa Freschi · 2021",
      question: "Does karma actually reconcile divine goodness with suffering?",
      take: "No. Karma alone isn't enough to explain suffering.",
      url: "https://www.mdpi.com/2077-1444/12/10/862",
      tags: ["karma", "problem of evil"],
    },
    {
      title: "The Origins of Evil in Hindu Mythology",
      meta: "Wendy Doniger O'Flaherty · 1976 · book",
      question: "Where does evil come from in Hindu myth, and why do the texts give so many different answers?",
      take: "",
      url: "",
      tags: ["mythology", "problem of evil"],
    },
  ],

  // "04 · Markets". Summarized from github.com/AVcool3/Writeups-Pitches.
  // `thesis` is the line under the heading; each pitch is one row.
  markets: {
    thesis: "I look for the gap between the headline and what's actually locked in. Shorts: the headline is bigger than what's firm. Longs: companies that own the whole system their customers depend on.",
    pitches: [
      { title: "Anthropic's IPO isn't the neocloud windfall it looks like", description: "About $206B of Anthropic's compute commitments are with GPU clouds, but only about $6B is firm. The better trade is Anthropic itself.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/writeups/2026-11-27_Anthropic_IPO_Neocloud", tags: ["writeup", "nov 2026"] },
      { title: "CoreWeave (CRWV)", description: "The largest neocloud, but it rents its data centers, depends on a few customers, and carries $47.5B of debt.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-11_CRWV_CoreWeave", tags: ["short", "nov 2026"] },
      { title: "Stellantis (STLA)", description: "North American demand is weaker than it looks. Shipments went to dealer lots and rental fleets, not retail buyers.", url: "https://github.com/AVcool3/Writeups-Pitches", tags: ["short", "nov 2026"] },
      { title: "Credo Technology (CRDO)", description: "Hyperscalers buy uptime, not copper. Credo owns the whole link, so its ~90% share and 68% gross margin hold.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-11-08_CRDO_Credo_Long", tags: ["long", "nov 2026"] },
      { title: "Corteva (CTVA)", description: "Better farming conditions speed up revenue growth, and the seed / crop protection split shields seed from herbicide litigation.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-09-20_CTVA_Corteva_Long", tags: ["long", "sep 2026"] },
      { title: "Figma (FIG)", description: "Down ~80% on AI fears, but switching costs and its role as the system of design defend it.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-08_FIG_Figma_Long", tags: ["long", "aug 2026"] },
    ],
  },

  // Links. `hero: true` shows the link under the hero statement.
  // Everything here also appears in the "11 · Hello" contact list.
  socials: [
    { label: "Email", handle: "AnvithV@u.northwestern.edu", url: "mailto:AnvithV@u.northwestern.edu", hero: true },
    { label: "LinkedIn", handle: "anvith-vanukuri", url: "https://www.linkedin.com/in/anvith-vanukuri/", hero: true },
    { label: "GitHub", handle: "AVcool3", url: "https://github.com/AVcool3", hero: true },
    { label: "Instagram", handle: "anvithv31", url: "https://www.instagram.com/anvithv31/", hero: false },
  ],

  // "08 · Transcript". Listed most recent first. `note` is the one-line description,
  // `tags` is the small mono line beneath it.
  courses: [
    { title: "Data Structures and Algorithms", note: "Core data structures, algorithm design and analysis, and asymptotic complexity.", tags: ["algorithms", "complexity", "implementation"] },
    { title: "AI Algorithms", note: "Search, planning, probabilistic reasoning, and learning algorithms behind modern AI systems.", tags: ["search", "probability", "learning"] },
    { title: "Game Theory", note: "Strategic decision-making, incentives, competition, and applied economic reasoning.", tags: ["strategy", "markets", "incentives"] },
    { title: "Decision-Making", note: "Frameworks for analyzing choices, uncertainty, and tradeoffs in social science contexts.", tags: ["analysis", "uncertainty", "judgment"] },
    { title: "Microeconomics", note: "Consumer behavior, firm decisions, market structures, and economic modeling.", tags: ["economics", "modeling", "markets"] },
    { title: "Linear Algebra", note: "Vector spaces, matrices, transformations, and foundations for quantitative modeling.", tags: ["matrices", "models", "computation"] },
    { title: "Multivariable Calculus", note: "Optimization, derivatives, integrals, and mathematical tools for higher-dimensional systems.", tags: ["optimization", "calculus", "quantitative"] },
    { title: "Spanish", note: "Conversational Spanish coursework supporting communication across cultures and teams.", tags: ["spanish", "communication", "culture"] },
  ],

  // "06 · Ledger". Order here doesn't matter — the renderer sorts by `period`
  // (newest first) by reading the first "Month YYYY" in the string.
  // Set `upcoming: true` to show a small "upcoming" badge.
  // `planets` = where the role appears in the space version (see the note at the top).
  experiences: [
    {
      role: "Incoming Quantitative Research Intern",
      organization: "Equi",
      planets: ["jupiter"],
      location: "New York City, NY",
      period: "January 2027",
      upcoming: true,
      notes: [
        "Research on portfolio optimization and risk management strategies for a multi-strategy hedge fund.",
      ],
    },
    {
      role: "Quantitative Research Intern",
      organization: "InPlay Global",
      planets: ["jupiter", "mars"],
      location: "Chicago, IL",
      period: "August 2026 – September 2026",
      notes: [
        "Core developer and researcher for a new Performance Securities Exchange backed by MEMX & tZERO.",
        "Engineered market-order execution logic in Go and Java with price-time priority matching and partial fills, plus balance checks and notional limits that stop trades exceeding available funds or new-user exposure thresholds.",
        "Implemented and tested LMSR and Avellaneda–Stoikov market-making models, tuning liquidity sensitivity and inventory-based quotes in simulations to see their effect on bid/ask spreads and P&L.",
      ],
    },
    {
      role: "Materials Captain & Student Investment Fund Analyst",
      organization: "Balyasny Asset Management",
      planets: ["jupiter"],
      location: "Chicago, IL",
      period: "March 2026 – Present",
      notes: [
        "Lead a team of 12 students valuing, pitching, and sizing materials positions for a $100k long/short student portfolio.",
        "Trained for 40 weeks by BAM analysts on business research and long/short equity strategy.",
        "Used satellite imagery and FireCrawl to build farmer TAM and income models for a long on Corteva (CTVA).",
        "Pitched a capital structure trade on CoreWeave (CRWV): debt mispriced relative to option premiums inflated by neocloud demand, hedged with Nebius (NBIS) and prediction-market contracts.",
      ],
    },
    {
      role: "M&A Product Engineering Intern",
      organization: "AJ Gallagher & Co.",
      planets: ["mars"],
      location: "Rolling Meadows, IL",
      period: "May 2026 – July 2026",
      notes: [
        "Engineered Python/Azure Data Lake pipelines for claims analytics across 10K+ documents and 259 acquisitions.",
        "Architected a React/SharePoint M&A diligence console centralizing IT/HR workflows across 2,120 employees.",
        "Integrated ServiceNow and Teams APIs; evaluated Copilot retrieval, document indexing, and information extraction.",
      ],
    },
    {
      role: "Product Engineer Lead",
      organization: "Spyke Automation",
      planets: ["mars"],
      location: "Evanston, IL",
      period: "April 2026 – June 2026",
      notes: [
        "Built a FastAPI/Git revision-history viewer with REST endpoints for commit metadata and code diffs, for inspecting PLC code changes.",
        "Built the company website and supported technical demos of manufacturing SaaS workflows, helping secure the company's first Fortune 500 client.",
      ],
    },
    {
      role: "President",
      organization: "ISBE Arch Startup Group",
      planets: ["earth"],
      location: "Evanston, IL",
      period: "October 2025 – Present",
      notes: [
        "Lead a 30-member entrepreneurship organization, presenting market sizing and competitive analysis for 13 tech and AI projects.",
        "Supported teams that collectively reached $3.1M in funding arrangements and acquisitions.",
      ],
    },
  ],

  // "07 · Papers". Sorted newest first by `period`. `glyph` picks the small drawing
  // on the right: "stars" or "frontier".
  publications: [
    {
      title: "Estimating Orbital Parameters for Visual Double Stars",
      venue: "Open European Journal on Variable Stars",
      period: "January 2025",
      description:
        "Hamiltonian Monte Carlo and Bayesian optimization applied to nine visual double-star systems, with results validated against the Washington Double Star catalog.",
      url: "assets/publications/estimating-orbital-parameters-visual-double-stars.pdf",
      linkLabel: "read the paper (pdf)",
      tags: ["bayesian optimization", "hamiltonian monte carlo", "stan", "astronomy"],
      glyph: "stars",
    },
    {
      title: "Speckle Interferometry of WDS 21555+1053, WDS 19594+3206, and WDS 20213+0250",
      venue: "Boyce Astro Research Observatory",
      period: "2024",
      description:
        "Measured separation angles and distances of three binary systems with speckle interferometry, then compared the observations against published orbital catalogs to evaluate orbit fit.",
      url: "assets/publications/speckle-interferometry-binary-stars.pdf",
      linkLabel: "read the paper (pdf)",
      tags: ["speckle interferometry", "astrometry", "data analysis"],
      glyph: "stars",
    },
    {
      title: "Modern Portfolio Theory as a Vector Calculus Framework",
      venue: "MATH 285-3 project, Northwestern University",
      period: "May 2026",
      description:
        "Mean-variance optimization built from first principles, portfolio utility connected to vector calculus, and risk aversion reverse-optimized from the Northwestern Investment Management Group's actual portfolio.",
      url: "assets/publications/modern-portfolio-theory-vector-calculus.pdf",
      linkLabel: "read the project (pdf)",
      tags: ["modern portfolio theory", "vector calculus", "mean-variance", "python"],
      glyph: "frontier",
    },
  ],

  // "09 · Margins". Two lines of slowly drifting text.
  skills: ["Financial valuation", "Market research", "Data visualization", "FactSet", "Grata", "Tableau", "Figma", "Attio", "R", "STAN", "Python", "Microsoft Office", "Telugu", "Spanish (conversational)"],
  activities: ["NUIBC Early Insights Program", "Data Science & Analytics", "LEND Evanston", "Intramural volleyball", "Phi Kappa Psi"],

  // Tech stack (résumé "Additional" section). Used by Mars in the space version.
  stack: {
    languages: ["Python", "Java", "JavaScript", "SQL", "R", "Racket", "Go", "VBA"],
    frameworks: ["React", "FastAPI", "Node.js", "Express", "scikit-learn"],
    infrastructure: ["PostgreSQL", "Git", "AWS", "Azure", "Azure Data Lake", "WebSockets", "REST APIs", "CI/CD"],
  },

  // The featured build, in more detail than the Builds row below. Used by Mars.
  studiohone: {
    name: "StudioHone",
    line: "Quantitative risk mitigation tool for retail investors",
    url: "https://studiohone.com",
    paper: "assets/publications/modern-portfolio-theory-vector-calculus.pdf",
    notes: [
      "An equities and crypto engine combining Black-Litterman, covariance shrinkage, and constrained mean-variance optimization to turn investor views into portfolio weights and trade-level explanations.",
      "A rate-limited, resumable REST/WebSocket ingestion pipeline processing 22M market records.",
      "Shipped as a Python CLI, a React dashboard, and a Chrome extension, with 133 automated tests and CI.",
    ],
    facts: [
      { label: "input", value: "risk tier + company views" },
      { label: "output", value: "position weights + reasoning" },
      { label: "model", value: "mean-variance, equilibrium-anchored" },
      { label: "money", value: "paper only" },
    ],
  },

  // "10 · Builds".
  projects: [
    {
      title: "StudioHone",
      description: "Personalized portfolio optimization: a risk tier, a set of views, and exact position weights with reasoning. Paper trading only.",
      repo: "https://studiohone.com",
      linkLabel: "visit site",
      tags: ["black-litterman", "python", "alpaca paper api"],
    },
    {
      title: "NewsTech startup MVP",
      description: "An MVP built through ISBE Arch Startup Club and tested with three schools and 50+ potential clients.",
      repo: "https://github.com/AVcool3",
      linkLabel: "github",
      tags: ["startup", "mvp", "market research"],
    },
    {
      title: "This website",
      description: "Hand-built with plain HTML, CSS, and JavaScript. The stars are a canvas; the orbit and frontier are SVG.",
      repo: "https://github.com/AVcool3/AnvithVanukuri",
      linkLabel: "source",
      tags: ["html", "css", "javascript"],
    },
  ],
};
