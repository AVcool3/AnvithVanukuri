// Hero: your name, a pill that types out the questions you're thinking about,
// a short summary, and your main links.
import { useEffect, useState } from "react";
import { profile, heroQuestions } from "../data/profile.js";
import ExternalLink from "./ExternalLink.jsx";

// Typing speeds in milliseconds. Raise them to slow the animation down.
const TYPE_MS = 60;
const DELETE_MS = 28;
const HOLD_MS = 2200; // pause on a finished question before deleting it

// Types each phrase out, holds, deletes it, then moves on to the next.
// Returns the text to show and a skip() function for clicks.
function useTypewriter(phrases) {
  const [index, setIndex] = useState(0); // which phrase
  const [length, setLength] = useState(phrases[0].length); // how many characters are visible
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const phrase = phrases[index];
    let delay = deleting ? DELETE_MS : TYPE_MS;
    let next;

    if (!deleting && length === phrase.length) {
      // Finished typing: hold, then start deleting.
      delay = HOLD_MS;
      next = () => setDeleting(true);
    } else if (deleting && length === 0) {
      // Finished deleting: move to the next phrase.
      next = () => {
        setDeleting(false);
        setIndex((i) => (i + 1) % phrases.length);
      };
    } else {
      next = () => setLength((l) => l + (deleting ? -1 : 1));
    }

    const timer = setTimeout(next, delay);
    return () => clearTimeout(timer); // cancel if anything changes first
  }, [index, length, deleting, phrases]);

  // Jump straight to the next phrase, fully typed.
  const skip = () => {
    const nextIndex = (index + 1) % phrases.length;
    setIndex(nextIndex);
    setLength(phrases[nextIndex].length);
    setDeleting(false);
  };

  return { text: phrases[index].slice(0, length), full: phrases[index], skip };
}

export default function Hero() {
  const { text, full, skip } = useTypewriter(heroQuestions);

  return (
    <section className="hero section">
      <div className="hero-content">
        <p className="eyebrow">Questions I keep asking</p>
        <h1>
          Hi, I'm <span>{profile.name}</span>.
        </h1>
        <button className="typewriter-line" type="button" onClick={skip} aria-label="Next question">
          <span className="typewriter-label">Thinking about</span>
          {/* Screen readers get the full question, not each typed letter */}
          <strong aria-hidden="true">{text}</strong>
          <span className="sr-only" aria-live="polite">{full}</span>
          <span className="typewriter-cursor" aria-hidden="true"></span>
        </button>
        <p className="typewriter-hint">Click the pill for the next question.</p>
        <p className="hero-summary">{profile.summary}</p>
        <div className="hero-actions">
          <a className="button primary" href="#books">See what I'm reading</a>
          {profile.socials.slice(0, 2).map((s) => (
            <ExternalLink key={s.label} href={s.url}>{s.label}</ExternalLink>
          ))}
        </div>
      </div>
    </section>
  );
}
