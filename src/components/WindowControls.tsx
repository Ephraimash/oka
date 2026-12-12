import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";

const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

export default function WindowControls() {
  const [isMaximized, setIsMaximized] = useState(false);
  const tauriAvailable = isTauri();

  useEffect(() => {
    if (!tauriAvailable) return;
    const appWindow = getCurrentWindow();
    let unlisten: (() => void) | undefined;
    let disposed = false;

    appWindow
      .isMaximized()
      .then((max) => {
        if (!disposed) setIsMaximized(max);
      })
      .catch(() => {});

    appWindow
      .onResized(() => {
        appWindow
          .isMaximized()
          .then((max) => {
            if (!disposed) setIsMaximized(max);
          })
          .catch(() => {});
      })
      .then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      })
      .catch(() => {});

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [tauriAvailable]);

  const runWindowAction = (actionName: string, action: () => Promise<void>) => {
    if (!tauriAvailable) return;
    void action().catch((error: unknown) => {
      console.error(`Could not ${actionName} the window:`, error);
    });
  };

  const appWindow = tauriAvailable ? getCurrentWindow() : null;

  return (
    <div
      className={`group relative z-20 flex shrink-0 self-stretch [-webkit-app-region:no-drag] ${
        isMac ? "absolute left-3 top-0 h-full items-center gap-2" : ""
      }`}
      aria-label="Window controls"
    >
      <button
        type="button"
        className={`grid h-full w-9 place-items-center border-0 bg-transparent p-0 opacity-80 transition-[background-color,opacity] duration-100 hover:bg-[var(--ms-surface-hover)] hover:opacity-100 active:bg-[var(--ms-surface-alt)] active:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--ms-primary)] focus-visible:outline-offset-[-2px] ${isMac ? "h-3 w-3 rounded-full border border-black/10 bg-[#ff5f57] text-[#54120f] opacity-100 hover:bg-[#ff5f57] focus-visible:outline-offset-[3px] [&_svg]:h-[7px] [&_svg]:w-[7px] [&_svg]:opacity-0 group-hover:[&_svg]:opacity-100 focus-visible:[&_svg]:opacity-100" : "rounded-none text-[var(--ms-text-main)]"}`}
        aria-label="Minimize window"
        title="Minimize"
        onClick={() => {
          if (appWindow)
            runWindowAction("minimize", () => appWindow.minimize());
        }}
      >
        <svg
          className="h-[11px] w-[11px] fill-none stroke-current stroke-[1.2] pointer-events-none"
          viewBox="0 0 12 12"
          aria-hidden="true"
        >
          <path d="M2 6h8" />
        </svg>
      </button>
      <button
        type="button"
        className={`grid h-full w-9 place-items-center border-0 bg-transparent p-0 opacity-80 transition-[background-color,opacity] duration-100 hover:bg-[var(--ms-surface-hover)] hover:opacity-100 active:bg-[var(--ms-surface-alt)] active:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--ms-primary)] focus-visible:outline-offset-[-2px] ${isMac ? "h-3 w-3 rounded-full border border-black/10 bg-[#febc2e] text-[#5b3b00] opacity-100 hover:bg-[#febc2e] focus-visible:outline-offset-[3px] [&_svg]:h-[7px] [&_svg]:w-[7px] [&_svg]:opacity-0 focus-visible:[&_svg]:opacity-100" : "rounded-none text-[var(--ms-text-main)]"}`}
        aria-label={isMaximized ? "Restore window" : "Maximize window"}
        title={isMaximized ? "Restore" : "Maximize"}
        onClick={() => {
          if (appWindow) {
            runWindowAction("toggle maximize", () =>
              appWindow.toggleMaximize().then(() => {
                appWindow
                  .isMaximized()
                  .then(setIsMaximized)
                  .catch(() => {});
              }),
            );
          }
        }}
      >
        {isMaximized ? (
          <svg
            className="h-[11px] w-[11px] fill-none stroke-current stroke-[1.2] pointer-events-none"
            viewBox="0 0 12 12"
            aria-hidden="true"
          >
            <rect x="3.5" y="1.5" width="7" height="7" rx="0.5" />
            <path d="M1.5 3.5v6.5a0.5 0.5 0 0 0 0.5 0.5h6.5" />
          </svg>
        ) : (
          <svg
            className="h-[11px] w-[11px] fill-none stroke-current stroke-[1.2] pointer-events-none"
            viewBox="0 0 12 12"
            aria-hidden="true"
          >
            <rect x="2.5" y="2.5" width="7" height="7" rx="0.5" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className={`ms-window-control--close grid h-full w-9 place-items-center border-0 bg-transparent p-0 opacity-80 transition-[background-color,opacity] duration-100 hover:bg-[#c42b1c] hover:text-white hover:opacity-100 active:bg-[#b22a1d] active:text-white focus-visible:outline-2 focus-visible:outline-[var(--ms-primary)] focus-visible:outline-offset-[-2px] ${isMac ? "h-3 w-3 rounded-full border border-black/10 bg-[#28c840] text-[#064b16] opacity-100 hover:bg-[#ff5f57] focus-visible:outline-offset-[3px] [&_svg]:h-[7px] [&_svg]:w-[7px] [&_svg]:opacity-0 focus-visible:[&_svg]:opacity-100" : "rounded-none text-[var(--ms-text-main)]"} [.p2p_.head_&:hover]:[background:#e81123] [.p2p_.head_&:hover]:[color:#ffffff]`}
        aria-label="Close window"
        title="Close"
        onClick={() => {
          localStorage.setItem("oka-active-nav", "home");
          setTimeout(() => {
            if (appWindow) runWindowAction("close", () => appWindow.close());
          }, 500);
        }}
      >
        <svg
          className="h-[11px] w-[11px] fill-none stroke-current stroke-[1.2] pointer-events-none"
          viewBox="0 0 12 12"
          aria-hidden="true"
        >
          <path d="m3 3 6 6m0-6L3 9" />
        </svg>
      </button>
    </div>
  );
}
