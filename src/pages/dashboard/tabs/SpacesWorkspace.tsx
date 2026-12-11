import { useEffect, useState } from "react";
import { Icon } from "../../../components/svgIcons";

const publicRooms = [
  {
    id: "design-lounge",
    title: "Design lounge",
    topic: "Share what you're working on",
    people: 4,
  },
  {
    id: "quiet-cowork",
    title: "Quiet coworking",
    topic: "A little company, focused work",
    people: 7,
  },
  {
    id: "founder-coffee",
    title: "Founder coffee",
    topic: "Ideas, questions, and good coffee",
    people: 3,
  },
];

const teamRooms = [
  {
    id: "product-studio",
    title: "Product studio",
    members: "Maya, Chris, and 2 others",
    people: 4,
  },
  {
    id: "design-crit",
    title: "Design critique",
    members: "Priya and Elena",
    people: 2,
  },
];

function readJoinedTeams() {
  try {
    const stored = localStorage.getItem("oka-joined-teams");
    const teams: unknown = stored ? JSON.parse(stored) : [];
    if (Array.isArray(teams) && teams.every((team) => typeof team === "string")) {
      return teams;
    }
    console.error("Could not read team-space preferences: stored data is invalid.");
  } catch (error) {
    console.error("Could not read team-space preferences:", error);
  }
  return [];
}

interface SpacesWorkspaceProps {
  onOpenRoom: (roomId: string) => void;
}

