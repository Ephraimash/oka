import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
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
      className={`relative z-20 flex h-[58px] shrink-0 items-center justify-between border-b border-white/10 bg-[var(--bg-panel)] py-0 pr-0 pl-[18px] text-[var(--text-main)] backdrop-blur-[14px] [-webkit-app-region:drag] ${isMac ? "pl-[88px]" : "max-[560px]:pl-[10px] max-[560px]:[&_.header-breadcrumb]:hidden max-[560px]:[&_.status-text]:hidden"}`}
      data-tauri-drag-region
      onDoubleClick={handleTitlebarDoubleClick}
      aria-label="Application toolbar"
    >
      <div
        className="flex min-w-0 items-center gap-[10px] text-sm text-[var(--text-muted)] max-[760px]:gap-[7px]"
        data-tauri-drag-region
      >
        <span
          className="flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-[var(--text-main)] pointer-events-none max-[560px]:hidden"
          data-tauri-drag-region
        >
          <span data-tauri-drag-region>Oka</span>
          <span className="text-[var(--text-muted)]" data-tauri-drag-region>
            /
          </span>
          <span data-tauri-drag-region>Live call</span>
        </span>
        <span
          className={`h-2 w-2 shrink-0 rounded-full transition-[background-color,box-shadow] duration-200 ${connectionState === "connected" ? "bg-[#75c69a] shadow-[0_0_8px_rgba(117,198,154,0.55)]" : connectionState === "disconnected" ? "bg-[#d87770] shadow-[0_0_8px_rgba(216,119,112,0.45)]" : "bg-[#d9ad64] shadow-[0_0_8px_rgba(217,173,100,0.45)]"}`}
          data-tauri-drag-region
        />
        <span className="status-text max-[560px]:hidden" data-tauri-drag-region>
          {statusText}
        </span>

        {roomId && (
          <span
            className="inline-flex min-w-0 max-w-[190px] items-center gap-2 overflow-hidden whitespace-nowrap rounded-md border border-white/10 bg-white/[0.08] px-[10px] py-[3px] text-xs text-[var(--text-main)] max-[760px]:max-w-[130px] max-[760px]:px-[7px] max-[760px]:text-[11px]"
            data-tauri-drag-region
          >
            Room:{" "}
            <strong className="min-w-0 overflow-hidden text-ellipsis text-[var(--accent-color)]">
              {roomId.length > 10 ? `${roomId.slice(0, 9)}…` : roomId}
            </strong>
          </span>
        )}
      </div>
      <div className="flex h-full shrink-0 items-center gap-2 text-sm text-[var(--text-muted)]">
        <div
          className="flex items-center gap-[7px] whitespace-nowrap text-xs text-[var(--text-main)] pointer-events-none"
          aria-label={`Live call, ${callDuration}`}
          data-tauri-drag-region
        >
          <span
            className={`h-[7px] w-[7px] rounded-full transition-[background-color,box-shadow] duration-200 ${connectionState === "connected" ? "bg-[#75c69a] shadow-[0_0_8px_rgba(117,198,154,0.55)]" : connectionState === "disconnected" ? "bg-[#d87770] shadow-[0_0_8px_rgba(216,119,112,0.45)]" : "bg-[#d9ad64] shadow-[0_0_8px_rgba(217,173,100,0.45)]"}`}
            data-tauri-drag-region
          />
          <span className="max-[760px]:hidden" data-tauri-drag-region>
            {callType}
          </span>
          <span
            className="tabular-nums text-[var(--text-muted)]"
            data-tauri-drag-region
          >
            {callDuration}
          </span>
        </div>
        {onToggleMute && (
          <button
            type="button"
            className={`relative grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-white/10 bg-white/[0.06] text-[var(--text-muted)] [-webkit-app-region:no-drag] hover:bg-white/[0.12] hover:text-[var(--text-main)] ${isMuted ? "border-red-500/30 bg-red-500/15 text-red-300" : ""}`}
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
            title={isMuted ? "Unmute microphone" : "Mute microphone"}
          >
            <Icon name={isMuted ? "mic-off" : "mic"} size={16} />
          </button>
        )}
        <button
          type="button"
          className="relative grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-white/10 bg-white/[0.06] text-[var(--text-muted)] [-webkit-app-region:no-drag] hover:bg-white/[0.12] hover:text-[var(--text-main)]"
          aria-label="Notifications"
          title="Notifications"
        >
          <Icon name="bell" size={17} />
          <span className="absolute right-[7px] top-[6px] h-[7px] w-[7px] rounded-full border border-[#141414] bg-red-500" />
        </button>
        <div
          className="relative mx-1 grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-[var(--accent-color)] text-[10px] font-bold text-white"
          aria-label="Alex Johnson, online"
          data-tauri-drag-region
        >
          <span data-tauri-drag-region>AJ</span>
          <i
            className="absolute -right-px bottom-0 h-[9px] w-[9px] rounded-full border-2 border-[#141414] bg-[var(--accent-color)]"
            title="Online"
            data-tauri-drag-region
          />
        </div>
        <WindowControls />
      </div>
    </header>
  );
}
