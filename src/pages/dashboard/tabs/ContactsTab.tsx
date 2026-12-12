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
      .filter((contact: Contact) => {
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
      });
  }, [query, activeContactFilter, contactQuery]);

  return (
    <div className="ms-contact [height:100%] [display:flex] [justify-content:center] [align-items:center] max-[860px]:[min-height:calc(100vh_-_226px)] [min-width:0]">
      <section className="ms-card ms-contacts-card [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [box-shadow:var(--ms-shadow-sm)] [padding:18px] [height:fit-content] [transition:box-shadow_0.2s_ease] [&:hover]:[box-shadow:var(--ms-shadow-sm)] [.ms-library_>_&]:[flex:1] [.ms-library_>_&]:[display:flex] [.ms-library_>_&]:[flex-direction:column] [.ms-library_>_&]:[overflow:hidden] [.ms-library_>_&]:[min-height:360px] [.ms-library_>_&]:[width:100%] max-[860px]:[.ms-library_>_&]:[flex:initial] max-[860px]:[.ms-library_>_&]:[min-height:min(320px,_calc(100vh_-_250px))] [width:min(100%,_1120px)] [height:100%] [min-height:min(360px,_calc(100vh_-_240px))] [display:flex] [flex-direction:column] [overflow:hidden] max-[860px]:[height:min(600px,_calc(100vh_-_250px))]">
        <div className="ms-card__header [display:flex] [align-items:flex-start] [justify-content:space-between] [flex-wrap:wrap] [gap:16px] [margin-bottom:22px]">
          <div>
            <h2 className="ms-card__title [margin:0] [font-size:1.12rem] [font-weight:700] [letter-spacing:-0.025em] [color:var(--ms-text-main)]">
              Team Directory
            </h2>
            <span className="ms-card__caption [display:block] [font-size:0.82rem] [color:var(--ms-text-muted)] [margin-top:2px] [line-height:1.55]">
              Showing {filteredContacts.length} of {initialContacts.length}{" "}
              contacts
            </span>
          </div>

          <div className="relative ms-contact__search [flex:1_1_240px] [width:min(100%,_400px)] [min-width:0] [&_input]:[width:100%] [&_input]:[height:36px] [&_input]:[border:1px_solid_var(--ms-border)] [&_input]:[border-radius:10px] [&_input]:[padding:0_15px_0_38px] [&_input]:[outline:none] [&_input]:[font-family:var(--ms-font)] [&_input]:[font-size:0.85rem] [&_input]:[color:var(--ms-text-main)] [&_input]:[background-color:var(--ms-surface)] [&_input]:[background-repeat:no-repeat] [&_input]:[background-position:12px_center] [&_input]:[transition:border-color_0.18s_ease,_box-shadow_0.18s_ease] [&_input::placeholder]:[font-family:var(--ms-font)] [&_input::placeholder]:[color:var(--ms-text-muted)] [&_input:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.4)] [&_input:focus]:[border-color:var(--ms-primary)] [&_input:focus]:[box-shadow:0_0_0_3px_rgba(var(--ms-primary-rgb),_0.12)]">
            <Icon
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ms-text-muted)]"
              name="search"
              size={15}
            />
            <input
              type="search"
              name="search"
              id="contact-search"
              placeholder="Search contacts"
              value={contactQuery}
              onChange={(event) => setContactQuery(event.target.value)}
            />
          </div>

          <div className="ms-card__actions [display:flex] [align-items:center] [gap:10px] [flex-wrap:wrap] [min-width:0]">
            <div
              className="ms-segmented-control [display:inline-flex] [max-width:100%] [flex-wrap:wrap] [padding:3px] [background:var(--ms-surface-alt)] [border-radius:var(--ms-radius-sm)] [border:1px_solid_var(--ms-border)] [&_button]:[height:26px] [&_button]:[padding:0_12px] [&_button]:[border:1px_solid_transparent] [&_button]:[background:transparent] [&_button]:[color:var(--ms-text-muted)] [&_button]:[font-family:inherit] [&_button]:[font-size:var(--ms-text-sm)] [&_button]:[font-weight:500] [&_button]:[border-radius:calc(var(--ms-radius-sm)_-_2px)] [&_button]:[cursor:pointer] [&_button]:[display:inline-flex] [&_button]:[align-items:center] [&_button]:[gap:6px] [&_button:hover]:[color:var(--ms-text-main)] [&_button:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&_button:focus-visible]:[outline-offset:1px]"
              role="group"
              aria-label="Filter status"
            >
              <button
                type="button"
                className={
                  activeContactFilter === "all"
                    ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]"
                    : ""
                }
                aria-pressed={activeContactFilter === "all"}
                onClick={() => setActiveContactFilter("all")}
              >
                All
              </button>
              <button
                type="button"
                className={
                  activeContactFilter === "online"
                    ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]"
                    : ""
                }
                aria-pressed={activeContactFilter === "online"}
                onClick={() => setActiveContactFilter("online")}
              >
                Online
              </button>
              <button
                type="button"
                className={
                  activeContactFilter === "offline"
                    ? "is-active [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]"
                    : ""
                }
                aria-pressed={activeContactFilter === "offline"}
                onClick={() => setActiveContactFilter("offline")}
              >
                Offline
              </button>
            </div>

            <button
              type="button"
              className="ms-btn ms-btn--primary ms-btn--sm [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-primary)] [color:#ffffff] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [height:32px] [padding:0_12px] [gap:6px]"
            >
              <Icon name="user-plus" size={15} />
              <span>Invite Member</span>
            </button>
          </div>
        </div>

        <div className="ms-card__body contacts [flex:1_1_auto] [min-height:0] [padding:2px] [overflow-y:auto] [overscroll-behavior:contain] [scroll-behavior:smooth] [scroll-padding-block:8px] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent] [padding:12px_15px] [&::-webkit-scrollbar]:[width:8px] [&::-webkit-scrollbar-thumb]:[background:var(--ms-border-strong)] [&::-webkit-scrollbar-thumb]:[border-radius:4px] [&::-webkit-scrollbar-thumb:hover]:[background:var(--ms-text-subtle)]">
          {filteredContacts.length === 0 ? (
            <div className="ms-empty-state [display:flex] [flex-direction:column] [align-items:center] [justify-content:center] [gap:10px] [padding:48px_24px] [color:var(--ms-text-muted)] [text-align:center]">
              <Icon name="users" size={36} />
              <p className="ms-empty-state__title [margin:12px_0_4px] [font-size:var(--ms-text-base)] [font-weight:600] [color:var(--ms-text-main)]">
                No contacts found
              </p>
              <p className="ms-empty-state__subtitle [margin:0] [font-size:var(--ms-text-sm)] [font-weight:500] [color:var(--ms-text-muted)] [max-width:320px]">
                Try adjusting your search criteria or filter tags.
              </p>
            </div>
          ) : (
            <div className="ms-contacts-grid [display:grid] [grid-template-columns:repeat(auto-fill,_minmax(200px,_1fr))] [gap:16px] [height:100%] [padding:10px] [border:1px_solid_var(--ms-border)] [background:#1a291e] [border-radius:15px]">
              {filteredContacts.map((c: Contact) => (
                <div
                  className="ms-contact-card [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [padding:20px] [display:flex] [flex-direction:column] [align-items:center] [text-align:center] [transition:border-color_0.18s_ease,_box-shadow_0.18s_ease] [&:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.3)] [&:hover]:[box-shadow:var(--ms-shadow-sm)]"
                  key={c.id}
                >
                  <div className="ms-contact-card__avatar-area [position:relative] [margin-bottom:12px]">
                    <span
                      className="ms-avatar ms-avatar--lg [width:40px] [height:40px] [border-radius:50%] [color:#ffffff] [font-size:0.82rem] [font-weight:700] [display:grid] [place-items:center] [width:58px] [height:58px] [font-size:1.15rem]"
                      style={{ background: c.color }}
                    >
                      {c.initials}
                    </span>
                    <span
                      className={`ms-presence ms-presence--lg ${c.online ? "is-online" : "is-offline"} [.ms-avatar-wrap_>_&]:[position:absolute] [.ms-avatar-wrap_>_&]:[right:0] [.ms-avatar-wrap_>_&]:[bottom:0] [.ms-avatar-wrap_>_&]:[width:10px] [.ms-avatar-wrap_>_&]:[height:10px] [.ms-avatar-wrap_>_&]:[border-radius:50%] [.ms-avatar-wrap_>_&]:[border:2px_solid_var(--ms-surface)] [&.is-online]:[background:var(--ms-emerald)] [&.is-offline]:[background:var(--ms-text-subtle)] [position:absolute] [bottom:0] [right:0] [width:12px] [height:12px] [border-radius:50%] [border:2px_solid_var(--ms-surface)] [width:14px] [height:14px]`}
                      title={c.online ? "Active Now" : "Offline"}
                    />
                  </div>

                  <div className="ms-contact-card__info">
                    <h3 className="ms-contact-card__name [margin:0] [font-size:1rem] [font-weight:700] [color:var(--ms-text-main)]">
                      {c.name}
                    </h3>
                    <span className="ms-contact-card__role [font-size:0.8rem] [color:var(--ms-primary-text)] [font-weight:600] [margin-top:2px]">
                      {c.role}
                    </span>
                    <span className="ms-contact-card__time [display:block] [margin-top:5px] [color:var(--ms-text-muted)] [font-size:0.73rem] [font-variant-numeric:tabular-nums]">
                      {now.toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: c.timeZone,
                      })}{" "}
                      local time
                    </span>
                  </div>

                  <div className="ms-contact-card__actions [display:flex] [gap:8px] [margin-top:14px] [width:100%]">
                    <button
                      type="button"
                      className="ms-btn ms-btn--primary ms-btn--xs [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-primary)] [color:#ffffff] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [height:28px] [padding:0_10px]"
                      title={`Start video call with ${c.name}`}
                      onClick={() => onCall(`direct-${c.id}`)}
                    >
                      <Icon name="video" size={14} />
                      <span>Call</span>
                    </button>
                    <button
                      type="button"
                      className="ms-btn ms-btn--ghost ms-btn--xs [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:transparent] [color:var(--ms-primary-text)] [border-color:transparent] [&:hover:not(:disabled)]:[background:var(--ms-primary-soft)] [height:28px] [padding:0_10px]"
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
