// Contact: the closing card with all your links.
import { profile } from "../data/profile.js";
import ExternalLink from "./ExternalLink.jsx";

export default function Contact() {
  return (
    <section id="contact" className="section contact-section">
      <div>
        <p className="eyebrow">Contact</p>
        <h2>Let's talk</h2>
        <p>If you've read any of these books or disagree with one of my takes, I'd like to hear about it.</p>
      </div>
      <div className="contact-links">
        {profile.socials.map((s) => (
          <ExternalLink key={s.label} href={s.url} className={s.primary ? "button primary" : "button"}>
            {s.label}
          </ExternalLink>
        ))}
      </div>
    </section>
  );
}
