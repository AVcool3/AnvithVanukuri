/* ==========================================================================
   js/data.js  —  THE CONTENT
   --------------------------------------------------------------------------
   Every word on the site that is "about you" lives in this one object.
   Both versions of the site read from it:
     - the space version   (index.html  -> js/core.js + js/planets/*.js)
     - the classic site    (classic.html -> script.js)
   so you only ever edit content here.

   `planets` on an experience says which planet(s) show it in the space version:
     "earth" = me + philosophy, "mars" = tech, "jupiter" = finance, "venus" = research.

   WRITING RULE for this file: plain statements of fact, in your own voice.
   No metaphors, no slogans, nothing here that isn't true of you.
   ========================================================================== */
export const profile = {
  name: "Anvith Vanukuri",

  // Shown as the small line above the name in the hero.
  location: "Evanston, Illinois",
  program: "MMSS + Computer Science, Northwestern",

  // The one-sentence statement under the name. Keep it short; it's set large.
  statement:
    "Northwestern student interested in Eastern philosophy, markets, and technology.",

  // "About". Each string becomes a paragraph. Shown on Earth ("About me") and
  // at the top of the classic site.
  about: [
    "I study Mathematical Methods in the Social Sciences and Computer Science at Northwestern. I'm particularly interested in quantitative research, portfolio construction, and financial technology.",
    "Before Northwestern, I worked on orbital estimation for binary star systems using Bayesian methods. Outside of finance and technology, I'm interested in Hindu philosophy, especially questions about dharma, morality, and suffering.",
  ],

  // The paragraph at the top of the Philosophy page (Earth) only.
  philosophy: {
    intro:
      "Most of the philosophy I read is Hindu: questions about dharma, morality, and suffering. I don't think karma alone explains suffering, and I agree with Joseph Dowd's reading of Krishna's choices in the Mahabharata as maximizing dharma.",
  },

  // "Reading". One row per book: title, author, theme.
  // `take` is an optional personal note ("" hides it). To show a one-line
  // description on a book, add `idea: "..."` to it; both versions pick it up.
  books: [
    { title: "Bhagavad Gita", by: "attributed to Vyasa", theme: "dharma", take: "" },
    { title: "Inferno", by: "Dante Alighieri · c. 1320", theme: "justice", take: "" },
    { title: "Caste", by: "Isabel Wilkerson · 2020", theme: "society", take: "" },
    { title: "Gang Leader for a Day", by: "Sudhir Venkatesh · 2008", theme: "society", take: "" },
    { title: "The Courage to Be Disliked", by: "Ichiro Kishimi & Fumitake Koga · 2013", theme: "self", take: "" },
    { title: "The Physics of Wall Street", by: "James Owen Weatherall · 2013", theme: "markets", take: "" },
    { title: "The Beginning of Infinity", by: "David Deutsch · 2011", theme: "knowledge", take: "" },
  ],

  // "Philosophy". Each entry: the question the author asks, then your own view.
  // `question` is the AUTHOR's question; `take` is YOUR view (a few sentences
  // is fine; "" hides it). `url` "" hides the link.
  readings: [
    {
      title: "Maximizing Dharma: Krsna's Consequentialism in the Mahabharata",
      meta: "Joseph Dowd · 2011",
      question: "Can Krishna's apparently immoral actions be justified by maximizing dharma?",
      take: "I agree with Dowd.",
      url: "https://philarchive.org/rec/DOWMDK",
    },
    {
      title: "Is the Theory of Karman the Solution to the Problem of Evil?",
      meta: "Elisa Freschi · 2021",
      question: "Does karma actually reconcile divine goodness with suffering?",
      take: "No. Karma alone isn't enough to explain suffering.",
      url: "https://www.mdpi.com/2077-1444/12/10/862",
    },
    {
      title: "The Origins of Evil in Hindu Mythology",
      meta: "Wendy Doniger O'Flaherty · 1976 · book",
      question: "Where does evil come from in Hindu myth, and why do the texts give so many different answers?",
      take: "",
      url: "",
    },
  ],

  // "Markets". Summarized from github.com/AVcool3/Writeups-Pitches.
  // `thesis` is the line at the top. `disclaimer` is the small print underneath.
  // Each pitch: `tags` = [side, date]. side is "long", "short" or "writeup".
  // `url` "" shows the pitch with no link.
  markets: {
    thesis: "A theme that recurs in my research: the gap between the headline and what's actually locked in.",
    disclaimer: "Summaries of my own pitches and write-ups. Prices and figures are as of each pitch's date. These are not current recommendations or investment advice.",
    pitches: [
      { title: "Anthropic's IPO isn't the neocloud windfall it looks like", description: "Anthropic's S-1/A names about $206B of compute contracts with GPU clouds, but by my count only about $6B is firm, meaning non-cancelable. I argue the better trade is Anthropic itself rather than the neoclouds.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/writeups/2026-11-27_Anthropic_IPO_Neocloud", tags: ["writeup", "nov 2026"] },
      { title: "CoreWeave (CRWV)", description: "A group pitch. CoreWeave is the largest neocloud, but it rents its data centers, Microsoft was 67% of its 2025 revenue, and it had $47.5B of debt at September 30, 2026.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-11_CRWV_CoreWeave", tags: ["short", "nov 2026"] },
      { title: "Stellantis (STLA)", description: "My read was that North American shipments went to dealer lots and rental fleets more than to retail buyers, which put me about €2.6bn below consensus on 2027 North American adjusted operating income. The position is mostly covered.", url: "", tags: ["short", "nov 2026"] },
      { title: "Credo Technology (CRDO)", description: "Long at $136.50 with a 12-month target of $180 (November 8, 2026). Credo makes the active copper cables that connect GPUs in AI data centers. A failed link idles GPUs worth more than the cable, so buyers pay for reliability, and I expect Credo's roughly 90% share and 68% gross margin to hold at the next speed, 1.6T.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-11-08_CRDO_Credo_Long", tags: ["long", "nov 2026"] },
      { title: "Corteva (CTVA)", description: "Long at $80.53 with a $92.81 target (September 20, 2026), with the Materials Team of the Balyasny Student Investment Fund. Two parts: improved farming conditions should lift two-year revenue growth, and the split into Vylor (seed) and New Corteva (crop protection) separates the seed business from herbicide litigation.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-09-20_CTVA_Corteva_Long", tags: ["long", "sep 2026"] },
      { title: "Figma (FIG)", description: "At the time of the pitch the stock was down about 80% from its post-IPO peak on fears that AI would commoditize design tools. The case: workflow integration, collaboration, and switching costs protect the business, with AI credits and usage pricing as margin upside.", url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-08_FIG_Figma_Long", tags: ["long", "aug 2026"] },
    ],
  },

  // Links. `hero: true` shows the link under the hero statement on the classic site.
  // Everything here also appears in the contact list of both versions.
  socials: [
    { label: "Email", handle: "AnvithV@u.northwestern.edu", url: "mailto:AnvithV@u.northwestern.edu", hero: true },
    { label: "LinkedIn", handle: "anvith-vanukuri", url: "https://www.linkedin.com/in/anvith-vanukuri/", hero: true },
    { label: "GitHub", handle: "AVcool3", url: "https://github.com/AVcool3", hero: true },
    { label: "Instagram", handle: "anvithv31", url: "https://www.instagram.com/anvithv31/", hero: false },
  ],

  // "Coursework". Titles only. (An optional `note: "..."` on a course shows beside it.)
  courses: [
    { title: "Data Structures and Algorithms" },
    { title: "AI Algorithms" },
    { title: "Game Theory" },
    { title: "Decision-Making" },
    { title: "Microeconomics" },
    { title: "Linear Algebra" },
    { title: "Multivariable Calculus" },
  ],

  // "Experience". Order here doesn't matter: the renderers sort by `period`
  // (newest first) by reading the first "Month YYYY" in the string.
  // - `upcoming: true` shows a small "upcoming" badge.
  // - `planets` = where the role appears in the space version (see the top of this file).
  // - `notesOn` (optional) = which bullets each planet shows, by position (0 = first).
  //   Use it when a role is on two planets, so each shows only its own side.
  //   The classic site always shows every bullet.
  experiences: [
    {
      role: "Incoming Quantitative Research Intern",
      organization: "Equi",
      planets: ["jupiter"],
      location: "New York, NY",
      period: "January 2027",
      upcoming: true,
      notes: [
        "Expected to conduct research on portfolio optimization and risk management strategies for a multi-strategy hedge fund.",
      ],
    },
    {
      role: "Quantitative Research Intern",
      organization: "InPlay Global",
      planets: ["jupiter", "mars"],
      location: "Chicago, IL",
      period: "August 2026 – September 2026",
      notes: [
        "Developer and researcher on a new Performance Securities Exchange backed by MEMX and tZERO.",
        "Built market-order execution logic in Go and Java: price-time priority matching and partial fills.",
        "Added balance checks and notional order limits that stop trades exceeding available funds or new-user exposure thresholds.",
        "Implemented and tested LMSR and Avellaneda–Stoikov options market-making models in trading simulations, tuning liquidity sensitivity and inventory-based quote adjustments to evaluate their effect on bid/ask spreads and P&L.",
      ],
      notesOn: { mars: [0, 1, 2], jupiter: [0, 3] },
    },
    {
      role: "Materials Captain & Student Investment Fund Analyst",
      organization: "Balyasny Student Investment Fund",
      planets: ["jupiter"],
      location: "Chicago, IL",
      period: "March 2026 – Present",
      notes: [
        "Lead a team of 12 students that values, pitches, and sizes materials positions for a $100k long/short student portfolio.",
        "Trained for 40 weeks by Balyasny Asset Management analysts on business research and long/short equity strategy.",
        "Built farmer TAM and income models for a long on Corteva (CTVA), using satellite imagery and FireCrawl.",
        "Pitched a capital structure trade on CoreWeave (CRWV): its debt looked mispriced relative to option premiums inflated by neocloud demand. Structured a hedge using Nebius (NBIS) and prediction-market contracts.",
      ],
    },
    {
      role: "M&A Product Engineering Intern",
      organization: "AJ Gallagher & Co.",
      planets: ["mars"],
      location: "Rolling Meadows, IL",
      period: "May 2026 – July 2026",
      notes: [
        "Built Python/Azure Data Lake pipelines for claims analytics across 10K+ documents and 259 acquisitions.",
        "Built a React/SharePoint M&A diligence console that centralizes IT/HR workflows across 2,120 employees.",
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
        "Built a revision-history viewer for PLC code with FastAPI and Git: REST endpoints serve commit metadata and code diffs to an interactive interface.",
        "Built the company website and supported technical demos of manufacturing SaaS workflows, helping secure the company's first Fortune 500 client.",
      ],
    },
  ],

  // "Research". Sorted newest first by `period`. `glyph` picks the small drawing
  // on the classic site ("stars" or "frontier") and which Venus page shows it.
  // `authors` is the author list as printed on the paper.
  publications: [
    {
      title: "Estimating Orbital Parameters for Visual Double Stars",
      authors: "A. Vanukuri, T.S. Banks, E. Budding, M.D. Rhodes, M. Ersteniuk",
      venue: "Open European Journal on Variable Stars",
      period: "January 2025",
      description:
        "Hamiltonian Monte Carlo applied to historical measurements of nine visual double stars, including Sirius and α Centauri, to estimate their orbital parameters. The estimates agree well with those adopted by the Washington Double Star catalog.",
      url: "assets/publications/estimating-orbital-parameters-visual-double-stars.pdf",
      linkLabel: "read the paper (pdf)",
      tags: ["Hamiltonian Monte Carlo", "Bayesian optimization", "Stan"],
      glyph: "stars",
    },
    {
      title: "Speckle Interferometry of WDS 21555+1053, WDS 19594+3206, and WDS 20213+0250",
      authors: "N. Bettwy, J. Yang, A. Vanukuri, P. Boyce",
      venue: "Boyce Astro Research Observatory",
      period: "2024",
      description:
        "Measured the angular separation and position angle of three binary systems with speckle interferometry, then compared the measurements against the orbits published in the Sixth Orbital Catalog.",
      url: "assets/publications/speckle-interferometry-binary-stars.pdf",
      linkLabel: "read the paper (pdf)",
      tags: ["speckle interferometry", "astrometry"],
      glyph: "stars",
    },
    {
      title: "Modern Portfolio Theory as a Vector Calculus Framework",
      authors: "Tae Kim, Anvith Vanukuri",
      venue: "MATH 285-3 class project, Northwestern University",
      period: "May 2026",
      description:
        "A class research project, not a published paper. It builds mean-variance optimization from first principles, uses scalar line integrals to compute average utility across two-asset allocations, and reverse-optimizes the risk aversion implied by the Northwestern Investment Management Group's portfolio.",
      url: "assets/publications/modern-portfolio-theory-vector-calculus.pdf",
      linkLabel: "read the project (pdf)",
      tags: ["mean-variance optimization", "vector calculus", "Python"],
      glyph: "frontier",
    },
  ],

  // The short background paragraph above the astronomy papers (Venus).
  research: {
    astronomy:
      "Both papers are from high school. For the first, I wrote the code that fits orbits to historical measurements of nine visual double stars using Hamiltonian Monte Carlo, and compared the estimates with the Washington Double Star catalog. For the second, three of us measured the angular separation and position angle of three binary systems using speckle interferometry on the Boyce Astro Research Observatory's telescope.",
  },

  // "Skills & Activities" on the classic site; "Activities" on Earth.
  skills: ["Financial valuation", "Market research", "Data visualization", "FactSet", "Grata", "Tableau", "Figma", "Attio", "Stan", "Microsoft Office"],
  languages: ["Telugu", "Spanish (conversational)"], // spoken languages
  activities: ["Northwestern Investment Management Group", "NUIBC Early Insights Program", "Data Science & Analytics", "LEND Evanston", "Intramural volleyball", "Phi Kappa Psi"],

  // Tech stack (résumé "Additional" section). Shown on Mars and on the classic site.
  stack: {
    languages: ["Python", "Java", "JavaScript", "SQL", "R", "Racket", "Go", "VBA"],
    frameworks: ["React", "FastAPI", "Node.js", "Express", "scikit-learn"],
    infrastructure: ["PostgreSQL", "AWS", "Azure (incl. Data Lake)", "WebSockets", "REST APIs", "Git", "CI/CD"],
  },

  // The featured project, in more detail than its row in `projects`. Shown on Mars.
  // `facts`: "input", "model" and "output" fill the three boxes of the diagram;
  // any other fact is listed underneath it.
  studiohone: {
    name: "StudioHone",
    line: "A portfolio optimization engine that translates investor views and risk preferences into constrained asset allocations and hedge recommendations.",
    url: "https://studiohone.com",
    paper: "assets/publications/modern-portfolio-theory-vector-calculus.pdf",
    notes: [
      "An equities and crypto engine combining Black-Litterman, covariance shrinkage, and constrained mean-variance optimization to turn investor views into portfolio weights and trade-level explanations.",
      "A rate-limited, resumable REST/WebSocket ingestion pipeline processing 22M market records.",
      "Shipped as a Python CLI, a React dashboard, and a Chrome extension, with 133 automated tests and CI.",
    ],
    facts: [
      { label: "input", value: "risk tier + company views" },
      { label: "model", value: "Black-Litterman + constrained mean-variance" },
      { label: "output", value: "position weights + reasoning" },
      { label: "execution", value: "paper trading" },
    ],
  },

  // "Projects". `repo` "" shows the project with no link.
  projects: [
    {
      title: "StudioHone",
      description: "Portfolio optimization: a risk tier and a set of company views go in, position weights with reasoning come out. Paper trading only.",
      repo: "https://studiohone.com",
      linkLabel: "visit site",
      tags: ["Black-Litterman", "Python", "Alpaca paper API"],
    },
    {
      title: "NewsTech startup MVP",
      description: "An MVP built through the ISBE Arch Startup Club and tested with three schools and 50+ potential clients.",
      repo: "",
      linkLabel: "",
      tags: ["startup", "MVP"],
    },
    {
      title: "This website",
      description: "A 3D solar system in the browser, built with Three.js and plain HTML, CSS, and JavaScript, with no build step. Each planet is made of instanced cubes. There is also a classic scroll version.",
      repo: "https://github.com/AVcool3/AnvithVanukuri",
      linkLabel: "source",
      tags: ["Three.js", "JavaScript", "CSS"],
    },
  ],
};

/**
 * The bullets of one experience that a given planet should show.
 * If the role has no `notesOn` entry for that planet, every bullet is returned.
 *   notesFor(role, "mars")  ->  ["Built ...", "Added ..."]
 */
export function notesFor(role, planet) {
  const picks = role.notesOn?.[planet];
  return picks ? picks.map((i) => role.notes[i]).filter(Boolean) : role.notes;
}