export default function SpacesWorkspace({
  onOpenRoom,
}: SpacesWorkspaceProps) {
  const [teamJoined, setTeamJoined] = useState<string[]>(readJoinedTeams);
  const [roomJoined, setRoomJoined] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem("oka-joined-teams", JSON.stringify(teamJoined));
    } catch (error) {
      console.error("Could not save team-space preferences:", error);
    }
  }, [teamJoined]);

  return (
    <>
      <header className="wk__heading [display:flex] [align-items:flex-end] [justify-content:space-between] [gap:24px] [margin-bottom:28px] [&_h1]:[margin:8px_0_6px] [&_h1]:[font-size:clamp(1.8rem,_3.2vw,_2.5rem)] [&_h1]:[letter-spacing:-0.04em] [&_h1]:[line-height:1.12] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] max-[680px]:[align-items:flex-start] max-[680px]:[flex-direction:column] [&_p]:[line-height:1.55] [&_h1]:[max-width:22ch] [&_h1]:[color:var(--ms-text-main)] [&_h1]:[text-wrap:balance] [flex-wrap:wrap] [&_>_div]:[min-width:0] [&_h1]:[font-family:var(--ms-font-display)] [&_h1]:[font-weight:800] [&_p]:[font-size:0.88rem] max-[680px]:[gap:16px]">
        <div>
          <span className="wk__eyebrow [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">OPEN DOORS</span>
          <h1>Find your room.</h1>
          <p>
            Drop in for a conversation or join your team's always-on space.
          </p>
        </div>
      </header>
      <div className="wk__space-grid [display:grid] [grid-template-columns:1fr_1fr] [gap:16px] max-[680px]:[grid-template-columns:1fr]">
        <article className="wk__card [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-sm)] [padding:clamp(18px,_2.2vw,_26px)]">
          <div className="wk__card-heading [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] [margin-bottom:16px] [&_h2]:[margin:0_0_4px] [&_h2]:[font-size:1rem] [&_>_span]:[color:var(--ms-text-muted)] [&_>_span]:[font-size:0.8rem] [&_h2]:[color:var(--ms-text-main)] [&_h2]:[letter-spacing:-0.025em] [&_p]:[line-height:1.55]">
            <div>
              <h2>Public rooms</h2>
              <p>Open rooms anyone can join.</p>
            </div>
            <span className="wk__live [display:inline-flex] [align-items:center] [gap:7px] [color:var(--ms-emerald)] [&_i]:[width:7px] [&_i]:[height:7px] [&_i]:[border-radius:50%] [&_i]:[background:currentColor]">
              <i /> Live now
            </span>
          </div>
          {publicRooms.map((room) => (
            <div className="wk__room-row [display:flex] [align-items:center] [gap:12px] [padding:14px_0] [border-top:1px_solid_var(--ms-border)] [&_>_div]:[flex:1] [&_>_div]:[min-width:0] [&_strong]:[display:block] [&_small]:[display:block] [&_small]:[margin-top:4px] [&_small]:[color:var(--ms-text-muted)] [&_small]:[font-size:0.77rem] max-[680px]:[flex-wrap:wrap] max-[680px]:[&_>_div]:[flex-basis:100%] [min-height:72px] [&_strong]:[color:var(--ms-text-main)]" key={room.id}>
              <div>
                <strong>{room.title}</strong>
                <small>{room.topic}</small>
              </div>
              <span className="wk__people [display:inline-flex] [align-items:center] [gap:5px] [color:var(--ms-text-muted)] [font-size:0.78rem] max-[680px]:[margin-right:auto]">
                <Icon name="users" size={14} />
                {room.people}
              </span>
              <button
                className="ms-btn ms-btn--secondary ms-btn--sm [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-surface)] [border-color:var(--ms-border-strong)] [&:hover:not(:disabled)]:[background:var(--ms-surface-hover)] [height:32px] [padding:0_12px] [gap:6px]"
                onClick={() => {
                  setRoomJoined(room.id);
                  onOpenRoom(room.id);
                }}
              >
                Drop in
              </button>
            </div>
          ))}
        </article>
        <article className="wk__card [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-lg)] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-sm)] [padding:clamp(18px,_2.2vw,_26px)]">
          <div className="wk__card-heading [display:flex] [align-items:center] [justify-content:space-between] [gap:20px] [&_p]:[margin:0] [&_p]:[color:var(--ms-text-muted)] [margin-bottom:16px] [&_h2]:[margin:0_0_4px] [&_h2]:[font-size:1rem] [&_>_span]:[color:var(--ms-text-muted)] [&_>_span]:[font-size:0.8rem] [&_h2]:[color:var(--ms-text-main)] [&_h2]:[letter-spacing:-0.025em] [&_p]:[line-height:1.55]">
            <div>
              <h2>Team spaces</h2>
              <p>Persistent rooms for your close collaborators.</p>
            </div>
          </div>
          {teamRooms.map((room) => (
            <div className="wk__room-row [display:flex] [align-items:center] [gap:12px] [padding:14px_0] [border-top:1px_solid_var(--ms-border)] [&_>_div]:[flex:1] [&_>_div]:[min-width:0] [&_strong]:[display:block] [&_small]:[display:block] [&_small]:[margin-top:4px] [&_small]:[color:var(--ms-text-muted)] [&_small]:[font-size:0.77rem] max-[680px]:[flex-wrap:wrap] max-[680px]:[&_>_div]:[flex-basis:100%] [min-height:72px] [&_strong]:[color:var(--ms-text-main)]" key={room.id}>
              <div>
                <strong>{room.title}</strong>
                <small>
                  {room.members} · {room.people} inside
                </small>
              </div>
              <button
                className={`ms-btn ms-btn--sm ${teamJoined.includes(room.id) ? "ms-btn--primary" : "ms-btn--secondary"} [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-primary)] [color:#ffffff] [&:hover:not(:disabled)]:[background:var(--ms-primary-hover)] [background:var(--ms-surface)] [border-color:var(--ms-border-strong)] [&:hover:not(:disabled)]:[background:var(--ms-surface-hover)] [height:32px] [padding:0_12px] [gap:6px]`}
                onClick={() => {
                  setTeamJoined((current) =>
                    current.includes(room.id) ? current : [...current, room.id],
                  );
                  onOpenRoom(room.id);
                }}
              >
                {teamJoined.includes(room.id) ? "Open room" : "Join space"}
              </button>
            </div>
          ))}
        </article>
      </div>
      <p className="wk__sample-note [color:var(--ms-text-subtle)] [font-size:0.76rem] [margin:14px_0_0]">
        Example rooms and presence are shown for preview. Live room listings
        require a shared workspace service.
      </p>
      {roomJoined && (
        <p className="wk__hint [color:var(--ms-text-subtle)] [font-size:0.76rem] [margin:12px_0_0]" role="status">
          Opening {publicRooms.find((room) => room.id === roomJoined)?.title}…
        </p>
      )}
    </>
  );
}
