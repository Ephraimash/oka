import { useState, useRef } from "react";
import { Icon } from "../../../components/svgIcons";
import { extractRoomId } from "../../../types/homePage.utils";
import type { RecentCall, RoomMode } from "../../../types/homePage.types";

interface MeetingsTabProps {
  recentCalls: RecentCall[];
  onOpenRoom: (
    roomId: string,
    cameraOn?: boolean,
    microphoneOn?: boolean,
    title?: string,
  ) => void;
  initialRoomMode: RoomMode;
}

function getMeetingPreference(key: "cameraOn" | "microphoneOn") {
  try {
    const preferences = JSON.parse(
      localStorage.getItem("oka-preferences") ?? "{}",
    );
    return typeof preferences[key] === "boolean" ? preferences[key] : true;
  } catch (error) {
    console.error("Could not read meeting preferences:", error);
    return true;
  }
}

export default function MeetingsTab({
  recentCalls,
  onOpenRoom,
  initialRoomMode,
}: MeetingsTabProps) {
  const [roomMode, setRoomMode] = useState<RoomMode>(initialRoomMode);
  const [roomCode, setRoomCode] = useState("");
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [camEnabled, setCamEnabled] = useState(() =>
    getMeetingPreference("cameraOn"),
  );
  const [micEnabled, setMicEnabled] = useState(() =>
    getMeetingPreference("microphoneOn"),
  );

  // Optional: only if you truly need the DOM node elsewhere (tests, analytics)
  const titleInputRef = useRef<HTMLInputElement>(null);

  const handleCreateRoom = () => {
    const trimmedTitle = newRoomTitle.trim();

    // Fall back to the current time when no title was provided
    const title =
      trimmedTitle ||
      new Date().toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });

    try {
      localStorage.setItem("meetingName", title);
    } catch (error) {
      console.error("Could not persist meeting name:", error);
    }

    const roomId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "fallback-" +
          Date.now().toString(36) +
          "-" +
          Math.random().toString(36).slice(2);

    onOpenRoom("oka-" + roomId, camEnabled, micEnabled, title);
  };

  return (
    <div className="mt">
      <section className="mt__left" aria-label="Start or join a meeting">
        <div className="mt-auth">
          <div className="badge" aria-hidden="true">
            <span>
              <Icon name={roomMode === "create" ? "video" : "link"} size={30} />
            </span>
          </div>

          <h2 className="mt-auth__title">
            {roomMode === "create" ? "Start a meeting" : "Join a room"}
          </h2>
          <p className="mt-auth__sub">
            {roomMode === "create"
              ? "Open a room now and invite your team."
              : "Enter a meeting ID or paste an invite link."}
          </p>

          <div className="mt-auth__tabs" role="tablist" aria-label="Room mode">
            <button
              type="button"
              role="tab"
              aria-selected={roomMode === "create"}
              className={`mt-auth__tab${roomMode === "create" ? " is-active" : ""}`}
              onClick={() => setRoomMode("create")}
            >
              Start
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roomMode === "join"}
              className={`mt-auth__tab${roomMode === "join" ? " is-active" : ""}`}
              onClick={() => setRoomMode("join")}
            >
              Join
            </button>
          </div>

          <form
            className="mt-auth__form"
            onSubmit={(event) => {
              event.preventDefault();
              if (roomMode === "create") {
                handleCreateRoom();
              } else {
                const id = extractRoomId(roomCode);
                if (id) onOpenRoom(id);
              }
            }}
          >
            {roomMode === "create" ? (
              <>
                <div className="input">
                  <input
                    ref={titleInputRef}
                    id="meeting-title"
                    type="text"
                    placeholder=" "
                    value={newRoomTitle}
                    onChange={(event) => setNewRoomTitle(event.target.value)}
                    autoComplete="off"
                  />
                  <label htmlFor="meeting-title">
                    Meeting title (optional)
                  </label>
                </div>

                <div className="mt-auth__toggles">
                  <button
                    type="button"
                    className={`mt-auth__toggle${camEnabled ? " is-on" : " is-off"}`}
                    onClick={() => setCamEnabled(!camEnabled)}
                    aria-pressed={camEnabled}
                  >
                    <Icon name={camEnabled ? "video" : "video-off"} size={16} />
                    <span>Camera {camEnabled ? "on" : "off"}</span>
                  </button>
                  <button
                    type="button"
                    className={`mt-auth__toggle${micEnabled ? " is-on" : " is-off"}`}
                    onClick={() => setMicEnabled(!micEnabled)}
                    aria-pressed={micEnabled}
                  >
                    <Icon name={micEnabled ? "mic" : "mic-off"} size={16} />
                    <span>Mic {micEnabled ? "on" : "muted"}</span>
                  </button>
                </div>

                <button type="submit" className="mt-auth__cta">
                  <Icon name="video" size={18} />
                  Start meeting now
                </button>
              </>
            ) : (
              <>
                <div className="input">
                  <input
                    id="room-code"
                    type="text"
                    placeholder=" "
                    value={roomCode}
                    onChange={(event) => setRoomCode(event.target.value)}
                    autoComplete="off"
                  />
                  <label htmlFor="room-code">Meeting ID or link</label>
                </div>

                <button
                  type="submit"
                  className="mt-auth__cta"
                  disabled={!extractRoomId(roomCode)}
                >
                  <Icon name="arrow-right" size={18} />
                  Join session
                </button>
              </>
            )}
          </form>
        </div>
      </section>

      <section className="mt__right" aria-label="Recently joined meetings">
        <div className="mt__right-head">
          <div>
            <h2 className="mt__section-title">Recently joined</h2>
            <p className="mt__recent-subtitle">Pick up where you left off.</p>
          </div>
          <span className="mt__right-count">
            {recentCalls.length} meeting{recentCalls.length === 1 ? "" : "s"}
          </span>
        </div>

        {recentCalls.length > 0 ? (
          <div className="mt__recent-list">
            {recentCalls.map((call) => (
              <article className="mt__recent-item" key={call.id}>
                <span className="mt__recent-icon">
                  <Icon name="clock" size={18} />
                </span>
                <div className="mt__recent-info">
                  <strong>{call.title}</strong>
                  <span>
                    {new Date(call.startedAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                    {" · "}
                    {call.duration}
                  </span>
                  <small>{call.attendees}</small>
                </div>
                <button
                  type="button"
                  className="ms-btn ms-btn--secondary ms-btn--sm"
                  onClick={() => onOpenRoom(call.roomId)}
                >
                  Rejoin
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt__empty">
            <p className="mt__empty-title">No recent meetings yet</p>
            <p className="mt__empty-desc">
              Meetings you join will appear here so you can quickly rejoin.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
