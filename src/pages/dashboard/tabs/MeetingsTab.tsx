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
    <div className="mt [width:100%] [height:100%] [display:grid] [grid-template-columns:minmax(340px,_0.78fr)_minmax(0,_1.22fr)] [font-family:var(--ms-font)] [font-size:0.9rem] [color:var(--ms-text-main)] max-[860px]:[height:auto] max-[860px]:[min-height:calc(100vh_-_226px)] max-[860px]:[grid-template-columns:minmax(0,_0.9fr)_minmax(0,_1.1fr)] max-[680px]:[min-height:0] max-[680px]:[grid-template-columns:1fr] max-[1120px]:[grid-template-columns:minmax(300px,_0.9fr)_minmax(0,_1.1fr)]">
      <section className="mt__left [display:flex] [flex-direction:column] [gap:0] [padding:32px_clamp(20px,_2.5vw,_36px)] [border-right:1px_solid_var(--ms-border)] [background:transparent] [overflow-y:auto] max-[680px]:[padding:24px_20px] max-[680px]:[border-right:0] max-[680px]:[border-bottom:1px_solid_var(--ms-border)]" aria-label="Start or join a meeting">
        <div className="mt-auth [--accent:var(--ms-primary)] [--accent-soft:rgba(var(--ms-primary-rgb),_0.22)] [--surface:var(--ms-surface)] [--text:var(--ms-text-main)] [--muted:var(--ms-text-muted)] [--sd:rgba(29,_55,_45,_0.1)] [--sl:rgba(255,_255,_255,_0.9)] [--raised:10px_10px_24px_var(--sd),_-10px_-10px_24px_var(--sl)] [--raised-sm:5px_5px_12px_var(--sd),_-5px_-5px_12px_var(--sl)] [--inset:inset_3px_3px_8px_var(--sd),_inset_-5px_-5px_10px_var(--sl)] [width:100%] [height:100%] [max-width:380px] [margin:0_auto] [padding:36px_30px_30px] [display:flex] [flex-direction:column] [background:transparent] [border:1px_solid_rgba(32,_54,_48,_0.6)] [border-radius:20px] [color:var(--text)] [font-family:var(--ms-font,_'Aptos',_'Segoe_UI',_system-ui,_sans-serif)] [transition:background_0.3s_ease,_color_0.3s_ease] [&_*]:[box-sizing:border-box] [&_*::before]:[box-sizing:border-box] [&_*::after]:[box-sizing:border-box] [&_button]:[font-family:inherit] [&_button]:[cursor:pointer] [&_:focus-visible]:[outline:2px_solid_var(--accent)] [&_:focus-visible]:[outline-offset:3px] [html[data-appearance='dark']_&]:[--accent:var(--ms-primary)] [html[data-appearance='dark']_&]:[--accent-soft:rgba(var(--ms-primary-rgb),_0.4)] [html[data-appearance='dark']_&]:[--surface:var(--ms-surface)] [html[data-appearance='dark']_&]:[--text:var(--ms-text-main)] [html[data-appearance='dark']_&]:[--muted:var(--ms-text-muted)] [html[data-appearance='dark']_&]:[--sd:rgba(0,_0,_0,_0.55)] [html[data-appearance='dark']_&]:[--sl:rgba(255,_255,_255,_0.03)] [&_.badge_span]:[display:grid] [&_.badge_span]:[place-items:center] [&_.badge_span]:[width:66px] [&_.badge_span]:[height:66px] [&_.badge_span]:[border-radius:50%] [&_.badge_span]:[background:var(--surface)] [&_.badge_span]:[color:var(--accent)] [&_.badge_span]:[box-shadow:var(--raised-sm)] [&_.input_input]:[width:100%] [&_.input_input]:[height:54px] [&_.input_input]:[padding:18px_46px_0_16px] [&_.input_input]:[border:0] [&_.input_input]:[border-radius:14px] [&_.input_input]:[background:transparent] [&_.input_input]:[box-shadow:var(--inset)] [&_.input_input]:[color:var(--text)] [&_.input_input]:[font:inherit] [&_.input_input]:[font-size:0.86rem] [&_.input_input]:[outline:none] [&_.input_input]:[transition:box-shadow_0.2s_ease] [&_.input_input:focus]:[box-shadow:var(--inset),_0_0_0_2px_var(--accent-soft)] [&_.input_label]:[position:absolute] [&_.input_label]:[left:16px] [&_.input_label]:[top:50%] [&_.input_label]:[transform:translateY(-50%)] [&_.input_label]:[font-size:0.82rem] [&_.input_label]:[color:var(--muted)] [&_.input_label]:[pointer-events:none] [&_.input_label]:[transition:top_0.18s_ease,_font-size_0.18s_ease,_color_0.18s_ease,_transform_0.18s_ease] [&_.input_input:focus_+_label]:[top:11px] [&_.input_input:focus_+_label]:[transform:none] [&_.input_input:focus_+_label]:[font-size:0.62rem] [&_.input_input:focus_+_label]:[font-weight:500] [&_.input_input:focus_+_label]:[color:var(--accent)] [&_.input_input:not(:placeholder-shown)_+_label]:[top:11px] [&_.input_input:not(:placeholder-shown)_+_label]:[transform:none] [&_.input_input:not(:placeholder-shown)_+_label]:[font-size:0.62rem] [&_.input_input:not(:placeholder-shown)_+_label]:[font-weight:500] [&_.input_input:not(:placeholder-shown)_+_label]:[color:var(--accent)] max-[680px]:[max-width:100%] max-[680px]:[padding:28px_22px_22px] motion-reduce:[&_*]:[transition:none!important] motion-reduce:[&_*]:[animation:none!important] motion-reduce:[&_*::before]:[transition:none!important] motion-reduce:[&_*::before]:[animation:none!important] motion-reduce:[&_*::after]:[transition:none!important] motion-reduce:[&_*::after]:[animation:none!important]">
          <div className="badge [.mt-auth_&]:[display:grid] [.mt-auth_&]:[place-items:center] [.mt-auth_&]:[width:88px] [.mt-auth_&]:[height:88px] [.mt-auth_&]:[padding:8px] [.mt-auth_&]:[margin:0_auto_18px] [.mt-auth_&]:[border-radius:50%] [.mt-auth_&]:[border:1px_solid_var(--accent-soft)] [.mt-auth_&]:[flex-shrink:0]" aria-hidden="true">
            <span>
              <Icon name={roomMode === "create" ? "video" : "link"} size={30} />
            </span>
          </div>

          <h2 className="mt-auth__title [margin:0] [text-align:center] [font-size:1.65rem] [font-weight:600] [letter-spacing:-0.01em]">
            {roomMode === "create" ? "Start a meeting" : "Join a room"}
          </h2>
          <p className="mt-auth__sub [margin:6px_0_22px] [text-align:center] [font-size:0.8rem] [line-height:1.5] [color:var(--muted)]">
            {roomMode === "create"
              ? "Open a room now and invite your team."
              : "Enter a meeting ID or paste an invite link."}
          </p>

          <div className="mt-auth__tabs [display:grid] [grid-template-columns:1fr_1fr] [gap:0] [padding:4px] [margin-bottom:22px] [border-radius:12px] [background:transparent] [box-shadow:var(--inset)]" role="tablist" aria-label="Room mode">
            <button
              type="button"
              role="tab"
              aria-selected={roomMode === "create"}
              className={`mt-auth__tab${roomMode === "create" ? " is-active" : ""} [height:38px] [border:0] [border-radius:9px] [background:transparent] [color:var(--muted)] [font-size:0.86rem] [font-weight:600] [transition:color_0.15s_ease,_box-shadow_0.15s_ease,_background_0.15s_ease] [&:hover]:[color:var(--text)] [&.is-active]:[background:var(--surface)] [&.is-active]:[color:var(--accent)] [&.is-active]:[box-shadow:var(--raised-sm)] [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]`}
              onClick={() => setRoomMode("create")}
            >
              Start
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roomMode === "join"}
              className={`mt-auth__tab${roomMode === "join" ? " is-active" : ""} [height:38px] [border:0] [border-radius:9px] [background:transparent] [color:var(--muted)] [font-size:0.86rem] [font-weight:600] [transition:color_0.15s_ease,_box-shadow_0.15s_ease,_background_0.15s_ease] [&:hover]:[color:var(--text)] [&.is-active]:[background:var(--surface)] [&.is-active]:[color:var(--accent)] [&.is-active]:[box-shadow:var(--raised-sm)] [.ms-segmented-control_button&]:[background:var(--ms-surface)] [.ms-segmented-control_button&]:[border-color:var(--ms-border)] [.ms-segmented-control_button&]:[color:var(--ms-text-main)] [.ms-segmented-control_button&]:[font-weight:600]`}
              onClick={() => setRoomMode("join")}
            >
              Join
            </button>
          </div>

          <form
            className="mt-auth__form [width:100%] [display:flex] [flex-direction:column] [flex:1] [min-height:0]"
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
                <div className="input [.mt-auth_&]:[position:relative] [.mt-auth_&]:[margin-bottom:16px] [.mt-auth_&::after]:[content:''] [.mt-auth_&::after]:[position:absolute] [.mt-auth_&::after]:[top:0] [.mt-auth_&::after]:[left:50%] [.mt-auth_&::after]:[width:0] [.mt-auth_&::after]:[height:3px] [.mt-auth_&::after]:[border-radius:3px] [.mt-auth_&::after]:[background:var(--accent)] [.mt-auth_&::after]:[transform:translateX(-50%)] [.mt-auth_&::after]:[transition:width_0.3s_ease] [.mt-auth_&::after]:[pointer-events:none] [.mt-auth_&:focus-within::after]:[width:30%]">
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

                <div className="mt-auth__toggles [display:grid] [grid-template-columns:1fr_1fr] [gap:10px] [margin-bottom:16px]">
                  <button
                    type="button"
                    className={`mt-auth__toggle${camEnabled ? " is-on" : " is-off"} [height:42px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [border:0] [border-radius:10px] [background:var(--surface)] [color:var(--muted)] [font-size:0.8rem] [font-weight:600] [transition:color_0.15s_ease,_box-shadow_0.15s_ease,_transform_0.15s_ease] [box-shadow:var(--raised-sm)] [&:hover]:[color:var(--text)] [&:hover]:[transform:translateY(-1px)] [&:active]:[transform:none] [&:active]:[box-shadow:var(--inset)] [&.is-on]:[color:var(--accent)] [&.is-off]:[color:var(--muted)]`}
                    onClick={() => setCamEnabled(!camEnabled)}
                    aria-pressed={camEnabled}
                  >
                    <Icon name={camEnabled ? "video" : "video-off"} size={16} />
                    <span>Camera {camEnabled ? "on" : "off"}</span>
                  </button>
                  <button
                    type="button"
                    className={`mt-auth__toggle${micEnabled ? " is-on" : " is-off"} [height:42px] [display:inline-flex] [align-items:center] [justify-content:center] [gap:7px] [border:0] [border-radius:10px] [background:var(--surface)] [color:var(--muted)] [font-size:0.8rem] [font-weight:600] [transition:color_0.15s_ease,_box-shadow_0.15s_ease,_transform_0.15s_ease] [box-shadow:var(--raised-sm)] [&:hover]:[color:var(--text)] [&:hover]:[transform:translateY(-1px)] [&:active]:[transform:none] [&:active]:[box-shadow:var(--inset)] [&.is-on]:[color:var(--accent)] [&.is-off]:[color:var(--muted)]`}
                    onClick={() => setMicEnabled(!micEnabled)}
                    aria-pressed={micEnabled}
                  >
                    <Icon name={micEnabled ? "mic" : "mic-off"} size={16} />
                    <span>Mic {micEnabled ? "on" : "muted"}</span>
                  </button>
                </div>

                <button type="submit" className="mt-auth__cta [width:100%] [height:52px] [margin-top:auto] [display:inline-flex] [align-items:center] [justify-content:center] [gap:9px] [border:0] [border-radius:10px] [background:color-mix(in_srgb,_var(--accent)_40%,_black)] [color:#ffffff] [font-size:0.92rem] [font-weight:600] [transition:transform_0.15s_ease,_box-shadow_0.15s_ease,_background_0.15s_ease] [box-shadow:var(--raised-sm)] [&:hover:not(:disabled)]:[transform:translateY(-1px)] [&:hover:not(:disabled)]:[background:color-mix(in_srgb,_var(--accent)_20%,_black)] [&:active:not(:disabled)]:[transform:none] [&:active:not(:disabled)]:[box-shadow:var(--inset)] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:disabled]:[box-shadow:var(--inset)] [&:disabled]:[background:var(--surface)] [&:disabled]:[color:var(--muted)]">
                  <Icon name="video" size={18} />
                  Start meeting now
                </button>
              </>
            ) : (
              <>
                <div className="input [.mt-auth_&]:[position:relative] [.mt-auth_&]:[margin-bottom:16px] [.mt-auth_&::after]:[content:''] [.mt-auth_&::after]:[position:absolute] [.mt-auth_&::after]:[top:0] [.mt-auth_&::after]:[left:50%] [.mt-auth_&::after]:[width:0] [.mt-auth_&::after]:[height:3px] [.mt-auth_&::after]:[border-radius:3px] [.mt-auth_&::after]:[background:var(--accent)] [.mt-auth_&::after]:[transform:translateX(-50%)] [.mt-auth_&::after]:[transition:width_0.3s_ease] [.mt-auth_&::after]:[pointer-events:none] [.mt-auth_&:focus-within::after]:[width:30%]">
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
                  className="mt-auth__cta [width:100%] [height:52px] [margin-top:auto] [display:inline-flex] [align-items:center] [justify-content:center] [gap:9px] [border:0] [border-radius:10px] [background:color-mix(in_srgb,_var(--accent)_40%,_black)] [color:#ffffff] [font-size:0.92rem] [font-weight:600] [transition:transform_0.15s_ease,_box-shadow_0.15s_ease,_background_0.15s_ease] [box-shadow:var(--raised-sm)] [&:hover:not(:disabled)]:[transform:translateY(-1px)] [&:hover:not(:disabled)]:[background:color-mix(in_srgb,_var(--accent)_20%,_black)] [&:active:not(:disabled)]:[transform:none] [&:active:not(:disabled)]:[box-shadow:var(--inset)] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:disabled]:[box-shadow:var(--inset)] [&:disabled]:[background:var(--surface)] [&:disabled]:[color:var(--muted)]"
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

      <section className="mt__right [display:flex] [flex-direction:column] [padding:36px_clamp(20px,_3vw,_44px)] [overflow:hidden] max-[680px]:[min-height:300px] max-[680px]:[padding:24px_20px] [min-width:0]" aria-label="Recently joined meetings">
        <div className="mt__right-head [display:flex] [align-items:flex-start] [gap:12px] [margin-bottom:20px] [justify-content:space-between] max-[680px]:[flex-wrap:wrap]">
          <div>
            <h2 className="mt__section-title [margin:0] [font-size:0.9rem] [font-weight:700] [color:var(--ms-text-main)] [letter-spacing:-0.025em] [.mt__right-head_&]:[margin:0]">Recently joined</h2>
            <p className="mt__recent-subtitle [margin:5px_0_0] [color:var(--ms-text-muted)] [font-size:0.84rem] [line-height:1.55]">Pick up where you left off.</p>
          </div>
          <span className="mt__right-count [font-size:0.8rem] [color:var(--ms-text-muted)] [font-variant-numeric:tabular-nums]">
            {recentCalls.length} meeting{recentCalls.length === 1 ? "" : "s"}
          </span>
        </div>

        {recentCalls.length > 0 ? (
          <div className="mt__recent-list [flex:1] [min-height:0] [display:flex] [padding:10px_10px] [flex-direction:column] [gap:12px] [overflow-y:auto] [scrollbar-width:thin] [scrollbar-color:var(--ms-border-strong)_transparent]">
            {recentCalls.map((call) => (
              <article className="mt__recent-item [display:flex] [align-items:center] [gap:14px] [padding:16px] [background:var(--ms-surface)] [border:1.5px_solid_var(--ms-border-strong)] [border-radius:var(--ms-radius-lg)] [border-color:var(--ms-border)] [transition:border-color_0.16s_ease,_background-color_0.16s_ease] [&:hover]:[border-color:rgba(var(--ms-primary-rgb),_0.35)] [&:hover]:[background:var(--ms-surface-alt)]" key={call.id}>
                <span className="mt__recent-icon [width:40px] [height:40px] [flex:none] [display:grid] [place-items:center] [border-radius:10px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)]">
                  <Icon name="clock" size={18} />
                </span>
                <div className="mt__recent-info [flex:1] [min-width:0] [display:flex] [flex-direction:column] [gap:4px] [color:var(--ms-text-muted)] [font-size:0.78rem] [&_span]:[line-height:1.4] [&_strong]:[overflow:hidden] [&_strong]:[color:var(--ms-text-main)] [&_strong]:[font-size:0.9rem] [&_strong]:[text-overflow:ellipsis] [&_strong]:[white-space:nowrap] [&_small]:[overflow:hidden] [&_small]:[text-overflow:ellipsis] [&_small]:[white-space:nowrap] [&_span]:[font-variant-numeric:tabular-nums] [&_small]:[font-variant-numeric:tabular-nums]">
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
                  className="ms-btn ms-btn--secondary ms-btn--sm [.ms-contact-card__actions_&]:[flex:1] [display:inline-flex] [align-items:center] [justify-content:center] [gap:8px] [height:36px] [padding:0_16px] [border-radius:var(--ms-radius-sm)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:600] [cursor:pointer] [border:1px_solid_transparent] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [white-space:nowrap] [color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:disabled]:[opacity:0.55] [&:disabled]:[cursor:not-allowed] [&:active:not(:disabled)]:[transform:translateY(1px)] [background:var(--ms-surface)] [border-color:var(--ms-border-strong)] [&:hover:not(:disabled)]:[background:var(--ms-surface-hover)] [height:32px] [padding:0_12px] [gap:6px]"
                  onClick={() => onOpenRoom(call.roomId)}
                >
                  Rejoin
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt__empty [padding-top:8px] [display:flex] [flex-direction:column] [gap:6px]">
            <p className="mt__empty-title [margin:0] [font-weight:700] [font-size:1rem]">No recent meetings yet</p>
            <p className="mt__empty-desc [margin:0] [color:var(--ms-text-muted)] [max-width:36ch] [line-height:1.5]">
              Meetings you join will appear here so you can quickly rejoin.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
