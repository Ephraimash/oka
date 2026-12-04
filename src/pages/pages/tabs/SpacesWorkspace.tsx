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
      <header className="wk__heading">
        <div>
          <span className="wk__eyebrow">OPEN DOORS</span>
          <h1>Find your room.</h1>
          <p>
            Drop in for a conversation or join your team's always-on space.
          </p>
        </div>
      </header>
      <div className="wk__space-grid">
        <article className="wk__card">
          <div className="wk__card-heading">
            <div>
              <h2>Public rooms</h2>
              <p>Open rooms anyone can join.</p>
            </div>
            <span className="wk__live">
              <i /> Live now
            </span>
          </div>
          {publicRooms.map((room) => (
            <div className="wk__room-row" key={room.id}>
              <div>
                <strong>{room.title}</strong>
                <small>{room.topic}</small>
              </div>
              <span className="wk__people">
                <Icon name="users" size={14} />
                {room.people}
              </span>
              <button
                className="ms-btn ms-btn--secondary ms-btn--sm"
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
        <article className="wk__card">
          <div className="wk__card-heading">
            <div>
              <h2>Team spaces</h2>
              <p>Persistent rooms for your close collaborators.</p>
            </div>
          </div>
          {teamRooms.map((room) => (
            <div className="wk__room-row" key={room.id}>
              <div>
                <strong>{room.title}</strong>
                <small>
                  {room.members} · {room.people} inside
                </small>
              </div>
              <button
                className={`ms-btn ms-btn--sm ${teamJoined.includes(room.id) ? "ms-btn--primary" : "ms-btn--secondary"}`}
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
      <p className="wk__sample-note">
        Example rooms and presence are shown for preview. Live room listings
        require a shared workspace service.
      </p>
      {roomJoined && (
        <p className="wk__hint" role="status">
          Opening {publicRooms.find((room) => room.id === roomJoined)?.title}…
        </p>
      )}
    </>
  );
}
