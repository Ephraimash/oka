import type { CSSProperties } from "react";

type DayActivity = { day: string; minutes: number };

const week: DayActivity[] = [
  { day: "Mon", minutes: 84 },
  { day: "Tue", minutes: 132 },
  { day: "Wed", minutes: 96 },
  { day: "Thu", minutes: 168 },
  { day: "Fri", minutes: 112 },
  { day: "Sat", minutes: 28 },
  { day: "Sun", minutes: 12 },
];

const formatDuration = (minutes: number): string =>
  `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

// React's `style` type doesn't know CSS custom properties (--at, --h, --i).
// This helper lets us pass them without losing type safety elsewhere.
const cssVars = (vars: Record<`--${string}`, string | number>) =>
  vars as CSSProperties;

export default function InsightsWorkspace() {
  const totalMinutes = week.reduce((total, item) => total + item.minutes, 0);
  const busiest = week.reduce((first, second) =>
    first.minutes > second.minutes ? first : second,
  );

  // Round the top of the scale up to the next full hour so bars never touch the ceiling.
  const axisMax = Math.max(60, Math.ceil(busiest.minutes / 60) * 60);
  const ticks = Array.from({ length: axisMax / 60 + 1 }, (_, i) => i * 60);
  const tickLabel = (m: number): string => (m === 0 ? "0" : `${m / 60}h`);

  return (
    <>
      <header className="wk__heading">
        <div>
          <span className="wk__eyebrow">YOUR WEEK, IN FOCUS</span>
          <h1>Better conversations, at a glance.</h1>
          <p>A private summary of your recent meeting rhythm.</p>
        </div>
        <span className="wk__period">This week</span>
      </header>

      <div className="wk__metrics">
        <article>
          <span>Time in calls</span>
          <strong>{formatDuration(totalMinutes)}</strong>
          <small>Across 18 meetings</small>
        </article>
        <article>
          <span>Meetings held</span>
          <strong>18</strong>
          <small>4 more than last week</small>
        </article>
        <article>
          <span>Busiest day</span>
          <strong>{busiest.day}</strong>
          <small>{formatDuration(busiest.minutes)} in conversation</small>
        </article>
      </div>

      <article className="wk__card wk__chart-card">
        <div className="wk__card-heading">
          <div>
            <h2>Time in calls</h2>
            <p>A balanced week leaves room to think.</p>
          </div>
          <span>{formatDuration(totalMinutes)} total</span>
        </div>

        <div
          className="wkc"
          role="img"
          aria-label={`Bar chart of time in calls each day this week: ${week
            .map(({ day, minutes }) => `${day} ${minutes} minutes`)
            .join(", ")}.`}
        >
          {/* Y axis labels */}
          <div className="wkc__axis" aria-hidden="true">
            {ticks.map((t) => (
              <span
                className="wkc__tick"
                key={t}
                style={cssVars({ "--at": `${(t / axisMax) * 100}%` })}
              >
                {tickLabel(t)}
              </span>
            ))}
          </div>

          {/* Plot area: gridlines behind, bars in front */}
          <div className="wkc__plot" aria-hidden="true">
            {ticks.map((t) => (
              <i
                className={`wkc__line${t === 0 ? " is-base" : ""}`}
                key={t}
                style={cssVars({ "--at": `${(t / axisMax) * 100}%` })}
              />
            ))}

            <div className="wkc__bars">
              {week.map(({ day, minutes }, i) => {
                const isPeak = day === busiest.day;
                const isWeekend = day === "Sat" || day === "Sun";
                return (
                  <div
                    className={`wkc__col${isPeak ? " is-peak" : ""}${
                      isWeekend ? " is-weekend" : ""
                    }`}
                    key={day}
                    style={cssVars({
                      "--h": `${(minutes / axisMax) * 100}%`,
                      "--i": i,
                    })}
                  >
                    <span className="wkc__value">{minutes}m</span>
                    <i className="wkc__bar" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* X axis labels */}
          <div className="wkc__days" aria-hidden="true">
            {week.map(({ day }) => (
              <small className={day === busiest.day ? "is-peak" : ""} key={day}>
                {day}
              </small>
            ))}
          </div>
        </div>

        <p className="wk__sample-note">
          Example activity shown. Call analytics will fill in as meeting history
          is recorded.
        </p>
      </article>
    </>
  );
}
