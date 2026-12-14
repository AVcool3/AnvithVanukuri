// Papers: each card shows the central question, then your answer ("My take").
import { papers } from "../data/papers.js";
import SectionHeading from "./SectionHeading.jsx";
import ExternalLink from "./ExternalLink.jsx";

export default function Papers() {
  return (
    <section id="papers" className="section">
      <SectionHeading eyebrow="Papers" title="On dharma and the problem of evil">
        The papers I keep coming back to, the question each one asks, and where I land.
      </SectionHeading>
      <div className="paper-list">
        {papers.map((paper) => (
          <article key={paper.title} className="card paper-card">
            <div className="paper-source">
              <p className="card-meta">{paper.kind} · {paper.author}, {paper.year}</p>
              <h3>{paper.title}</h3>
              {paper.url && <ExternalLink href={paper.url}>Read it</ExternalLink>}
            </div>
            <div className="paper-body">
              <p className="paper-label">Central question</p>
              <p className="paper-question">{paper.question}</p>
              {paper.take && (
                <>
                  <p className="paper-label">My take</p>
                  <p className="paper-take">{paper.take}</p>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
