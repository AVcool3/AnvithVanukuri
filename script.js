const profile = {
  name: "Anvith Vanukuri",
  initials: "AV",
  summary:
    "I am a Northwestern University student studying Mathematical Methods in the Social Sciences and Computer Science, with interests across FinTech, AI, financial services, and the technology stack.",
  // About section text (one paragraph). Edit freely.
  about:
    "Most of the questions I care about come from Hindu philosophy: what duty asks of you, why people suffer, and whether a good outcome can justify a bad act. I don't think karma alone explains suffering, and I side with Joseph Dowd that Krishna's hardest choices in the Mahabharata make sense once you read him as maximizing dharma. Markets raise a similar question for me: when I pitch a stock, I look for the gap between the headline number and what's actually locked in.",
  // ── Bookshelf ──
  // idea: the idea that stuck. take: optional personal note ("" hides it).
  books: [
    {
      title: "Bhagavad Gita",
      meta: "Attributed to Vyasa",
      idea: "Krishna tells Arjuna to do his duty and let go of what the results will be. You owe the world your action, not the outcome you were hoping for.",
      take: "",
      tags: ["Dharma"],
    },
    {
      title: "Inferno",
      meta: "Dante Alighieri · c. 1320",
      idea: "In Dante's hell every punishment mirrors its sin. The sin itself becomes permanent; nothing is added from outside.",
      take: "",
      tags: ["Justice"],
    },
    {
      title: "Caste",
      meta: "Isabel Wilkerson · 2020",
      idea: "American racism works like a caste system: a hidden ranking that people enforce without ever being told to.",
      take: "",
      tags: ["Society"],
    },
    {
      title: "Gang Leader for a Day",
      meta: "Sudhir Venkatesh · 2008",
      idea: "A sociology student spends years inside a Chicago gang and finds an economy with its own taxes, management, and rules.",
      take: "",
      tags: ["Society"],
    },
    {
      title: "The Courage to Be Disliked",
      meta: "Ichiro Kishimi & Fumitake Koga · 2013",
      idea: "Your past doesn't decide who you are. Being free means accepting that some people won't like you for it.",
      take: "",
      tags: ["Self"],
    },
    {
      title: "The Physics of Wall Street",
      meta: "James Owen Weatherall · 2013",
      idea: "Physicists' models changed finance. They break when people forget what the models assume.",
      take: "",
      tags: ["Markets"],
    },
    {
      title: "The Beginning of Infinity",
      meta: "David Deutsch · 2011",
      idea: "Progress comes from good explanations, ones that are hard to vary, and there's no limit to how far that can go.",
      take: "",
      tags: ["Knowledge"],
    },
  ],
  // ── Papers ──
  // question: the paper's central question. take: your answer ("" hides it). url: "" hides the button.
  papers: [
    {
      title: "Maximizing Dharma: Krsna's Consequentialism in the Mahabharata",
      meta: "Paper · Joseph Dowd, 2011",
      question: "Can Krishna's apparently immoral actions be justified by maximizing dharma?",
      take: "Yes. I agree with Dowd.",
      url: "https://philarchive.org/rec/DOWMDK",
      tags: ["Dharma", "Consequentialism"],
    },
    {
      title: "Is the Theory of Karman the Solution to the Problem of Evil?",
      meta: "Paper · Elisa Freschi, 2021",
      question: "Does karma actually reconcile divine goodness with suffering?",
      take: "No. Karma alone isn't enough to explain suffering.",
      url: "https://www.mdpi.com/2077-1444/12/10/862",
      tags: ["Karma", "Problem of Evil"],
    },
    {
      title: "The Origins of Evil in Hindu Mythology",
      meta: "Book · Wendy Doniger O'Flaherty, 1976",
      question: "Where does evil come from in Hindu myth, and why do the texts give so many different answers?",
      take: "",
      url: "",
      tags: ["Mythology", "Problem of Evil"],
    },
  ],
  // ── Markets ── (summarized from github.com/AVcool3/Writeups-Pitches)
  markets: {
    thesis:
      "I look for the gap between the headline and what's actually locked in. My shorts are companies whose headline is bigger than what's firm: borrowed money, rented capacity, or inventory sitting on dealer lots. My longs own the whole system their customers depend on.",
    // call goes in the tags; url is the "Read the Pitch" button.
    pitches: [
      {
        title: "Anthropic's IPO Isn't the Neocloud Windfall It Looks Like",
        meta: "Nov 2026 · Writeup",
        summary: "About $206B of Anthropic's compute commitments are with GPU clouds, but only about $6B is firm. The better trade is Anthropic itself.",
        url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/writeups/2026-11-27_Anthropic_IPO_Neocloud",
        tags: ["Thesis", "AI Infrastructure"],
      },
      {
        title: "CoreWeave (CRWV)",
        meta: "Nov 2026 · Group pitch",
        summary: "The largest neocloud, but it rents its data centers, depends on a few customers, and carries $47.5B of debt.",
        url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-11_CRWV_CoreWeave",
        tags: ["Short", "Neocloud"],
      },
      {
        title: "Stellantis (STLA)",
        meta: "Nov 2026",
        summary: "North American demand is weaker than it looks. Shipments went to dealer lots and rental fleets, not retail buyers.",
        url: "https://github.com/AVcool3/Writeups-Pitches",
        tags: ["Short", "Autos"],
      },
      {
        title: "Credo Technology (CRDO)",
        meta: "Nov 2026",
        summary: "Hyperscalers buy uptime, not copper. Credo owns the whole link, so its ~90% share and 68% gross margin hold.",
        url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-11-08_CRDO_Credo_Long",
        tags: ["Long", "Semis"],
      },
      {
        title: "Corteva (CTVA)",
        meta: "Sep 2026 · Balyasny SIF",
        summary: "Better farming conditions speed up revenue growth, and the seed / crop protection split shields seed from herbicide litigation.",
        url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-09-20_CTVA_Corteva_Long",
        tags: ["Long", "Materials"],
      },
      {
        title: "Figma (FIG)",
        meta: "Aug 2026",
        summary: "Down ~80% on AI fears, but switching costs and its role as the system of design defend it.",
        url: "https://github.com/AVcool3/Writeups-Pitches/tree/main/pitches/2026-08_FIG_Figma_Long",
        tags: ["Long", "Software"],
      },
    ],
  },
  socials: [
    {
      label: "LinkedIn",
      icon: "in",
      url: "https://www.linkedin.com/in/anvith-vanukuri/",
      featured: true,
      primary: true,
    },
    {
      label: "Instagram",
      icon: "IG",
      url: "https://www.instagram.com/anvithv31/",
      featured: true,
    },
    {
      label: "Email",
      icon: "@",
      url: "mailto:AnvithV@u.northwestern.edu",
      featured: true,
    },
    {
      label: "GitHub",
      icon: "GH",
      url: "https://github.com/AVcool3",
      featured: false,
    },
  ],
  courses: [
    {
      title: "Game Theory",
      description: "Strategic decision-making, incentives, competition, and applied economic reasoning.",
      skills: ["Strategy", "Markets", "Incentives"],
    },
    {
      title: "Decision-Making",
      description: "Frameworks for analyzing choices, uncertainty, and tradeoffs in social science contexts.",
      skills: ["Analysis", "Uncertainty", "Judgment"],
    },
    {
      title: "Microeconomics",
      description: "Consumer behavior, firm decisions, market structures, and economic modeling.",
      skills: ["Economics", "Modeling", "Markets"],
    },
    {
      title: "Linear Algebra",
      description: "Vector spaces, matrices, transformations, and foundations for quantitative modeling.",
      skills: ["Matrices", "Models", "Computation"],
    },
    {
      title: "Multivariable Calculus",
      description: "Optimization, derivatives, integrals, and mathematical tools for higher-dimensional systems.",
      skills: ["Optimization", "Calculus", "Quantitative"],
    },
    {
      title: "Spanish",
      description: "Conversational Spanish coursework supporting communication across cultures and teams.",
      skills: ["Spanish", "Communication", "Culture"],
    },
  ],
  experiences: [
    {
      role: "M&A & Product Intern",
      organization: "AJ Gallagher & Co. | Rolling Meadows, IL",
      period: "June 2026 - September 2026",
      description: ["Incoming internship focused on M&A and product work."],
    },
    {
      role: "GTM Lead",
      organization: "Spyke Automation | Evanston, IL",
      period: "May 2026 - Present",
      description: [
        "Lead go-to-market work for a Northwestern Garage-backed manufacturing SaaS company.",
        "Helped bring a ladder-logic debugging tool to its first signed client.",
      ],
    },
    {
      role: "Materials Captain & Long/Short Equity Student Investment Fund Member",
      organization: "Balyasny Asset Management | Chicago, IL",
      period: "March 2026 - Present",
      description: [
        "Led 12 students to value, pitch, and size materials stock purchases for a $100k student portfolio.",
        "Completed training from BAM employees on portfolio management practices and long/short equity strategies.",
        "Tracked and presented structural and tactical strategies for Texas Pacific Land Corp. and Martin Marietta.",
      ],
    },
    {
      role: "Analyst & Pitch Group Member",
      organization: "Northwestern Investment Management Group | Evanston, IL",
      period: "January 2026 - Present",
      description: [
        "Completed Excel-based financial valuation training covering industry tailwinds, market trends, DCFs, comparable company analysis, and accounting.",
        "Created terminal value projections for Credo AI and supported a long pitch centered on data-center expansion and horizontal integration opportunities.",
      ],
    },
    {
      role: "Winter Private Equity Analyst",
      organization: "TEO Capital Partners | Miami, FL",
      period: "November 2025 - February 2026",
      description: [
        "Performed diligence on a SaaS energy CIM by evaluating recurring revenue quality, EBITDA adjustments, margins, concentration, and working capital.",
        "Built a basic LBO to assess leverage and IRR sensitivity.",
        "Researched 300+ bootstrapped NDT companies through Grata, contributing to a list of 10 potential LBO targets.",
      ],
    },
    {
      role: "Sales/Marketing & Data Analyst",
      organization: "SkyZone Trampoline Park | Schaumburg, IL",
      period: "November 2024 - September 2025",
      description: [
        "Created Tableau market visualizations to identify high-opportunity segments, supporting five targeted events with 2,000+ attendees.",
        "Sold 300+ memberships, maintained a retention rate above 50%, and led sales performance through high-volume guest engagement.",
      ],
    },
    {
      role: "President & Project Lead",
      organization: "ISBE Arch Startup Club | Evanston, IL",
      period: "October 2025 - Present",
      description: [
        "Lead entrepreneurship training, speaker events, and applications for a selective 30-member organization.",
        "Founded and led a three-member NewsTech startup, creating an MVP tested by three schools and 50+ potential clients.",
        "Presented market sizing, competitive analysis, and long-term growth projections to the club.",
      ],
    },
    {
      role: "Head Author",
      organization: "Harper College Astronomy & Physics Lab | Palatine, IL",
      period: "October 2023 - November 2024",
      description: [
        "Published and presented work on using Bayesian optimization to model double-star orbits with Monte Carlo methods in R.",
      ],
    },
  ],
  publications: [
    {
      title: "Estimating Orbital Parameters for Visual Double Stars",
      venue: "Open European Journal on Variable Stars",
      period: "January 2025",
      description:
        "Applied Hamiltonian Monte Carlo and Bayesian optimization methods to estimate orbital parameters for nine visual double-star systems, validating results against Washington Double Star catalog values.",
      url: "assets/publications/estimating-orbital-parameters-visual-double-stars.pdf",
      linkLabel: "Read Publication",
      skills: ["Bayesian Optimization", "Hamiltonian Monte Carlo", "STAN", "Astronomy"],
    },
    {
      title:
        "Speckle Interferometry of WDS 21555+1053, WDS 19594+3206, and WDS 20213+0250 Binary Star Systems",
      venue: "Boyce Astro Research Observatory / Astronomy research",
      period: "2024",
      description:
        "Measured binary-star separation angles and distances using speckle interferometry, then compared observations against published orbital catalogs to evaluate orbit fit.",
      url: "assets/publications/speckle-interferometry-binary-stars.pdf",
      linkLabel: "Read Paper",
      skills: ["Astronomy", "Speckle Interferometry", "Astrometry", "Data Analysis"],
    },
    {
      title:
        "Modern Portfolio Theory as a Vector Calculus Framework: Risk Aversion in Northwestern Investment Management Group's Portfolio",
      venue: "MATH 285-3 Project, Northwestern University",
      period: "May 2026",
      description:
        "Developed mean-variance optimization from first principles, connected portfolio utility to vector calculus, and reverse-optimized risk aversion in NIMG's portfolio.",
      url: "assets/publications/modern-portfolio-theory-vector-calculus.pdf",
      linkLabel: "Read Project",
      skills: ["Modern Portfolio Theory", "Vector Calculus", "Mean-Variance Optimization", "Python"],
    },
  ],
  skills: [
    "Telugu",
    "Spanish (Conversational)",
    "FactSet",
    "Microsoft Office",
    "Grata",
    "Basic R",
    "STAN for Academia",
    "Tableau",
    "Figma",
    "Attio",
    "Financial Valuation",
    "Market Research",
    "Data Visualization",
  ],
  activities: [
    "NUIBC Early Insights Program",
    "Data Science & Analytics",
    "LEND Evanston",
    "Intramural Volleyball",
    "Phi Kappa Psi",
  ],
  interests: [
    "FinTech",
    "AI",
    "Prediction Markets",
    "Financial Services",
    "Volleyball",
    "Animal Pencil Sketching",
    "Chicago Bears",
    "Hula-Hooping",
    "ORod",
    "Eastern Philosophy",
  ],
  projects: [
    {
      title: "Personal Website",
      description:
        "A responsive portfolio built with HTML, CSS, and JavaScript to showcase coursework, experience, skills, interests, and projects.",
      repo: "https://github.com/AVcool3/AnvithVanukuri",
      skills: ["HTML", "CSS", "JavaScript"],
    },
    {
      title: "Project Archive",
      description:
        "A place to feature future FinTech, AI, data, and software projects connected directly to GitHub repositories.",
      repo: "https://github.com/AVcool3",
      skills: ["FinTech", "AI", "Data"],
    },
    {
      title: "NewsTech Startup MVP",
      description:
        "A startup MVP created through ISBE Arch Startup Club and tested with three schools and 50+ potential clients.",
      repo: "https://github.com/AVcool3",
      skills: ["Startup", "MVP", "Market Research"],
    },
  ],
};

