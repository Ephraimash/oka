import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "../pages/styles/WindowControls.css";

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
      className={`ms-window-controls${isMac ? " is-mac" : ""}`}
      aria-label="Window controls"
    >
      <button
        type="button"
        className="ms-window-control"
        aria-label="Minimize window"
        title="Minimize"
        onClick={() => {
          if (appWindow)
            runWindowAction("minimize", () => appWindow.minimize());
        }}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 6h8" />
        </svg>
      </button>
      <button
        type="button"
        className="ms-window-control"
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
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <rect x="3.5" y="1.5" width="7" height="7" rx="0.5" />
            <path d="M1.5 3.5v6.5a0.5 0.5 0 0 0 0.5 0.5h6.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <rect x="2.5" y="2.5" width="7" height="7" rx="0.5" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className="ms-window-control ms-window-control--close"
        aria-label="Close window"
        title="Close"
        onClick={() => {
          localStorage.setItem("oka-active-nav", "home");
          setTimeout(() => {
            if (appWindow) runWindowAction("close", () => appWindow.close());
          }, 500);
        }}
      >
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="m3 3 6 6m0-6L3 9" />
        </svg>
      </button>
    </div>
  );
}
