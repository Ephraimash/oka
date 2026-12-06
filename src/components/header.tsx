import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "../pages/styles/header.css";
import { Icon } from "./svgIcons";
import WindowControls from "./WindowControls";

interface HeaderProps {
  statusText?: string;
  connectionState?: "connecting" | "connected" | "disconnected";
  roomId?: string;
  callType?: string;
  callDuration?: string;
  isMuted?: boolean;
  onToggleMute?: () => void;
}

export default function Header({
  statusText = "Connected",
  connectionState = "connected",
  roomId,
  callType = "1:1 Call",
  callDuration = "00:00",
  isMuted = false,
  onToggleMute,
}: HeaderProps) {
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  const handleTitlebarDoubleClick = (event: React.MouseEvent) => {
    if (
      (event.target as HTMLElement).closest(
        "button, input, a, select, textarea, .ms-window-controls, .header-mute-btn",
      )
    ) {
      return;
    }
    try {
      if (isTauri()) {
        getCurrentWindow().toggleMaximize();
      }
    } catch {}
  };

  return (
    <header
      className={`head${isMac ? " is-mac" : ""}`}
      data-tauri-drag-region
      onDoubleClick={handleTitlebarDoubleClick}
      aria-label="Application toolbar"
    >
      <div className="header-left" data-tauri-drag-region>
        <span className="header-breadcrumb" data-tauri-drag-region>
          <span data-tauri-drag-region>Oka</span>
          <span className="header-breadcrumb__divider" data-tauri-drag-region>
            /
          </span>
          <span data-tauri-drag-region>Live call</span>
        </span>
        <span
          className={`status-dot is-${connectionState}`}
          data-tauri-drag-region
        />
        <span className="status-text" data-tauri-drag-region>
          {statusText}
        </span>

        {roomId && (
          <span className="header-room-chip" data-tauri-drag-region>
            Room: <strong>{roomId.length > 10 ? `${roomId.slice(0, 9)}…` : roomId}</strong>
          </span>
        )}
      </div>
      <div className="header-right">
        <div
          className="header-call-status"
          aria-label={`Live call, ${callDuration}`}
          data-tauri-drag-region
        >
          <span
            className={`header-call-status__dot is-${connectionState}`}
            data-tauri-drag-region
          />
          <span data-tauri-drag-region>{callType}</span>
          <span
            className="header-call-status__timer"
            data-tauri-drag-region
          >
            {callDuration}
          </span>
        </div>
        {onToggleMute && (
          <button
            type="button"
            className={`header-mute-btn${isMuted ? " is-muted" : ""}`}
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
            title={isMuted ? "Unmute microphone" : "Mute microphone"}
          >
            <Icon name={isMuted ? "mic-off" : "mic"} size={16} />
          </button>
        )}
        <button
          type="button"
          className="header-notification-btn"
          aria-label="Notifications"
          title="Notifications"
        >
          <Icon name="bell" size={17} />
          <span />
        </button>
        <div
          className="header-avatar"
          aria-label="Alex Johnson, online"
          data-tauri-drag-region
        >
          <span data-tauri-drag-region>AJ</span>
          <i title="Online" data-tauri-drag-region />
        </div>
        <WindowControls />
      </div>
    </header>
  );
}