const byId = (id) => document.getElementById(id);
// Questions the hero pill types out. Add, remove, or reorder freely.
const typewriterPhrases = [
  "Can a wrong act serve dharma?",
  "If not karma, why do people suffer?",
  "Is being disliked the price of freedom?",
  "Is there a limit to what we can explain?",
  "What's actually locked in?",
];

function createLink({ label, url }, className, text = label) {
  const link = document.createElement("a");
  link.className = className;
  link.href = url;
  link.textContent = text;

  if (!url.startsWith("mailto:")) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  return link;
}

function createTags(skills) {
  const tags = document.createElement("ul");
  tags.className = "tag-list";

  skills.forEach((skill) => {
    const tag = document.createElement("li");
    tag.className = "tag";
    tag.textContent = skill;
    tags.appendChild(tag);
  });

  return tags;
}

function renderSocialLinks() {
  const socialContainer = byId("social-links");
  const contactContainer = byId("contact-links");
  const actionsContainer = byId("hero-actions");

  profile.socials.forEach((social) => {
    if (socialContainer) {
      const socialLink = createLink(social, "social-link", social.icon);
      socialLink.setAttribute("aria-label", social.label);
      socialContainer.appendChild(socialLink);
    }

    const contactLink = createLink(social, "button", social.label);
    contactContainer.appendChild(contactLink);

    if (social.featured) {
      const action = createLink(social, social.primary ? "button primary" : "button");
      actionsContainer.appendChild(action);
    }
  });
}

