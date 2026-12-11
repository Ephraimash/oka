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
      <div className="ms-empty-state [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [gap:10px] [padding:48px_24px] [color:var(--ms-text-muted)] [text-align:center]">
        <Icon name="calendar" size={32} />
        <p className="ms-empty-state__title [margin:12px_0_4px] [font-size:var(--ms-text-base)] [font-weight:600] [color:var(--ms-text-main)]">No meetings found</p>
        <p className="ms-empty-state__subtitle [margin:0] [font-size:var(--ms-text-sm)] [font-weight:500] [color:var(--ms-text-muted)] [max-width:320px]">
          Your schedule is completely clear for this filter.
        </p>
      </div>
    );
  }

  return (
    <div className="ms-meeting-list [display:flex] [flex-direction:column] [gap:10px]">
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
          <div key={meeting.id} className="ms-meeting-item [@container_(max-width:_420px)]:[.hm__list_&]:[display:grid] [@container_(max-width:_420px)]:[.hm__list_&]:[grid-template-columns:82px_minmax(0,_1fr)] [@container_(max-width:_420px)]:[.hm__list_&]:[align-items:center] [@container_(max-width:_420px)]:[.hm__list_&]:[gap:8px_12px] [@container_(max-width:_420px)]:[.hm__list_&]:[padding:12px] [display:flex] [align-items:center] [gap:16px] [padding:14px_16px] [background:var(--ms-surface)] [border:1.5px_solid_var(--ms-border-strong)] [border-radius:12px] [transition:border-color_0.15s_ease,_box-shadow_0.15s_ease] [&:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.3)] [&:hover]:[box-shadow:var(--ms-shadow-sm)] max-[600px]:[flex-direction:column] max-[600px]:[align-items:flex-start]">
            <div
              className={`ms-meeting-item__time-badge${dateLabel ? " ms-meeting-item__time-badge--dated" : ""} [@container_(max-width:_420px)]:[.hm__list_&]:[grid-row:1_/_span_2] [flex:none] [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [min-width:72px] [height:48px] [border-radius:8px] [background:color-mix(_in_srgb,_var(--meeting-accent,_var(--item-accent,_var(--ms-primary)))_12%,_transparent_)] [border:1px_solid_color-mix(_in_srgb,_var(--meeting-accent,_var(--item-accent,_var(--ms-primary)))_25%,_transparent_)] [html[data-appearance='dark']_&]:[--meeting-accent:color-mix(_in_srgb,_var(--item-accent,_var(--ms-primary))_58%,_#d5dbea_)] [height:auto] [min-width:82px] [min-height:58px] [padding:5px_7px] [gap:1px]`}
              style={{ "--item-accent": meeting.color } as React.CSSProperties}
            >
              {dateLabel && (
                <span className="ms-meeting-item__date [color:var(--ms-text-muted)] [font-size:0.62rem] [font-weight:600] [line-height:1.1]">{dateLabel}</span>
              )}
              <span className="ms-meeting-item__time [font-size:0.82rem] [font-weight:700] [color:var(--meeting-accent,_var(--item-accent,_var(--ms-primary)))] [line-height:1.2]">{timeLabel}</span>
              <span className="ms-meeting-item__duration [font-size:0.68rem] [font-weight:500] [color:var(--ms-text-muted)]">
                {meeting.duration}
              </span>
            </div>

            <div className="ms-meeting-item__info [@container_(max-width:_420px)]:[.hm__list_&]:[grid-column:2] [flex:1] [min-width:0] [display:flex] [flex-direction:column] [gap:4px]">
              <div className="ms-meeting-item__header-row [@container_(max-width:_420px)]:[.hm__list_&]:[flex-wrap:wrap] [@container_(max-width:_420px)]:[.hm__list_&]:[gap:4px_8px] [display:flex] [align-items:center] [gap:8px] [min-width:0]">
                <span className="ms-meeting-item__title [@container_(max-width:_420px)]:[.hm__list_&]:[flex:1_1_100%] [@container_(max-width:_420px)]:[.hm__list_&]:[min-width:0] [font-size:0.9rem] [font-weight:700] [color:var(--ms-text-main)] [white-space:nowrap] [overflow:hidden] [text-overflow:ellipsis]">{meeting.title}</span>
                <span className="ms-meeting-item__category [flex:none] [font-size:0.68rem] [font-weight:600] [color:var(--ms-text-muted)] [background:var(--ms-surface-alt)] [padding:2px_8px] [border-radius:999px] [white-space:nowrap]">
                  {meeting.category}
                </span>
              </div>
              <div className="ms-meeting-item__meta [@container_(max-width:_420px)]:[.hm__list_&]:[flex-wrap:wrap] [@container_(max-width:_420px)]:[.hm__list_&]:[row-gap:2px] [display:flex] [align-items:center] [gap:6px] [font-size:0.78rem] [color:var(--ms-text-muted)]">
                <span className="ms-meeting-item__host [&_strong]:[color:var(--ms-text-main)] [&_strong]:[font-weight:600]">
                  Host: <strong>{meeting.host}</strong>
                </span>
                <span className="ms-meta-divider [color:var(--ms-text-muted)] [opacity:0.5]">·</span>
                <span className="ms-meeting-item__participants [display:inline-flex] [align-items:center] [gap:4px]">
                  <Icon name="users" size={13} /> {meeting.participants}{" "}
                  participants
                </span>
              </div>
            </div>

            <div className="ms-meeting-item__actions [@container_(max-width:_420px)]:[.hm__list_&]:[grid-column:2] [@container_(max-width:_420px)]:[.hm__list_&]:[justify-content:flex-end] [flex:none] [display:flex] [align-items:center] [gap:8px] max-[600px]:[width:100%] max-[600px]:[justify-content:flex-end]">
              <button
                type="button"
                className={`ms-icon-btn ms-icon-btn--sm ${isCopied ? "is-copied" : ""} [.ms-topbar_&]:[position:relative] [.ms-topbar_&]:[display:grid] [.ms-topbar_&]:[place-items:center] [.ms-topbar_&]:[flex-shrink:0] [.ms-topbar_&]:[width:var(--tb-control-h)] [.ms-topbar_&]:[height:var(--tb-control-h)] [.ms-topbar_&]:[padding:0] [.ms-topbar_&]:[border:0] [.ms-topbar_&]:[border-radius:var(--ms-radius-sm)] [.ms-topbar_&]:[background:transparent] [.ms-topbar_&]:[color:var(--ms-text-muted)] [.ms-topbar_&]:[cursor:pointer] [.ms-topbar_&:hover]:[background:var(--ms-surface-hover)] [.ms-topbar_&:hover]:[color:var(--ms-text-main)] [.ms-topbar_&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [.ms-topbar_&:focus-visible]:[outline-offset:-2px] [width:32px] [height:32px] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [color:var(--ms-text-muted)] [display:grid] [place-items:center] [cursor:pointer] [position:relative] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[background:var(--ms-surface-hover)] [&:hover]:[color:var(--ms-text-main)] [&.is-copied]:[background:var(--ms-emerald-soft)] [&.is-copied]:[color:var(--ms-emerald)] [&.is-copied]:[border-color:transparent] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:active]:[transform:translateY(1px)] [width:28px] [height:28px]`}
                title={isCopied ? "Link Copied!" : "Copy meeting link"}
                onClick={() => onCopy(meeting.link, meeting.id)}
              >
                <Icon name={isCopied ? "check" : "copy"} size={14} />
              </button>

              <button
                type="button"
                className={`ms-btn ms-btn--sm ${
                  isUserHost ? "ms-btn--orange" : "ms-btn--primary"
                } [background:var(--ms-primary)] [color:#fff] [&:hover]:[background:var(--ms-primary-hover)] [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [color:#ffffff] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [height:32px] [padding:0_12px] [gap:6px]`}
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
