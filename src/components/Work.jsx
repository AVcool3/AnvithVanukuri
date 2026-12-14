// Work: research papers (always visible) and experience (behind a toggle).
import { useState } from "react";
import { research, experience } from "../data/work.js";
import SectionHeading from "./SectionHeading.jsx";
import ExternalLink from "./ExternalLink.jsx";

export default function Work() {
  const [showExperience, setShowExperience] = useState(false);

  return (
    <section id="work" className="section">
      <SectionHeading eyebrow="Work" title="Research and experience">
        My first research was in astronomy: using Bayesian methods to model double-star orbits.
      </SectionHeading>

      <div className="card-grid">
        {research.map((r) => (
          <article key={r.title} className="card publication-card">
            <p className="card-meta">{r.period} · {r.venue}</p>
            <h3>{r.title}</h3>
            <p>{r.description}</p>
            <ExternalLink href={r.url}>Read paper</ExternalLink>
          </article>
        ))}
      </div>

      <button
        type="button"
        className="button toggle-button"
        aria-expanded={showExperience}
        onClick={() => setShowExperience(!showExperience)}
      >
        {showExperience ? "Hide experience" : "Show experience"}
      </button>

      {showExperience && (
        <ul className="experience-list">
          {experience.map((e) => (
            <li key={e.role + e.org}>
              <span className="experience-role">{e.role}</span>
              <span className="experience-org">{e.org}</span>
              <span className="experience-period">{e.period}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