function renderCourses() {
  const courseList = byId("course-list");

  profile.courses.forEach((course) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${course.title}</h3>
      <p>${course.description}</p>
    `;
    card.appendChild(createTags(course.skills));
    courseList.appendChild(card);
  });
}

function renderExperience() {
  const experienceList = byId("experience-list");

  profile.experiences.forEach((experience) => {
    const item = document.createElement("article");
    item.className = "timeline-item";
    item.innerHTML = `
      <p class="timeline-meta">${experience.period} | ${experience.organization}</p>
      <h3>${experience.role}</h3>
    `;
    item.appendChild(createDescriptionList(experience.description));
    experienceList.appendChild(item);
  });
}

function renderPublications() {
  const publicationList = byId("publication-list");

  profile.publications.forEach((publication) => {
    const card = document.createElement("article");
    card.className = "card publication-card";
    card.innerHTML = `
      <p class="card-meta">${publication.period} | ${publication.venue}</p>
      <h3>${publication.title}</h3>
      <p>${publication.description}</p>
    `;
    card.appendChild(createTags(publication.skills));

    if (publication.url) {
      card.appendChild(
        createLink({ label: publication.linkLabel || "Read Paper", url: publication.url }, "button"),
      );
    }

    publicationList.appendChild(card);
  });
}

function createDescriptionList(descriptions) {
  if (descriptions.length === 1) {
    const paragraph = document.createElement("p");
    paragraph.textContent = descriptions[0];
    return paragraph;
  }

  const list = document.createElement("ul");
  list.className = "detail-list";

  descriptions.forEach((description) => {
    const item = document.createElement("li");
    item.textContent = description;
    list.appendChild(item);
  });

  return list;
}

function renderHighlights() {
  const highlightGroups = [
    {
      title: "Skills",
      description: "Finance, data, language, design, and productivity tools from my resume.",
      items: profile.skills,
    },
    {
      title: "Activities",
      description: "Campus programs and organizations where I am involved.",
      items: profile.activities,
    },
  ];
  const highlightList = byId("highlight-list");

  highlightGroups.forEach((group) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${group.title}</h3>
      <p>${group.description}</p>
    `;
    card.appendChild(createTags(group.items));
    highlightList.appendChild(card);
  });
}

