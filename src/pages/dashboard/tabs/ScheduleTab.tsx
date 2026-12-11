import { useMemo, useState, type FormEvent } from "react";
import { Icon } from "../../../components/svgIcons";
import { initialContacts } from "../../../data/contacts";
import { useTimeout } from "../../../hooks/useTimeout";
import type { Contact, Meeting } from "../../../types/homePage.types";
import MeetingListView from "../MeetingListView";

interface ScheduleTabProps {
  meetings: Meeting[];
  copiedId: string | null;
  storageError: string | null;
  onCopy: (link: string, id: string) => void;
  onJoin: (link: string) => void;
  onSchedule: (meeting: Meeting) => void;
}

function getLocalDateTimeMinimum() {
  const date = new Date();
  date.setSeconds(0, 0);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function createMeetingId() {
  return typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function ScheduleTab({
  meetings,
  copiedId,
  storageError,
  onCopy,
  onJoin,
  onSchedule,
}: ScheduleTabProps) {
  const [scheduleData, setScheduleData] = useState({
    title: "",
    date: "",
    duration: "30",
  });
  const [selectedContacts, setSelectedContacts] = useState<Contact[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [isContactPickerOpen, setIsContactPickerOpen] = useState(false);
  const [scheduled, setScheduled] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { scheduleTimeout } = useTimeout();

  const filteredContacts = useMemo(() => {
    const query = contactSearch.trim().toLowerCase();
    return initialContacts.filter((contact) => {
      if (!query) return true;
      return (
        contact.name.toLowerCase().includes(query) ||
        contact.role.toLowerCase().includes(query) ||
        contact.email.toLowerCase().includes(query)
      );
    });
  }, [contactSearch]);

  const handleToggleContact = (contact: Contact) => {
    setSelectedContacts((current) => {
      const exists = current.some((item) => item.id === contact.id);
      return exists
        ? current.filter((item) => item.id !== contact.id)
        : [...current, contact];
    });
  };

  const handleScheduleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const startsAt = new Date(scheduleData.date);
    if (
      !Number.isFinite(startsAt.getTime()) ||
      startsAt.getTime() <= Date.now()
    ) {
      setFormError("Choose a date and time in the future.");
      return;
    }

    const roomId = `oka-${createMeetingId()}`;
    const invitees = selectedContacts.map((contact) => contact.name);
    const participantCount = Math.max(1, selectedContacts.length + 1);
    onSchedule({
      id: createMeetingId(),
      title: scheduleData.title.trim(),
      time: startsAt.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
      duration: `${scheduleData.duration}m`,
      host: "You",
      category: "Scheduled meeting",
      participants: participantCount,
      color: "#2563EB",
      link: `https://oka.io/room/${roomId}`,
      startsAt: startsAt.toISOString(),
      invitees,
    });
    setFormError(null);
    setScheduled(true);
    setSelectedContacts([]);
    setContactSearch("");
    setIsContactPickerOpen(false);
    setScheduleData({ title: "", date: "", duration: "30" });
    scheduleTimeout(() => setScheduled(false), 3000);
  };

  return (
    <div className="mt [width:100%] [height:100%] [display:grid] [grid-template-columns:minmax(340px,_0.78fr)_minmax(0,_1.22fr)] [font-family:var(--ms-font)] [font-size:0.9rem] [color:var(--ms-text-main)] max-[860px]:[height:auto] max-[860px]:[min-height:calc(100vh_-_226px)] max-[860px]:[grid-template-columns:minmax(0,_0.9fr)_minmax(0,_1.1fr)] max-[680px]:[min-height:0] max-[680px]:[grid-template-columns:1fr] max-[1120px]:[grid-template-columns:minmax(300px,_0.9fr)_minmax(0,_1.1fr)]">
      <section className="mt__left schedule [display:flex] [flex-direction:column] [gap:0] [padding:32px_clamp(20px,_2.5vw,_36px)] [border-right:1px_solid_var(--ms-border)] [background:transparent] [overflow-y:auto] max-[680px]:[padding:24px_20px] max-[680px]:[border-right:0] max-[680px]:[border-bottom:1px_solid_var(--ms-border)] [justify-content:center]" aria-label="Schedule a meeting">
        <div className="mt__page-intro [margin-bottom:28px] [&_h2]:[margin:0_0_7px] [&_h2]:[color:var(--ms-text-main)] [&_h2]:[font-size:1.35rem] [&_h2]:[font-weight:700] [&_h2]:[letter-spacing:-0.025em] [&_p]:[max-width:38ch] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] [&_p]:[font-size:0.86rem] [&_p]:[line-height:1.55]">
          <h2>Plan a meeting</h2>
          <p>
            Choose a time and duration. Your upcoming meetings stay together
            here.
          </p>
        </div>

        {scheduled ? (
          <div className="mt__confirm [display:flex] [align-items:flex-start] [gap:12px] [padding:16px] [border:1px_solid_rgba(var(--ms-success-rgb),_0.28)] [border-radius:var(--ms-radius-md)] [background:var(--ms-emerald-soft)] [color:var(--ms-success-text)] [font-size:0.86rem] [line-height:1.5] [&_strong]:[display:block] [&_strong]:[margin-bottom:2px] [&_strong]:[color:var(--ms-text-main)] [&_strong]:[font-weight:700]" role="status">
            <Icon name="check-circle" size={18} />
            <div>
              <strong>Meeting scheduled.</strong>
              It has been added to your upcoming meetings.
            </div>
          </div>
        ) : (
          <form onSubmit={handleScheduleSubmit} className="mt__form [display:flex] [flex-direction:column] [gap:16px]">
            <label className="mt__field [display:flex] [min-width:0] [flex-direction:column] [gap:7px]">
              <span className="mt__label [color:var(--ms-text-muted)] [font-size:0.78rem] [font-weight:600]">Meeting title</span>
              <input
                type="text"
                className="mt__input [width:100%] [min-width:0] [height:44px] [padding:0_12px] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-md)] [outline:none] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [transition:border-color_0.15s_ease,_box-shadow_0.15s_ease] [&:focus-visible]:[border-color:var(--ms-primary)] [&:focus-visible]:[box-shadow:0_0_0_3px_rgba(var(--ms-primary-rgb),_0.14)] [&::placeholder]:[color:var(--ms-text-subtle)]"
                placeholder="e.g. Sprint retrospective"
                required
                value={scheduleData.title}
                onChange={(event) => {
                  setScheduleData({
                    ...scheduleData,
                    title: event.target.value,
                  });
                  setFormError(null);
                }}
              />
            </label>

            <div className="mt__row [display:grid] [grid-template-columns:minmax(0,_1.3fr)_minmax(120px,_0.7fr)] [gap:12px] max-[600px]:[grid-template-columns:1fr]">
              <label className="mt__field [display:flex] [min-width:0] [flex-direction:column] [gap:7px]">
                <span className="mt__label [color:var(--ms-text-muted)] [font-size:0.78rem] [font-weight:600]">Date &amp; time</span>
                <input
                  type="datetime-local"
                  className="mt__input [width:100%] [min-width:0] [height:44px] [padding:0_12px] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-md)] [outline:none] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [transition:border-color_0.15s_ease,_box-shadow_0.15s_ease] [&:focus-visible]:[border-color:var(--ms-primary)] [&:focus-visible]:[box-shadow:0_0_0_3px_rgba(var(--ms-primary-rgb),_0.14)] [&::placeholder]:[color:var(--ms-text-subtle)]"
                  required
                  min={getLocalDateTimeMinimum()}
                  value={scheduleData.date}
                  onChange={(event) => {
                    setScheduleData({
                      ...scheduleData,
                      date: event.target.value,
                    });
                    setFormError(null);
                  }}
                />
              </label>
            </div>

            <div className="mt__invite-section [display:flex] [flex-direction:column] [gap:10px]">
              <div className="mt__invite-header [display:flex] [align-items:center] [justify-content:space-between] [gap:12px]">
                <span className="mt__label [color:var(--ms-text-muted)] [font-size:0.78rem] [font-weight:600]">Invite participants</span>
                <button
                  type="button"
                  className="mt__guest-btn [display:inline-flex] [align-items:center] [justify-content:center] [gap:6px] [min-height:32px] [padding:0_12px] [border:1px_solid_rgba(var(--ms-primary-rgb),_0.2)] [border-radius:999px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)] [font:inherit] [font-size:0.78rem] [font-weight:600] [cursor:pointer] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[background:rgba(var(--ms-primary-rgb),_0.08)] [&:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.35)] [&:active]:[transform:translateY(1px)]"
                  onClick={() => setIsContactPickerOpen(true)}
                >
                  <Icon name="user-plus" size={14} />
                  Add participant
                </button>
              </div>

              <div className="mt__invite-result [min-height:58px] [display:flex] [align-items:center] [padding:12px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-md)] [background:var(--ms-surface-alt)] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] [&_p]:[font-size:0.8rem] [&_input:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&_input:focus-visible]:[outline-offset:2px]">
                {selectedContacts.length > 0 ? (
                  <div className="mt__invite-tags [display:grid] [grid-template-columns:repeat(8,_28px)] [gap:8px]" aria-live="polite">
                    {selectedContacts.map((contact) => (
                      <button
                        key={contact.id}
                        type="button"
                        className="mt__invite-tag [display:grid] [place-items:center] [width:28px] [height:28px] [padding:0] [border:0] [border-radius:50%] [background:transparent] [font:inherit] [cursor:pointer] [transition:box-shadow_0.15s_ease] [&:hover]:[box-shadow:var(--ms-shadow-sm)]"
                        onClick={() => handleToggleContact(contact)}
                        title={`Remove ${contact.name}`}
                      >
                        <span
                          className="mt__invite-tag-avatar [display:inline-grid] [place-items:center] [width:28px] [height:28px] [border-radius:50%] [color:#fff] [font-size:0.6rem] [font-weight:700]"
                          style={{ background: contact.color }}
                          aria-hidden="true"
                        >
                          {contact.initials}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p>No contacts selected yet.</p>
                )}
              </div>
            </div>

            {formError && (
              <p className="mt__error [margin:0] [color:var(--ms-danger-text)] [font-size:0.8rem] [line-height:1.45]" role="alert">
                {formError}
              </p>
            )}

            <button type="submit" className="mt__schedule-btn [display:inline-flex] [min-height:44px] [align-items:center] [justify-content:center] [gap:8px] [padding:0_16px] [border:0] [border-radius:var(--ms-radius-md)] [background:var(--ms-primary)] [color:#fff] [font:inherit] [font-weight:650] [cursor:pointer] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[transform:translateY(-1px)] [&:hover]:[background:var(--ms-primary-hover)] [&:focus-visible]:[outline:3px_solid_rgba(var(--ms-primary-rgb),_0.3)] [&:focus-visible]:[outline-offset:2px] [&:active]:[transform:translateY(1px)]">
              <Icon name="calendar" size={15} />
              Schedule meeting
            </button>
          </form>
        )}
        {isContactPickerOpen && (
          <div
            className="mt__contact-overlay [position:fixed] [inset:0] [z-index:100] [display:grid] [place-items:center] [padding:20px] [background:rgba(22,_30,_28,_0.4)]"
            role="dialog"
            aria-modal="true"
            aria-label="Add participants"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setIsContactPickerOpen(false);
              }
            }}
          >
            <div className="mt__contact-modal [width:min(100%,_500px)] [display:flex] [flex-direction:column] [gap:16px] [padding:20px] [border:1px_solid_var(--ms-border)] [border-radius:18px] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-pop)]">
              <div className="mt__contact-modal-header [display:flex] [align-items:flex-start] [justify-content:space-between] [gap:12px] [&_h3]:[margin:0] [&_h3]:[color:var(--ms-text-main)] [&_h3]:[font-size:1.05rem] [&_h3]:[font-weight:700] [&_p]:[margin:4px_0_0] [&_p]:[color:var(--ms-text-muted)] [&_p]:[font-size:0.78rem]">
                <div>
                  <h3>Add participants</h3>
                  <p>Select contacts to invite.</p>
                </div>
                <button
                  type="button"
                  className="mt__contact-close [border:0] [background:var(--ms-surface-alt)] [color:var(--ms-text-muted)] [width:28px] [height:28px] [border-radius:8px] [font-size:1.3rem] [line-height:1] [cursor:pointer]"
                  aria-label="Close contact picker"
                  onClick={() => setIsContactPickerOpen(false)}
                >
                  ×
                </button>
              </div>

              <label
                className="mt__contact-search [display:flex] [align-items:center] [gap:8px] [min-height:42px] [padding:0_12px] [border:1px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-md)] [background:var(--ms-surface-alt)] [&_input]:[width:100%] [&_input]:[height:100%] [&_input]:[border:0] [&_input]:[background:transparent] [&_input]:[color:var(--ms-text-main)] [&_input]:[font:inherit] [&_input]:[outline:none] [&_input::placeholder]:[color:var(--ms-text-subtle)]"
                aria-label="Search contacts"
              >
                <Icon name="search" size={14} />
                <input
                  type="search"
                  placeholder="Search contacts"
                  value={contactSearch}
                  onChange={(event) => setContactSearch(event.target.value)}
                  autoFocus
                />
              </label>

              <div className="mt__contact-list [display:flex] [flex-direction:column] [gap:8px] [max-height:280px] [overflow-y:auto] [padding-right:4px] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent]">
                {filteredContacts.length > 0 ? (
                  filteredContacts.map((contact) => {
                    const isSelected = selectedContacts.some(
                      (item) => item.id === contact.id,
                    );
                    return (
                      <button
                        key={contact.id}
                        type="button"
                        className={`mt__contact-option ${isSelected ? "is-selected" : ""} [display:grid] [grid-template-columns:auto_minmax(0,_1fr)_auto] [align-items:center] [gap:12px] [width:100%] [padding:10px_12px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-md)] [background:var(--ms-surface)] [color:var(--ms-text-main)] [text-align:left] [cursor:pointer] [transition:border-color_0.15s_ease,_background_0.15s_ease,_box-shadow_0.15s_ease] [&:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.3)] [&:hover]:[background:var(--ms-surface-alt)] [&.is-selected]:[border-color:rgba(var(--ms-primary-rgb),_0.4)] [&.is-selected]:[background:var(--ms-primary-soft)]`}
                        onClick={() => {
                          handleToggleContact(contact);
                        }}
                      >
                        <span
                          className="mt__contact-avatar [display:grid] [place-items:center] [width:36px] [height:36px] [border-radius:50%] [color:#fff] [font-size:0.74rem] [font-weight:700]"
                          style={{ background: contact.color }}
                        >
                          {contact.initials}
                        </span>
                        <span className="mt__contact-meta [display:flex] [min-width:0] [flex-direction:column] [gap:2px] [&_strong]:[overflow:hidden] [&_strong]:[color:var(--ms-text-main)] [&_strong]:[font-size:0.9rem] [&_strong]:[text-overflow:ellipsis] [&_strong]:[white-space:nowrap] [&_small]:[color:var(--ms-text-muted)] [&_small]:[font-size:0.72rem] [&_small]:[overflow:hidden] [&_small]:[text-overflow:ellipsis] [&_small]:[white-space:nowrap]">
                          <strong>{contact.name}</strong>
                          <small>{contact.role}</small>
                        </span>
                        <span
                          className={`mt__contact-check ${isSelected ? "is-selected" : ""} [display:inline-flex] [align-items:center] [justify-content:center] [min-width:62px] [padding:6px_10px] [border:1px_solid_var(--ms-border-strong)] [border-radius:999px] [background:transparent] [color:var(--ms-text-muted)] [font-size:0.72rem] [font-weight:600] [&.is-selected]:[border-color:transparent] [&.is-selected]:[background:var(--ms-primary)] [&.is-selected]:[color:#fff]`}
                        >
                          {isSelected ? "Added" : "Add"}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="mt__empty mt__empty--compact [padding:18px] [padding-top:8px] [display:flex] [flex-direction:column] [gap:6px]">
                    <p className="mt__empty-title [margin:0] [font-weight:700] [font-size:1rem]">No contacts found</p>
                    <p className="mt__empty-desc [margin:0] [color:var(--ms-text-muted)] [max-width:36ch] [line-height:1.5]">
                      Try a different search term.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt__contact-modal-actions [display:flex] [justify-content:flex-end] [gap:10px]">
                <button
                  type="button"
                  className="mt__contact-action mt__contact-action--secondary [display:inline-flex] [align-items:center] [justify-content:center] [min-height:38px] [padding:0_14px] [border-radius:var(--ms-radius-md)] [border:1px_solid_var(--ms-border)] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [font-weight:600] [cursor:pointer] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:active]:[transform:translateY(1px)] [&:hover]:[background:var(--ms-surface-alt)]"
                  onClick={() => setIsContactPickerOpen(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="mt__contact-action mt__contact-action--primary [display:inline-flex] [align-items:center] [justify-content:center] [min-height:38px] [padding:0_14px] [border-radius:var(--ms-radius-md)] [border:1px_solid_var(--ms-border)] [background:var(--ms-surface)] [color:var(--ms-text-main)] [font:inherit] [font-weight:600] [cursor:pointer] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:active]:[transform:translateY(1px)] [border-color:transparent] [background:var(--ms-primary)] [color:#fff] [&:hover]:[background:var(--ms-primary-hover)]"
                  onClick={() => setIsContactPickerOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
        {storageError && (
          <p className="mt__error [margin:0] [color:var(--ms-danger-text)] [font-size:0.8rem] [line-height:1.45]" role="alert">
            {storageError}
          </p>
        )}
      </section>

      <section className="mt__right [display:flex] [flex-direction:column] [padding:36px_clamp(20px,_3vw,_44px)] [overflow:hidden] max-[680px]:[min-height:300px] max-[680px]:[padding:24px_20px] [min-width:0]" aria-label="Upcoming meetings">
        <div className="mt__right-head [display:flex] [align-items:flex-start] [gap:12px] [margin-bottom:20px] [justify-content:space-between] max-[680px]:[flex-wrap:wrap]">
          <div>
            <h2 className="mt__section-title [margin:0] [font-size:0.9rem] [font-weight:700] [color:var(--ms-text-main)] [letter-spacing:-0.025em] [.mt__right-head_&]:[margin:0]">Upcoming meetings</h2>
            <p className="mt__recent-subtitle [margin:5px_0_0] [color:var(--ms-text-muted)] [font-size:0.84rem] [line-height:1.55]">
              Your next scheduled conversations.
            </p>
          </div>
          <span className="mt__right-count [font-size:0.8rem] [color:var(--ms-text-muted)] [font-variant-numeric:tabular-nums]">
            {meetings.length} meeting{meetings.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt__list [flex:1] [min-height:0] [padding:0_10px] [overflow-y:auto] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent] [&::-webkit-scrollbar]:[width:6px] [&::-webkit-scrollbar-thumb]:[background:var(--ms-border-strong)] [&::-webkit-scrollbar-thumb]:[border-radius:3px]">
          {meetings.length > 0 ? (
            <MeetingListView
              items={meetings}
              copiedId={copiedId}
              onCopy={onCopy}
              onJoin={onJoin}
            />
          ) : (
            <div className="mt__empty [padding-top:8px] [display:flex] [flex-direction:column] [gap:6px]">
              <p className="mt__empty-title [margin:0] [font-weight:700] [font-size:1rem]">Nothing scheduled yet</p>
              <p className="mt__empty-desc [margin:0] [color:var(--ms-text-muted)] [max-width:36ch] [line-height:1.5]">
                Use the form to add your first upcoming meeting.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
