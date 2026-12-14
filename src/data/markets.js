// ─────────────────────────────────────────────────────────────
// markets.js: "How I think about markets", summarized from the
// Writeups-Pitches repo (github.com/AVcool3/Writeups-Pitches).
// ─────────────────────────────────────────────────────────────

const REPO = "https://github.com/AVcool3/Writeups-Pitches";

// The one-line thesis that sits at the top of the section.
export const marketThesis =
  "Look for the gap between the headline and what's actually locked in.";

// Short paragraphs under the thesis.
export const marketNotes = [
  "Most of my pitches start with a number everyone repeats, like a backlog, a commitment or a shipment count. Then I ask how much of it is actually committed.",
  "My shorts are companies whose headline is bigger than what's firm: borrowed money, rented capacity, or inventory sitting on dealer lots. My longs are companies that own the whole system their customers depend on, which makes them hard to replace.",
];

// Charts. Each chart has its own unit, so each gets its own axis (never two scales on one chart).
//   value:     where the bar ends
//   low:       optional; if present the bar is drawn solid to `low` and faded from low to value (a range)
//   label:     the number printed at the bar's end
//   emphasis:  true = accent color (the "what's real" bar); false = muted gray (the headline)
export const charts = [
  {
    id: "anthropic",
    title: "Anthropic's GPU-cloud compute commitments",
    subtitle: "Headline vs. firm, $ billions",
    source: { label: "Anthropic IPO writeup, Nov 2026", url: `${REPO}/tree/main/writeups/2026-11-27_Anthropic_IPO_Neocloud` },
    unit: "$B",
    max: 220,
    ticks: [0, 50, 100, 150, 200],
    rows: [
      { name: "Headline commitments", value: 206, label: "~$206B", emphasis: false },
      { name: "Actually firm", value: 6, label: "~$6B", emphasis: true },
    ],
  },
  {
    id: "coreweave",
    title: "CoreWeave volatility",
    subtitle: "What the convertible bonds imply vs. the stock market, %",
    source: { label: "CoreWeave vol & convert trade, Nov 2026", url: `${REPO}/tree/main/pitches/2026-11_CRWV_CoreWeave` },
    unit: "%",
    max: 120,
    ticks: [0, 25, 50, 75, 100],
    rows: [
      { name: "Implied by converts", low: 47, value: 55, label: "47–55%", emphasis: true },
      { name: "Listed options", value: 84, label: "~84%", emphasis: false },
      { name: "Realized", value: 106, label: "~106%", emphasis: false },
    ],
  },
];

// Pitch cards, newest first. `call` is "Long" or "Short".
export const pitches = [
  {
    company: "Anthropic / neoclouds",
    ticker: "Writeup",
    call: "Thesis",
    date: "Nov 2026",
    summary: "About $206B of Anthropic's compute commitments are with GPU clouds, but only about $6B is firm. The better trade is Anthropic itself, not the neoclouds.",
    url: `${REPO}/tree/main/writeups/2026-11-27_Anthropic_IPO_Neocloud`,
  },
  {
    company: "CoreWeave",
    ticker: "CRWV",
    call: "Short",
    date: "Nov 2026",
    summary: "The largest neocloud, but it rents its data centers, depends on a few customers and carries $47.5B of debt.",
    url: `${REPO}/tree/main/pitches/2026-11_CRWV_CoreWeave`,
  },
  {
    company: "Stellantis",
    ticker: "STLA",
    call: "Short",
    date: "Nov 2026",
    summary: "North American demand is weaker than it looks. Shipments went to dealer lots and rental fleets, not retail buyers.",
    url: REPO, // folder isn't on main yet; links to the repo for now
  },
  {
    company: "Credo Technology",
    ticker: "CRDO",
    call: "Long",
    date: "Nov 2026",
    summary: "Hyperscalers buy uptime, not copper. Credo owns the whole link, so its ~90% share and 68% gross margin hold.",
    url: `${REPO}/tree/main/pitches/2026-11-08_CRDO_Credo_Long`,
  },
  {
    company: "Corteva",
    ticker: "CTVA",
    call: "Long",
    date: "Sep 2026",
    summary: "Better farming conditions speed up revenue growth, and the seed / crop protection split shields seed from herbicide litigation.",
    url: `${REPO}/tree/main/pitches/2026-09-20_CTVA_Corteva_Long`,
  },
  {
    company: "Figma",
    ticker: "FIG",
    call: "Long",
    date: "Aug 2026",
    summary: "Down ~80% on AI fears, but switching costs and its role as the system of record for design defend it.",
    url: `${REPO}/tree/main/pitches/2026-08_FIG_Figma_Long`,
  },
];

export const pitchesRepo = REPO;
