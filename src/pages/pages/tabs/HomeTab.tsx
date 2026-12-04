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
    <div className="hm">
      <div className="hm__inner">
        <header className="hm__masthead">
          <div>
            <p className="hm__eyebrow">YOUR DAY AT A GLANCE</p>
            <h1 className="hm__greeting">{greeting}</h1>
            <p className="hm__date">{dateString}</p>
          </div>
          <p className="hm__clock" aria-label="Current time">
            {clockString}
          </p>
        </header>

        <div className="hm__body">
          <section className="hm__start" aria-label="Start or join a call">
            <button
              type="button"
              className="hm__slab"
              onClick={() => onNavigateToMeetings("create")}
            >
              <span className="hm__slab-icon">
                <Icon name="video" size={30} />
              </span>
              <span className="hm__slab-text">
                <span className="hm__slab-title">Start a meeting</span>
                <span className="hm__slab-desc">
                  Your room is ready when you are
                </span>
              </span>
              <span className="hm__slab-go" aria-hidden="true">
                <Icon name="arrow-right" size={20} />
              </span>
            </button>

            <ul className="hm__rows">
              {quietActions.map((action) => (
                <li key={action.title}>
                  <button
                    type="button"
                    className="hm__row"
                    onClick={action.onClick}
                  >
                    <span className="hm__row-icon">
                      <Icon name={action.icon} size={18} />
                    </span>
                    <span className="hm__row-text">
                      <span className="hm__row-title">{action.title}</span>
                      <span className="hm__row-desc">{action.desc}</span>
                    </span>
                    <span className="hm__row-go">
                      <Icon name="arrow-right" size={16} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="hm__next" aria-label="Upcoming meetings">
            <div className="hm__next-head">
              <h2 className="hm__next-title">Up next</h2>
              {upcomingMeetings.length > 0 && (
                <button
                  type="button"
                  className="hm__link"
                  onClick={() => onNavigate("schedule")}
                >
                  See schedule
                </button>
              )}
            </div>

            {upcomingMeetings.length > 0 ? (
              <div className="hm__list">
                <MeetingListView
                  items={upcomingMeetings}
                  copiedId={copiedId}
                  onCopy={onCopy}
                  onJoin={onJoin}
                />
              </div>
            ) : (
              <div className="hm__empty">
                <p className="hm__empty-title">Nothing on the books</p>
                <p className="hm__empty-desc">
                  Scheduled meetings will show up here with a one-click join.
                </p>
                <button
                  type="button"
                  className="hm__link hm__link--strong"
                  onClick={() => onNavigate("schedule")}
                >
                  Schedule a meeting
                </button>
              </div>
            )}
          </section>
        </div>
        {/* 
        <div className="hm__extras">
          <section className="hm__extra-card">
            <div className="hm__extra-heading">
              <div><span className="hm__eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Recent calls</h2></div>
              <button type="button" className="hm__link" onClick={() => onNavigate("insights")}>Weekly insights</button>
            </div>
            {recentCalls.slice(0, 3).map((call) => (
              <div className="hm__recent-row" key={call.id}>
                <span className="hm__recent-icon"><Icon name="clock" size={17} /></span>
                <span className="hm__recent-info"><strong>{call.title}</strong><small>{new Date(call.startedAt).toLocaleDateString()} · {call.duration} · {call.attendees}</small></span>
                <button type="button" className="ms-btn ms-btn--secondary ms-btn--sm" onClick={() => onJoin(`https://oka.io/room/${call.roomId}`)}>Rejoin</button>
              </div>
            ))}
          </section>
          <section className="hm__extra-card hm__shortcut-card">
            <span className="hm__eyebrow">A LITTLE MORE ROOM</span>
            <h2>Make space for good work.</h2>
            <div className="hm__quick-links">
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
