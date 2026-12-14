// StudioHone: the product you're building. Edit the cards in `features` below.
import SectionHeading from "./SectionHeading.jsx";
import ExternalLink from "./ExternalLink.jsx";

const features = [
  { title: "Risk number", text: "Uses quick either-or choices to estimate a personal risk-aversion parameter." },
  { title: "Investor views", text: "Lets users state a price target, timeframe and confidence level." },
  { title: "Position sizes", text: "Blends views with market equilibrium to return portfolio weights, trade reasoning and hedge guidance." },
  { title: "Paper trading only", text: "Runs on demo portfolios or Alpaca paper accounts; it can't move real money." },
];

export default function StudioHone() {
  return (
    <section id="studiohone" className="section feature-section">
      <SectionHeading eyebrow="What I'm building" title="StudioHone">
        Most investors size positions on gut feel. StudioHone turns a view into a position size:
        how sure you are, how much risk you can live with, and what the market already believes.
      </SectionHeading>
      <div className="feature-panel">
        <div className="feature-main">
          <p className="card-meta">studiohone.com</p>
          <h3>From opinion to position</h3>
          <p>
            Measure your risk aversion, state your views on specific companies, and get exact
            buy/sell weights with the reasoning behind each trade.
          </p>
          <ExternalLink href="https://studiohone.com" className="button primary">Visit StudioHone</ExternalLink>
        </div>
        <div className="feature-list">
          {features.map((f) => (
            <article key={f.title} className="mini-card">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
