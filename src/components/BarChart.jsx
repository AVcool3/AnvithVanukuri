// BarChart: a small horizontal bar chart built with plain HTML + CSS (no chart library).
//
// `chart` comes from data/markets.js. Each row draws a bar from 0 to `value`.
// If a row has `low`, the bar is solid up to `low` and faded from `low` to `value`
// (used for a range like "47–55%").
// Hovering or focusing a bar shows a tooltip; "Show data" opens a plain table.
import { useState } from "react";

// value -> percent of the track width
const pct = (value, max) => `${(value / max) * 100}%`;

export default function BarChart({ chart }) {
  const [active, setActive] = useState(null); // index of the hovered row, or null

  return (
    <figure className="chart">
      <figcaption>
        <h3>{chart.title}</h3>
        <p className="chart-subtitle">{chart.subtitle}</p>
      </figcaption>

      <div className="chart-plot">
        {/* Vertical gridlines, one per tick, drawn behind the bars */}
        <div className="chart-grid" aria-hidden="true">
          {chart.ticks.map((t) => (
            <span key={t} style={{ left: pct(t, chart.max) }} />
          ))}
        </div>

        {chart.rows.map((row, i) => {
          const solidEnd = row.low ?? row.value; // where the solid part stops
          return (
            <div
              key={row.name}
              className={`chart-row${active === i ? " is-active" : ""}`}
              // The whole row is the hover target, so thin bars are easy to hit.
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              tabIndex={0}
              aria-label={`${row.name}: ${row.label}`}
            >
              <span className="chart-label">{row.name}</span>
              <div className="chart-track">
                <span
                  className={`chart-bar${row.emphasis ? " is-emphasis" : ""}${row.low ? " has-range" : ""}`}
                  style={{ width: pct(solidEnd, chart.max) }}
                />
                {row.low && (
                  <span
                    className={`chart-bar chart-bar-range${row.emphasis ? " is-emphasis" : ""}`}
                    style={{ left: `calc(${pct(row.low, chart.max)} + 2px)`, width: `calc(${pct(row.value - row.low, chart.max)} - 2px)` }}
                  />
                )}
                <span className="chart-value" style={{ left: pct(row.value, chart.max) }}>
                  {row.label}
                </span>
                {active === i && (
                  <span className="chart-tooltip" style={{ left: pct(row.value, chart.max) }} role="tooltip">
                    <strong>{row.name}</strong> {row.label}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Axis tick labels under the plot */}
        <div className="chart-axis" aria-hidden="true">
          <span className="chart-label" />
          <div className="chart-track">
            {chart.ticks.map((t) => (
              <span key={t} style={{ left: pct(t, chart.max) }}>
                {chart.unit === "$B" ? `$${t}B` : `${t}%`}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Table view: the same numbers without the chart */}
      <details className="chart-table">
        <summary>Show data</summary>
        <table>
          <tbody>
            {chart.rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{row.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <p className="chart-source">
        Source: <a href={chart.source.url} target="_blank" rel="noopener noreferrer">{chart.source.label}</a>
      </p>
    </figure>
  );
}