function renderProjects() {
  const projectList = byId("project-list");

  profile.projects.forEach((project) => {
    const card = document.createElement("article");
    card.className = "card project-card";
    card.innerHTML = `
      <h3>${project.title}</h3>
      <p>${project.description}</p>
    `;
    card.appendChild(createTags(project.skills));
    card.appendChild(createLink({ label: "View Repository", url: project.repo }, "button"));
    projectList.appendChild(card);
  });
}

// Bookshelf: one card per book. Uses the same .card style as Coursework.
function renderBooks() {
  const bookList = byId("book-list");

  profile.books.forEach((book) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <p class="card-meta">${book.meta}</p>
      <h3>${book.title}</h3>
      <p>${book.idea}</p>
      ${book.take ? `<p><strong>My take:</strong> ${book.take}</p>` : ""}
    `;
    card.appendChild(createTags(book.tags));
    bookList.appendChild(card);
  });
}

// Papers: central question + my take. Uses the Publications card style.
function renderPapers() {
  const paperList = byId("paper-list");

  profile.papers.forEach((paper) => {
    const card = document.createElement("article");
    card.className = "card publication-card";
    card.innerHTML = `
      <p class="card-meta">${paper.meta}</p>
      <h3>${paper.title}</h3>
      <p><strong>Central question:</strong> ${paper.question}</p>
      ${paper.take ? `<p><strong>My take:</strong> ${paper.take}</p>` : ""}
    `;
    card.appendChild(createTags(paper.tags));

    if (paper.url) {
      card.appendChild(createLink({ label: "Read Paper", url: paper.url }, "button"));
    }

    paperList.appendChild(card);
  });
}

// Markets: thesis paragraph + one card per pitch. Uses the Projects card style.
function renderMarkets() {
  byId("market-thesis").textContent = profile.markets.thesis;
  const pitchList = byId("pitch-list");

  profile.markets.pitches.forEach((pitch) => {
    const card = document.createElement("article");
    card.className = "card project-card";
    card.innerHTML = `
      <p class="card-meta">${pitch.meta}</p>
      <h3>${pitch.title}</h3>
      <p>${pitch.summary}</p>
    `;
    card.appendChild(createTags(pitch.tags));
    card.appendChild(createLink({ label: "Read the Pitch", url: pitch.url }, "button"));
    pitchList.appendChild(card);
  });
}

function setupTypewriter() {
  const text = byId("typewriter-text");
  const control = byId("typewriter-control");
  let phraseIndex = 0;
  let characterIndex = typewriterPhrases[0].length;
  let isDeleting = false;
  text.textContent = typewriterPhrases[0];

  const type = () => {
    const phrase = typewriterPhrases[phraseIndex];
    const nextText = phrase.slice(0, characterIndex);
    text.textContent = nextText;

    if (!isDeleting && characterIndex <= phrase.length) {
      characterIndex += 1;
    } else if (isDeleting && characterIndex >= 0) {
      characterIndex -= 1;
    }

    if (characterIndex > phrase.length) {
      isDeleting = true;
      window.setTimeout(type, 1300);
      return;
    }

    if (characterIndex < 0) {
      isDeleting = false;
      phraseIndex = (phraseIndex + 1) % typewriterPhrases.length;
      characterIndex = 0;
    }

    window.setTimeout(type, isDeleting ? 42 : 78);
  };

  control.addEventListener("click", () => {
    phraseIndex = (phraseIndex + 1) % typewriterPhrases.length;
    characterIndex = typewriterPhrases[phraseIndex].length;
    isDeleting = false;
    text.textContent = typewriterPhrases[phraseIndex];
  });

  type();
}

function setupNavigation() {
  const toggle = document.querySelector(".menu-toggle");
  const navLinks = byId("nav-links");

  toggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target.matches("a")) {
      navLinks.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

function renderProfile() {
  byId("profile-name").textContent = profile.name;
  byId("profile-summary").textContent = profile.summary;
  byId("about-text").textContent = profile.about;
  byId("current-year").textContent = new Date().getFullYear();
}

renderProfile();
renderSocialLinks();
renderBooks();
renderPapers();
renderMarkets();
renderCourses();
renderExperience();
renderPublications();
renderHighlights();
renderProjects();
setupTypewriter();
setupNavigation();
