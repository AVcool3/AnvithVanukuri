// About: a few paragraphs from profile.about.
import { profile } from "../data/profile.js";

export default function About() {
  return (
    <section id="about" className="section split-section">
      <div>
        <p className="eyebrow">About me</p>
        <h2>What I keep coming back to</h2>
      </div>
      <div className="section-copy">
        {profile.about.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
