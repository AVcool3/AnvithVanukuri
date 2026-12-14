// ─────────────────────────────────────────────────────────────
// profile.js: who you are, in your own words.
// Edit the strings here; the components read from this file.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: "Anvith Vanukuri",
  initials: "AV",

  // Short line under your name in the hero.
  summary:
    "I study Mathematical Methods in the Social Sciences and Computer Science at Northwestern. I keep coming back to two kinds of questions: what makes an action right, and what's actually true under the story a company tells about itself.",

  // About section. Each string is one paragraph.
  about: [
    "Most of the questions I care about come from Hindu philosophy: what duty asks of you, why people suffer, and whether a good outcome can justify a bad act.",
    "I don't think karma alone explains why people suffer. And I side with Joseph Dowd on the Mahabharata: Krishna's most troubling choices make sense once you read him as maximizing dharma rather than obeying rules.",
    "Markets raise a similar question. When I pitch a stock, I look for the gap between the headline number and what's actually locked in.",
  ],

  socials: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/anvith-vanukuri/", primary: true },
    { label: "Instagram", url: "https://www.instagram.com/anvithv31/" },
    { label: "Email", url: "mailto:AnvithV@u.northwestern.edu" },
    { label: "GitHub", url: "https://github.com/AVcool3" },
  ],
};

// Questions the hero pill types out, one after another.
// Add, remove or reorder freely; clicking the pill skips to the next one.
export const heroQuestions = [
  "Can a wrong act serve dharma?",
  "If not karma, why do people suffer?",
  "Is being disliked the price of freedom?",
  "Is there a limit to what we can explain?",
  "What's actually locked in?",
];
