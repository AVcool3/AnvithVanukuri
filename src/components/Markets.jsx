// Markets: your thesis, two charts that show it, and cards linking to each pitch.
import { marketThesis, marketNotes, charts, pitches, pitchesRepo } from "../data/markets.js";
import SectionHeading from "./SectionHeading.jsx";
import BarChart from "./BarChart.jsx";
import ExternalLink from "./ExternalLink.jsx";

export default function Markets() {
  return (
    <section id="markets" className="section">
      <SectionHeading eyebrow="Markets" title="How I think about markets" />

      {/* The thesis as a pull quote, with the notes beside it */}
      <div className="split-section market-intro">
        <blockquote className="thesis">{marketThesis}</blockquote>
        <div className="section-copy">
          {marketNotes.map((note, i) => (
            <p key={i}>{note}</p>
          ))}
        </div>
      </div>

      <div className="chart-grid-2">
        {charts.map((chart) => (
          <BarChart key={chart.id} chart={chart} />
        ))}
      </div>

      <div className="card-grid pitch-grid">
        {pitches.map((p) => (
          <article key={p.company} className="card pitch-card">
            <div className="book-top">
              <p className="card-meta">{p.date} · {p.ticker}</p>
              {/* Long / Short / Thesis tag; color comes from the CSS class */}
              <span className={`tag call-${p.call.toLowerCase()}`}>{p.call}</span>
            </div>
            <h3>{p.company}</h3>
            <p>{p.summary}</p>
            <ExternalLink href={p.url}>Read the pitch</ExternalLink>
          </article>
        ))}
      </div>

      <p className="section-footnote">
        Everything lives in <ExternalLink href={pitchesRepo} className="inline-link">Writeups &amp; Pitches</ExternalLink>.
        Not investment advice.
      </p>
    </section>
  );
}
