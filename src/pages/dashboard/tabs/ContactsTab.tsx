import { useMemo, useState } from "react";
import { Icon } from "../../../components/svgIcons";
import { initialContacts } from "../../../data/contacts";
import type { Contact } from "../../../types/homePage.types";

interface ContactsTabProps {
  query: string;
  now: Date;
  onCall: (roomId: string) => void;
}

export default function ContactsTab({ query, now, onCall }: ContactsTabProps) {
  const [contactQuery, setContactQuery] = useState("");
  const [activeContactFilter, setActiveContactFilter] = useState<
    "all" | "online" | "offline"
  >("all");
  const filteredContacts = useMemo(() => {
    const search = query.trim().toLowerCase();
    return initialContacts
      .filter((contact: Contact) => {
        if (activeContactFilter === "online") return contact.online;
        if (activeContactFilter === "offline") return !contact.online;
        return true;
      })
      .filter(
        (contact: Contact) => {
          const localSearch = contactQuery.trim().toLowerCase();
          const matchesGlobal =
            !search ||
            contact.name.toLowerCase().includes(search) ||
            contact.role.toLowerCase().includes(search) ||
            contact.email.toLowerCase().includes(search);
          const matchesLocal =
            !localSearch ||
            contact.name.toLowerCase().includes(localSearch) ||
            contact.role.toLowerCase().includes(localSearch) ||
            contact.email.toLowerCase().includes(localSearch);
          return matchesGlobal && matchesLocal;
        },
      );
  }, [query, activeContactFilter, contactQuery]);

  return (
    <div className="ms-contact">
      <section className="ms-card ms-contacts-card">
        <div className="ms-card__header">
          <div>
            <h2 className="ms-card__title">Team Directory</h2>
            <span className="ms-card__caption">
              Showing {filteredContacts.length} of {initialContacts.length}{" "}
              contacts
            </span>
          </div>

          <div className="ms-contact__search">
            <input
              type="search"
              name="search"
              id="contact-search"
              placeholder="Search contacts"
              value={contactQuery}
              onChange={(event) => setContactQuery(event.target.value)}
            />
          </div>

          <div className="ms-card__actions">
            <div
              className="ms-segmented-control"
              role="group"
              aria-label="Filter status"
            >
              <button
                type="button"
                className={activeContactFilter === "all" ? "is-active" : ""}
                aria-pressed={activeContactFilter === "all"}
                onClick={() => setActiveContactFilter("all")}
              >
                All
              </button>
              <button
                type="button"
                className={activeContactFilter === "online" ? "is-active" : ""}
                aria-pressed={activeContactFilter === "online"}
                onClick={() => setActiveContactFilter("online")}
              >
                Online
              </button>
              <button
                type="button"
                className={activeContactFilter === "offline" ? "is-active" : ""}
                aria-pressed={activeContactFilter === "offline"}
                onClick={() => setActiveContactFilter("offline")}
              >
                Offline
              </button>
            </div>

            <button type="button" className="ms-btn ms-btn--primary ms-btn--sm">
              <Icon name="user-plus" size={15} />
              <span>Invite Member</span>
            </button>
          </div>
        </div>

        <div className="ms-card__body contacts">
          {filteredContacts.length === 0 ? (
            <div className="ms-empty-state">
              <Icon name="users" size={36} />
              <p className="ms-empty-state__title">No contacts found</p>
              <p className="ms-empty-state__subtitle">
                Try adjusting your search criteria or filter tags.
              </p>
            </div>
          ) : (
            <div className="ms-contacts-grid">
              {filteredContacts.map((c: Contact) => (
                <div className="ms-contact-card" key={c.id}>
                  <div className="ms-contact-card__avatar-area">
                    <span
                      className="ms-avatar ms-avatar--lg"
                      style={{ background: c.color }}
                    >
                      {c.initials}
                    </span>
                    <span
                      className={`ms-presence ms-presence--lg ${c.online ? "is-online" : "is-offline"}`}
                      title={c.online ? "Active Now" : "Offline"}
                    />
                  </div>

                  <div className="ms-contact-card__info">
                    <h3 className="ms-contact-card__name">{c.name}</h3>
                    <span className="ms-contact-card__role">{c.role}</span>
                    <span className="ms-contact-card__time">
                      {now.toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: c.timeZone,
                      })}{" "}
                      local time
                    </span>
                  </div>

                  <div className="ms-contact-card__actions">
                    <button
                      type="button"
                      className="ms-btn ms-btn--primary ms-btn--xs"
                      title={`Start video call with ${c.name}`}
                      onClick={() => onCall(`direct-${c.id}`)}
                    >
                      <Icon name="video" size={14} />
                      <span>Call</span>
                    </button>
                    <button
                      type="button"
                      className="ms-btn ms-btn--ghost ms-btn--xs"
                      title={`Send direct message to ${c.name}`}
                    >
                      <Icon name="message" size={14} />
                      <span>Message</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
