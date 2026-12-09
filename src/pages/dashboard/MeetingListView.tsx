import { Icon } from "../../components/svgIcons";
import type { Meeting } from "../../types/homePage.types";

interface MeetingListViewProps {
  items: Meeting[];
  copiedId: string | null;
  onCopy: (link: string, id: string) => void;
  onJoin: (link: string) => void;
}

export default function MeetingListView({
  items,
  copiedId,
  onCopy,
  onJoin,
}: MeetingListViewProps) {
  if (items.length === 0) {
    return (
      <div className="ms-empty-state">
        <Icon name="calendar" size={32} />
        <p className="ms-empty-state__title">No meetings found</p>
        <p className="ms-empty-state__subtitle">
          Your schedule is completely clear for this filter.
        </p>
      </div>
    );
  }

  return (
    <div className="ms-meeting-list">
      {items.map((meeting) => {
        const isUserHost = meeting.host === "You";
        const isCopied = copiedId === meeting.id;
        const startsAt = meeting.startsAt ? new Date(meeting.startsAt) : null;
        const hasValidStart = startsAt && Number.isFinite(startsAt.getTime());

        const dateLabel = hasValidStart
          ? startsAt!.toLocaleDateString([], {
              month: "short",
              day: "numeric",
            })
          : null;
        const timeLabel = hasValidStart
          ? startsAt!.toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })
          : meeting.time;

        // Meeting hasn't started yet → disable join
        const isNotStarted = hasValidStart
          ? startsAt!.getTime() > Date.now()
          : false;

        return (
          <div key={meeting.id} className="ms-meeting-item">
            <div
              className={`ms-meeting-item__time-badge${dateLabel ? " ms-meeting-item__time-badge--dated" : ""}`}
              style={{ "--item-accent": meeting.color } as React.CSSProperties}
            >
              {dateLabel && (
                <span className="ms-meeting-item__date">{dateLabel}</span>
              )}
              <span className="ms-meeting-item__time">{timeLabel}</span>
              <span className="ms-meeting-item__duration">
                {meeting.duration}
              </span>
            </div>

            <div className="ms-meeting-item__info">
              <div className="ms-meeting-item__header-row">
                <span className="ms-meeting-item__title">{meeting.title}</span>
                <span className="ms-meeting-item__category">
                  {meeting.category}
                </span>
              </div>
              <div className="ms-meeting-item__meta">
                <span className="ms-meeting-item__host">
                  Host: <strong>{meeting.host}</strong>
                </span>
                <span className="ms-meta-divider">·</span>
                <span className="ms-meeting-item__participants">
                  <Icon name="users" size={13} /> {meeting.participants}{" "}
                  participants
                </span>
              </div>
            </div>

            <div className="ms-meeting-item__actions">
              <button
                type="button"
                className={`ms-icon-btn ms-icon-btn--sm ${isCopied ? "is-copied" : ""}`}
                title={isCopied ? "Link Copied!" : "Copy meeting link"}
                onClick={() => onCopy(meeting.link, meeting.id)}
              >
                <Icon name={isCopied ? "check" : "copy"} size={14} />
              </button>

              <button
                type="button"
                className={`ms-btn ms-btn--sm ${
                  isUserHost ? "ms-btn--orange" : "ms-btn--primary"
                }`}
                style={{ cursor: "default" }}
                onClick={() => onJoin(meeting.link)}
                disabled={isNotStarted}
                title={
                  isNotStarted
                    ? `Available at ${timeLabel}${dateLabel ? `, ${dateLabel}` : ""}`
                    : undefined
                }
              >
                <Icon name="video" size={14} />
                <span>{isUserHost ? "Start Call" : "Join Call"}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
