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
    <div className="mt">
      <section className="mt__left" aria-label="Schedule a meeting">
        <div className="mt__page-intro">
          <h2>Plan a meeting</h2>
          <p>
            Choose a time and duration. Your upcoming meetings stay together
            here.
          </p>
        </div>

        {scheduled ? (
          <div className="mt__confirm" role="status">
            <Icon name="check-circle" size={18} />
            <div>
              <strong>Meeting scheduled.</strong>
              It has been added to your upcoming meetings.
            </div>
          </div>
        ) : (
          <form onSubmit={handleScheduleSubmit} className="mt__form">
            <label className="mt__field">
              <span className="mt__label">Meeting title</span>
              <input
                type="text"
                className="mt__input"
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

            <div className="mt__row">
              <label className="mt__field">
                <span className="mt__label">Date &amp; time</span>
                <input
                  type="datetime-local"
                  className="mt__input"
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
              <label className="mt__field">
                <span className="mt__label">Duration</span>
                <select
                  className="mt__input"
                  value={scheduleData.duration}
                  onChange={(event) =>
                    setScheduleData({
                      ...scheduleData,
                      duration: event.target.value,
                    })
                  }
                >
                  <option value="15">15 min</option>
                  <option value="30">30 min</option>
                  <option value="45">45 min</option>
                  <option value="60">1 hour</option>
                </select>
              </label>
            </div>

            <div className="mt__invite-section">
              <div className="mt__invite-header">
                <span className="mt__label">Invite participants</span>
                <button
                  type="button"
                  className="mt__guest-btn"
                  onClick={() => setIsContactPickerOpen(true)}
                >
                  <Icon name="user-plus" size={14} />
                  Add participant
                </button>
              </div>

              <div className="mt__invite-result">
                {selectedContacts.length > 0 ? (
                  <div className="mt__invite-tags" aria-live="polite">
                    {selectedContacts.map((contact) => (
                      <button
                        key={contact.id}
                        type="button"
                        className="mt__invite-tag"
                        onClick={() => handleToggleContact(contact)}
                        title={`Remove ${contact.name}`}
                      >
                        <span
                          className="mt__invite-tag-avatar"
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
              <p className="mt__error" role="alert">
                {formError}
              </p>
            )}

            <button type="submit" className="mt__schedule-btn">
              <Icon name="calendar" size={15} />
              Schedule meeting
            </button>
          </form>
        )}
        {isContactPickerOpen && (
          <div
            className="mt__contact-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Add participants"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setIsContactPickerOpen(false);
              }
            }}
          >
            <div className="mt__contact-modal">
              <div className="mt__contact-modal-header">
                <div>
                  <h3>Add participants</h3>
                  <p>Select contacts to invite.</p>
                </div>
                <button
                  type="button"
                  className="mt__contact-close"
                  aria-label="Close contact picker"
                  onClick={() => setIsContactPickerOpen(false)}
                >
                  ×
                </button>
              </div>

              <label
                className="mt__contact-search"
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

              <div className="mt__contact-list">
                {filteredContacts.length > 0 ? (
                  filteredContacts.map((contact) => {
                    const isSelected = selectedContacts.some(
                      (item) => item.id === contact.id,
                    );
                    return (
                      <button
                        key={contact.id}
                        type="button"
                        className={`mt__contact-option ${isSelected ? "is-selected" : ""}`}
                        onClick={() => {
                          handleToggleContact(contact);
                        }}
                      >
                        <span
                          className="mt__contact-avatar"
                          style={{ background: contact.color }}
                        >
                          {contact.initials}
                        </span>
                        <span className="mt__contact-meta">
                          <strong>{contact.name}</strong>
                          <small>{contact.role}</small>
                        </span>
                        <span
                          className={`mt__contact-check ${isSelected ? "is-selected" : ""}`}
                        >
                          {isSelected ? "Added" : "Add"}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="mt__empty mt__empty--compact">
                    <p className="mt__empty-title">No contacts found</p>
                    <p className="mt__empty-desc">
                      Try a different search term.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt__contact-modal-actions">
                <button
                  type="button"
                  className="mt__contact-action mt__contact-action--secondary"
                  onClick={() => setIsContactPickerOpen(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="mt__contact-action mt__contact-action--primary"
                  onClick={() => setIsContactPickerOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
        {storageError && (
          <p className="mt__error" role="alert">
            {storageError}
          </p>
        )}
      </section>

      <section className="mt__right" aria-label="Upcoming meetings">
        <div className="mt__right-head">
          <div>
            <h2 className="mt__section-title">Upcoming meetings</h2>
            <p className="mt__recent-subtitle">
              Your next scheduled conversations.
            </p>
          </div>
          <span className="mt__right-count">
            {meetings.length} meeting{meetings.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt__list">
          {meetings.length > 0 ? (
            <MeetingListView
              items={meetings}
              copiedId={copiedId}
              onCopy={onCopy}
              onJoin={onJoin}
            />
          ) : (
            <div className="mt__empty">
              <p className="mt__empty-title">Nothing scheduled yet</p>
              <p className="mt__empty-desc">
                Use the form to add your first upcoming meeting.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
