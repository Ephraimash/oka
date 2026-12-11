import { useMemo } from "react";
import { Icon } from "../../../components/svgIcons";
import MeetingListView from "../MeetingListView";
import type {
  Meeting,
  NavId,
  RecentCall,
  RoomMode,
} from "../../../types/homePage.types";

interface HomeTabProps {
  now: Date;
  greeting: string;
  clockString: string;
  dateString: string;
  meetings: Meeting[];
  recentCalls: RecentCall[];
  copiedId: string | null;
  onCopy: (link: string, id: string) => void;
  onJoin: (link: string) => void;
  onNavigateToMeetings: (mode: RoomMode) => void;
  onNavigate: (id: NavId) => void;
}

export default function HomeTab({
  greeting,
  clockString,
  dateString,
  meetings,
  //recentCalls,
  copiedId,
  onCopy,
  onJoin,
  onNavigateToMeetings,
  onNavigate,
}: HomeTabProps) {
  const upcomingMeetings = useMemo(() => meetings.slice(0, 4), [meetings]);

  const quietActions = [
    {
      icon: "plus" as const,
      title: "Join a meeting",
      desc: "Enter a link or room code",
      onClick: () => onNavigateToMeetings("join"),
    },
    {
      icon: "calendar" as const,
      title: "Schedule for later",
      desc: "Choose a date and time",
      onClick: () => onNavigate("schedule"),
    },
    {
      icon: "speaker" as const,
      title: "Test camera and mic",
      desc: "Preview your camera and microphone",
      onClick: () => onNavigate("support"),
    },
  ];

  return (
    <div className="hm [--hm-accent:var(--ms-primary)] [--hm-accent-deep:var(--ms-primary-hover)] [--hm-ink:var(--ms-text-main)] [--hm-muted:var(--ms-text-muted)] [--hm-line:var(--ms-border-strong)] [--hm-soft:var(--ms-border)] [--hm-display:var(--ms-font-display)] [width:100%] [height:100%] [display:flex] [justify-content:center] [align-items:flex-start] [padding:0] [font-family:var(--ms-font)] [font-size:0.9rem] [color:var(--hm-ink)] [box-sizing:border-box] [&_*]:[box-sizing:border-box] [&_*::before]:[box-sizing:border-box] [&_*::after]:[box-sizing:border-box] [&_button:focus-visible]:[outline:3px_solid_var(--hm-accent)] [&_button:focus-visible]:[outline-offset:3px] max-[900px]:[align-items:flex-start] max-[900px]:[padding:0]">
      <div className="hm__inner [width:100%] [max-width:1200px] [display:flex] [flex-direction:column] [gap:26px]">
        <header className="hm__masthead [display:flex] [justify-content:space-between] [align-items:flex-end] [gap:24px] [padding-bottom:16px] [border-bottom:1px_solid_var(--hm-line)] max-[560px]:[flex-direction:column] max-[560px]:[align-items:flex-start] max-[560px]:[gap:14px]">
          <div>
            <p className="hm__eyebrow [margin:0_0_8px] [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">YOUR DAY AT A GLANCE</p>
            <h1 className="hm__greeting [margin:0] [font-family:var(--hm-display)] [font-size:clamp(2.2rem,_5vw,_3.4rem)] [font-weight:650] [line-height:0.95] [letter-spacing:-0.035em]">{greeting}</h1>
            <p className="hm__date [margin:12px_0_0] [font-size:1rem] [color:var(--hm-muted)]">{dateString}</p>
          </div>
          <p className="hm__clock [margin:0] [font-family:var(--hm-display)] [font-size:clamp(1.8rem,_4vw,_3rem)] [font-weight:500] [line-height:1] [letter-spacing:-0.02em] [font-variant-numeric:tabular-nums] [color:var(--hm-muted)] [white-space:nowrap]" aria-label="Current time">
            {clockString}
          </p>
        </header>

        <div className="hm__body [display:grid] [grid-template-columns:minmax(0,_400px)_minmax(0,_1fr)] [height:460px] [gap:24px] [align-items:start] max-[900px]:[grid-template-columns:1fr] max-[900px]:[gap:24px]">
          <section className="hm__start [min-width:0] [display:flex] [flex-direction:column] [transform:translateY(20%)]" aria-label="Start or join a call">
            <button
              type="button"
              className="hm__slab [width:100%] [min-height:112px] [display:flex] [align-items:center] [gap:18px] [padding:22px_24px] [border:0] [border-radius:16px] [background:var(--hm-accent)] [color:#fff] [text-align:left] [cursor:pointer] [font:inherit] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[background:var(--hm-accent-deep)] [&:active]:[transform:translateY(1px)] max-[560px]:[padding:20px]"
              onClick={() => onNavigateToMeetings("create")}
            >
              <span className="hm__slab-icon [flex:none] [width:60px] [height:60px] [display:grid] [place-items:center] [border-radius:13px] [background:rgba(255,_255,_255,_0.2)]">
                <Icon name="video" size={30} />
              </span>
              <span className="hm__slab-text [display:flex] [flex-direction:column] [gap:4px]">
                <span className="hm__slab-title [font-family:var(--hm-display)] [font-size:1.55rem] [font-weight:650] [line-height:1] [letter-spacing:-0.025em] max-[560px]:[font-size:1.5rem]">Start a meeting</span>
                <span className="hm__slab-desc [font-size:0.88rem] [color:rgba(255,_255,_255,_0.92)]">
                  Your room is ready when you are
                </span>
              </span>
              <span className="hm__slab-go [display:grid] [place-items:center] [margin-left:auto] [opacity:0.85] [transition:opacity_0.18s_ease,_transform_0.18s_ease] [.hm__slab:hover_&]:[opacity:1] [.hm__slab:hover_&]:[transform:translateX(3px)]" aria-hidden="true">
                <Icon name="arrow-right" size={20} />
              </span>
            </button>

            <ul className="hm__rows [list-style:none] [margin:0] [padding:0] [&_li_+_li]:[border-top:1px_solid_var(--hm-soft)]">
              {quietActions.map((action) => (
                <li key={action.title}>
                  <button
                    type="button"
                    className="hm__row [width:100%] [display:flex] [align-items:center] [gap:16px] [padding:16px_4px] [border:0] [background:none] [color:inherit] [font:inherit] [text-align:left] [cursor:pointer] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease]"
                    onClick={action.onClick}
                  >
                    <span className="hm__row-icon [flex:none] [width:40px] [height:40px] [display:grid] [place-items:center] [border-radius:12px] [border:1.5px_solid_var(--hm-line)] [color:var(--hm-ink)] [.hm__row:hover_&]:[border-color:var(--hm-accent)] [.hm__row:hover_&]:[color:var(--hm-accent)]">
                      <Icon name={action.icon} size={18} />
                    </span>
                    <span className="hm__row-text [flex:1] [min-width:0] [display:flex] [flex-direction:column] [gap:2px]">
                      <span className="hm__row-title [font-weight:700] [font-size:0.98rem]">{action.title}</span>
                      <span className="hm__row-desc [color:var(--hm-muted)] [font-size:0.82rem]">{action.desc}</span>
                    </span>
                    <span className="hm__row-go [color:var(--hm-muted)] [display:grid] [transition:transform_0.18s_ease,_color_0.18s_ease] [.hm__row:hover_&]:[transform:translateX(4px)] [.hm__row:hover_&]:[color:var(--hm-accent)]">
                      <Icon name="arrow-right" size={16} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="hm__next [min-width:0] [padding-left:40px] [border-left:1px_solid_var(--hm-line)] [min-height:100%] max-[900px]:[padding-left:0] max-[900px]:[border-left:0] max-[900px]:[padding-top:28px] max-[900px]:[border-top:1.5px_solid_var(--hm-line)] max-[900px]:[min-height:0]" aria-label="Upcoming meetings">
            <div className="hm__next-head [display:flex] [justify-content:space-between] [align-items:baseline] [gap:16px] [margin-bottom:18px]">
              <h2 className="hm__next-title [margin:0] [font-family:var(--hm-display)] [font-size:1.6rem] [font-weight:800] [letter-spacing:-0.025em]">Up next</h2>
              {upcomingMeetings.length > 0 && (
                <button
                  type="button"
                  className="hm__link [padding:0] [border:0] [background:none] [font:inherit] [font-size:0.85rem] [color:var(--hm-muted)] [text-decoration:underline] [text-underline-offset:3px] [cursor:pointer] [&:hover]:[color:var(--hm-accent)]"
                  onClick={() => onNavigate("schedule")}
                >
                  See schedule
                </button>
              )}
            </div>

            {upcomingMeetings.length > 0 ? (
              <div className="hm__list [max-height:100%] [overflow-y:auto] [padding:0_10px] [container-type:inline-size]">
                <MeetingListView
                  items={upcomingMeetings}
                  copiedId={copiedId}
                  onCopy={onCopy}
                  onJoin={onJoin}
                />
              </div>
            ) : (
              <div className="hm__empty [display:flex] [flex-direction:column] [align-items:flex-start] [gap:6px] [padding-top:8px]">
                <p className="hm__empty-title [margin:0] [font-weight:700] [font-size:1.05rem]">Nothing on the books</p>
                <p className="hm__empty-desc [margin:0_0_8px] [max-width:34ch] [color:var(--hm-muted)] [line-height:1.5]">
                  Scheduled meetings will show up here with a one-click join.
                </p>
                <button
                  type="button"
                  className="hm__link hm__link--strong [padding:0] [border:0] [background:none] [font:inherit] [font-size:0.85rem] [color:var(--hm-muted)] [text-decoration:underline] [text-underline-offset:3px] [cursor:pointer] [&:hover]:[color:var(--hm-accent)] [color:var(--hm-accent)] [font-weight:700]"
                  onClick={() => onNavigate("schedule")}
                >
                  Schedule a meeting
                </button>
              </div>
            )}
          </section>
        </div>
        {/* 
        <div className="hm__extras [display:grid] [grid-template-columns:1.2fr_0.8fr] [gap:18px] max-[900px]:[grid-template-columns:1fr]">
          <section className="hm__extra-card [min-width:0] [padding:20px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)]">
            <div className="hm__extra-heading [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [margin-bottom:12px] [&_h2]:[margin:5px_0_0] [&_h2]:[font-size:1.08rem] [&_h2]:[letter-spacing:-0.02em]">
              <div><span className="hm__eyebrow [margin:0_0_8px] [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">PICK UP WHERE YOU LEFT OFF</span><h2>Recent calls</h2></div>
              <button type="button" className="hm__link [padding:0] [border:0] [background:none] [font:inherit] [font-size:0.85rem] [color:var(--hm-muted)] [text-decoration:underline] [text-underline-offset:3px] [cursor:pointer] [&:hover]:[color:var(--hm-accent)]" onClick={() => onNavigate("insights")}>Weekly insights</button>
            </div>
            {recentCalls.slice(0, 3).map((call) => (
              <div className="hm__recent-row [display:flex] [align-items:center] [gap:12px] [padding:12px_0] [border-top:1px_solid_var(--ms-border)] max-[680px]:[flex-wrap:wrap]" key={call.id}>
                <span className="hm__recent-icon [width:34px] [height:34px] [display:grid] [place-items:center] [border-radius:10px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)]"><Icon name="clock" size={17} /></span>
                <span className="hm__recent-info [flex:1] [min-width:0] [display:grid] [gap:3px] [&_strong]:[overflow:hidden] [&_strong]:[text-overflow:ellipsis] [&_strong]:[white-space:nowrap] [&_strong]:[font-size:0.84rem] [&_small]:[color:var(--ms-text-muted)] [&_small]:[font-size:0.72rem] max-[680px]:[flex-basis:calc(100%_-_50px)]"><strong>{call.title}</strong><small>{new Date(call.startedAt).toLocaleDateString()} · {call.duration} · {call.attendees}</small></span>
                <button type="button" className="ms-btn ms-btn--secondary ms-btn--sm [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-surface)] [border-color:var(--ms-border-strong)] [&:hover:not(:disabled)]:[background:var(--ms-surface-hover)] [height:32px] [padding:0_12px] [gap:6px]" onClick={() => onJoin(`https://oka.io/room/${call.roomId}`)}>Rejoin</button>
              </div>
            ))}
          </section>
          <section className="hm__extra-card hm__shortcut-card [min-width:0] [padding:20px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)] [&_h2]:[margin:5px_0_0] [&_h2]:[font-size:1.08rem] [&_h2]:[letter-spacing:-0.02em]">
            <span className="hm__eyebrow [margin:0_0_8px] [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">A LITTLE MORE ROOM</span>
            <h2>Make space for good work.</h2>
            <div className="hm__quick-links [display:grid] [gap:6px] [margin-top:12px] [&_button]:[display:flex] [&_button]:[align-items:center] [&_button]:[gap:9px] [&_button]:[padding:10px_0] [&_button]:[border:0] [&_button]:[border-top:1px_solid_var(--ms-border)] [&_button]:[background:transparent] [&_button]:[color:var(--ms-text-main)] [&_button]:[text-align:left] [&_button]:[cursor:pointer] [&_button:hover]:[color:var(--ms-primary-text)]">
              <button type="button" onClick={() => onNavigate("spaces")}><Icon name="users" size={16} /> Explore rooms</button>
              <button type="button" onClick={() => onNavigate("notes")}><Icon name="file-text" size={16} /> Open notes</button>
              <button type="button" onClick={() => onNavigate("library")}><Icon name="folder" size={16} /> View recordings</button>
            </div>
          </section>
        </div> */}
      </div>
    </div>
  );
}
