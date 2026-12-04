const week = [
  { day: "Mon", minutes: 84 },
  { day: "Tue", minutes: 132 },
  { day: "Wed", minutes: 96 },
  { day: "Thu", minutes: 168 },
  { day: "Fri", minutes: 112 },
  { day: "Sat", minutes: 28 },
  { day: "Sun", minutes: 12 },
];

export default function InsightsWorkspace() {
  const totalMinutes = week.reduce((total, item) => total + item.minutes, 0);
  const busiestDay = week.reduce((first, second) =>
    first.minutes > second.minutes ? first : second,
  ).day;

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
          <strong>
            {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
          </strong>
          <small>Across 18 meetings</small>
        </article>
        <article>
          <span>Meetings held</span>
          <strong>18</strong>
          <small>4 more than last week</small>
        </article>
        <article>
          <span>Busiest day</span>
          <strong>{busiestDay}</strong>
          <small>2h 48m in conversation</small>
        </article>
      </div>
      <article className="wk__card wk__chart-card">
        <div className="wk__card-heading">
          <div>
            <h2>Time in calls</h2>
            <p>A balanced week leaves room to think.</p>
          </div>
          <span>
            {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m total
          </span>
        </div>
        <div
          className="wk__chart"
          role="img"
          aria-label="Bar chart showing minutes in calls each day this week"
        >
          {week.map(({ day, minutes }) => (
            <div className="wk__bar-column" key={day}>
              <span>{minutes}m</span>
              <i
                style={{ height: `${Math.max(8, (minutes / 180) * 100)}%` }}
              />
              <small>{day}</small>
            </div>
          ))}
        </div>
        <p className="wk__sample-note">
          Example activity shown. Call analytics will fill in as meeting history
          is recorded.
        </p>
      </article>
    </>
  );
}
