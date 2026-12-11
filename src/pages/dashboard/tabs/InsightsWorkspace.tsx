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
      <header className="wk__heading [display:flex] [align-items:flex-end] [justify-content:space-between] [gap:24px] [margin-bottom:28px] [&_h1]:[margin:8px_0_6px] [&_h1]:[font-size:clamp(1.8rem,_3.2vw,_2.5rem)] [&_h1]:[letter-spacing:-0.04em] [&_h1]:[line-height:1.12] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] max-[680px]:[align-items:flex-start] max-[680px]:[flex-direction:column] [&_p]:[line-height:1.55] [&_h1]:[max-width:22ch] [&_h1]:[color:var(--ms-text-main)] [&_h1]:[text-wrap:balance] [flex-wrap:wrap] [&_>_div]:[min-width:0] [&_h1]:[font-family:var(--ms-font-display)] [&_h1]:[font-weight:800] [&_p]:[font-size:0.88rem] max-[680px]:[gap:16px]">
        <div>
          <span className="wk__eyebrow [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">YOUR WEEK, IN FOCUS</span>
          <h1>Better conversations, at a glance.</h1>
          <p>A private summary of your recent meeting rhythm.</p>
        </div>
        <span className="wk__period [padding:8px_12px] [border:1px_solid_var(--ms-border)] [border-radius:999px] [color:var(--ms-text-muted)] [font-size:0.8rem] [font-variant-numeric:tabular-nums]">This week</span>
      </header>

      <div className="wk__metrics [display:grid] [grid-template-columns:repeat(3,_1fr)] [gap:14px] [margin-bottom:16px] [&_article]:[border:1px_solid_var(--ms-border)] [&_article]:[border-radius:var(--ms-radius-lg)] [&_article]:[background:var(--ms-surface)] [&_article]:[box-shadow:var(--ms-shadow-sm)] [&_article]:[display:flex] [&_article]:[flex-direction:column] [&_article]:[gap:6px] [&_article]:[padding:22px] [&_article_>_span]:[color:var(--ms-text-muted)] [&_small]:[color:var(--ms-text-muted)] [&_strong]:[font-size:1.8rem] [&_strong]:[letter-spacing:-0.04em] [&_strong]:[font-variant-numeric:tabular-nums] [&_small]:[font-size:0.78rem] max-[680px]:[grid-template-columns:1fr] [&_article]:[transition:border-color_0.16s_ease,_box-shadow_0.16s_ease] [&_article:hover]:[border-color:var(--ms-border-strong)] [&_article:hover]:[box-shadow:var(--ms-shadow-sm)]">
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

      <article className="wk__card wk__chart-card [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-sm)] [padding:clamp(18px,_2.2vw,_26px)]">
        <div className="wk__card-heading [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] [margin-bottom:16px] [&_h2]:[margin:0_0_4px] [&_h2]:[font-size:1rem] [&_>_span]:[color:var(--ms-text-muted)] [&_>_span]:[font-size:0.8rem] [&_h2]:[color:var(--ms-text-main)] [&_h2]:[letter-spacing:-0.025em] [&_p]:[line-height:1.55]">
          <div>
            <h2>Time in calls</h2>
            <p>A balanced week leaves room to think.</p>
          </div>
          <span>{formatDuration(totalMinutes)} total</span>
        </div>

        <div
          className="wkc [--wkc-height:220px] [--wkc-axis-w:32px] [--wkc-gap:clamp(8px,_2vw,_24px)] [--wkc-pad:clamp(4px,_1.5vw,_16px)] [display:grid] [grid-template-columns:var(--wkc-axis-w)_minmax(0,_1fr)] [column-gap:12px] [padding-top:14px] max-[480px]:[--wkc-height:180px] max-[480px]:[--wkc-axis-w:26px] max-[480px]:[column-gap:8px]"
          role="img"
          aria-label={`Bar chart of time in calls each day this week: ${week
            .map(({ day, minutes }) => `${day} ${minutes} minutes`)
            .join(", ")}.`}
        >
          {/* Y axis labels */}
          <div className="wkc__axis [position:relative] [height:var(--wkc-height)]" aria-hidden="true">
            {ticks.map((t) => (
              <span
                className="wkc__tick [position:absolute] [right:0] [bottom:var(--at)] [transform:translateY(50%)] [color:var(--ms-text-subtle)] [font-size:0.7rem] [line-height:1] [font-variant-numeric:tabular-nums]"
                key={t}
                style={cssVars({ "--at": `${(t / axisMax) * 100}%` })}
              >
                {tickLabel(t)}
              </span>
            ))}
          </div>

          {/* Plot area: gridlines behind, bars in front */}
          <div className="wkc__plot [position:relative] [height:var(--wkc-height)]" aria-hidden="true">
            {ticks.map((t) => (
              <i
                className={`wkc__line${t === 0 ? " is-base" : ""} [position:absolute] [left:0] [right:0] [bottom:var(--at)] [height:0] [border-top:1px_dashed_var(--ms-border)] [pointer-events:none] [&.is-base]:[border-top:1px_solid_var(--ms-border-strong)]`}
                key={t}
                style={cssVars({ "--at": `${(t / axisMax) * 100}%` })}
              />
            ))}

            <div className="wkc__bars [position:absolute] [inset:0] [display:grid] [grid-template-columns:repeat(7,_minmax(0,_1fr))] [column-gap:var(--wkc-gap)] [padding:0_var(--wkc-pad)]">
              {week.map(({ day, minutes }, i) => {
                const isPeak = day === busiest.day;
                const isWeekend = day === "Sat" || day === "Sun";
                return (
                  <div
                    className={`wkc__col${isPeak ? " is-peak" : ""}${
                      isWeekend ? " is-weekend" : ""
                    } [position:relative] [height:100%] [display:flex] [align-items:flex-end] [justify-content:center] [.wkc__days_small&]:[color:var(--ms-text-main)] [.wkc__days_small&]:[font-weight:700]`}
                    key={day}
                    style={cssVars({
                      "--h": `${(minutes / axisMax) * 100}%`,
                      "--i": i,
                    })}
                  >
                    <span className="wkc__value [position:absolute] [left:50%] [bottom:calc(var(--h)_+_6px)] [transform:translateX(-50%)] [color:var(--ms-text-muted)] [font-size:0.7rem] [font-weight:600] [line-height:1] [white-space:nowrap] [font-variant-numeric:tabular-nums] [animation:wkc-fade_0.4s_ease_both] [animation-delay:calc(var(--i,_0)_*_40ms_+_280ms)] [.wkc__col.is-peak_&]:[color:var(--ms-primary-text)] [.wkc__col.is-peak_&]:[font-size:0.78rem] [.wkc__col.is-peak_&]:[font-weight:700] motion-reduce:[animation:none] max-[480px]:[.wkc__col:not(.is-peak)_&]:[display:none]">{minutes}m</span>
                    <i className="wkc__bar [display:block] [width:min(100%,_48px)] [height:var(--h)] [min-height:4px] [border-radius:8px_8px_0_0] [background:color-mix(in_srgb,_var(--ms-primary)_42%,_var(--ms-surface))] [transform-origin:bottom] [transition:background-color_0.16s_ease] [animation:wkc-rise_0.6s_cubic-bezier(0.2,_0.8,_0.2,_1)_both] [animation-delay:calc(var(--i,_0)_*_40ms)] [.wkc__col:hover_&]:[background:color-mix(in_srgb,_var(--ms-primary)_70%,_var(--ms-surface))] [.wkc__col.is-peak_&]:[background:var(--ms-primary)] [.wkc__col.is-peak:hover_&]:[background:var(--ms-primary-hover)] [.wkc__col.is-weekend_&]:[background:color-mix(in_srgb,_var(--ms-primary)_22%,_var(--ms-surface))] [.wkc__col.is-weekend:hover_&]:[background:color-mix(in_srgb,_var(--ms-primary)_45%,_var(--ms-surface))] motion-reduce:[animation:none]" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* X axis labels */}
          <div className="wkc__days [grid-column:2] [display:grid] [grid-template-columns:repeat(7,_minmax(0,_1fr))] [column-gap:var(--wkc-gap)] [padding:10px_var(--wkc-pad)_0] [text-align:center] [&_small]:[color:var(--ms-text-muted)] [&_small]:[font-size:0.74rem] [&_small]:[font-weight:500]" aria-hidden="true">
            {week.map(({ day }) => (
              <small className={day === busiest.day ? "is-peak [.wkc__days_small&]:[color:var(--ms-text-main)] [.wkc__days_small&]:[font-weight:700]" : ""} key={day}>
                {day}
              </small>
            ))}
          </div>
        </div>

        <p className="wk__sample-note [color:var(--ms-text-subtle)] [font-size:0.76rem] [margin:14px_0_0]">
          Example activity shown. Call analytics will fill in as meeting history
          is recorded.
        </p>
      </article>
    </>
  );
}
