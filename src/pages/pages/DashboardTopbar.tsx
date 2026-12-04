import { useEffect, useRef, useState, type RefObject } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Icon } from "../../components/svgIcons";
import WindowControls from "../../components/WindowControls";
import type { NavId } from "../../types/homePage.types";

interface DashboardTopbarProps {
  activePage: string;
  query: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  nextMeetingTitle: string;
  nextMeetingCountdown: string;
  nextMeetingLink: string | null;
  onQueryChange: (query: string) => void;
  onNavigate: (id: NavId) => void;
  onJoinMeeting: (link: string) => void;
}

const IS_MAC =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

/** Tracks whether the native window has focus so the bar can dim when inactive. */
function useWindowFocus() {
  const [focused, setFocused] = useState(true);

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    try {
      getCurrentWindow()
        .onFocusChanged(({ payload }) => setFocused(payload))
        .then((fn) => {
          if (disposed) fn();
          else unlisten = fn;
        })
        .catch(() => {});
    } catch {
      // Running in a plain browser (e.g. vite dev) – no Tauri runtime.
    }

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  return focused;
}

export default function DashboardTopbar({
  activePage,
  query,
  searchInputRef,
  nextMeetingTitle,
  nextMeetingCountdown,
  nextMeetingLink,
  onQueryChange,
  onNavigate,
  onJoinMeeting,
}: DashboardTopbarProps) {
  const focused = useWindowFocus();
  const [panel, setPanel] = useState<"notifications" | "shortcuts" | null>(
    null,
  );
  const [unreadNotifications, setUnreadNotifications] = useState(
    () => new Set(["missed-call", "recording-ready", "upcoming-meeting"]),
  );
  const popoverRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!panel) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
      if (event.key !== "Tab") return;

      const focusableElements =
        popoverRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
      if (!focusableElements?.length) return;

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      previouslyFocused?.focus();
    };
  }, [panel]);

  const markNotificationRead = (id: string) => {
    setUnreadNotifications((notifications) => {
      const updated = new Set(notifications);
      updated.delete(id);
      return updated;
    });
  };

  const className = [
    "ms-topbar",
    IS_MAC ? "is-mac" : "",
    focused ? "" : "is-inactive",
  ]
    .filter(Boolean)
    .join(" ");

  /**
   * Drag-to-move on double click — only fires when the double-click
   * lands on a drag region (not a button/input/etc.).
   */
  const handleTitlebarDoubleClick = (event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    if (
      target.closest(
        "button, input, a, select, textarea, .ms-window-controls, .ms-searchbar, .ms-popover",
      )
    ) {
      return;
    }
    try {
      if (isTauri()) getCurrentWindow().toggleMaximize();
    } catch {}
  };

  const handleTitlebarMouseDown = (event: React.MouseEvent<HTMLElement>) => {
    if (event.button !== 0 || !isTauri()) return;

    const target = event.target as HTMLElement;
    if (
      target.closest(
        "button, input, a, select, textarea, .ms-window-controls, .ms-searchbar, .ms-popover",
      )
    ) {
      return;
    }

    getCurrentWindow()
      .startDragging()
      .catch((error) => console.error("Could not drag the window:", error));
  };

  return (
    <header
      className={className}
      data-tauri-drag-region
      onMouseDown={handleTitlebarMouseDown}
      onDoubleClick={handleTitlebarDoubleClick}
      aria-label="Application toolbar"
    >
      {/* Left: breadcrumb */}
      <nav
        className="ms-topbar__left"
        data-tauri-drag-region
        aria-label="Breadcrumb"
      >
        <span className="ms-topbar__workspace" data-tauri-drag-region>
          Oka
        </span>
        <span
          className="ms-topbar__divider"
          data-tauri-drag-region
          aria-hidden="true"
        >
          /
        </span>
        <span
          className="ms-topbar__current"
          data-tauri-drag-region
          aria-current="page"
        >
          {activePage}
        </span>
      </nav>

      {/* Center: global search (interactive, NOT draggable) */}
      <div
        className="ms-searchbar"
        role="search"
        data-tauri-drag-region="false"
      >
        <Icon name="search" size={15} className="ms-searchbar__icon" />
        <input
          ref={searchInputRef}
          type="search"
          placeholder="Search meetings, contacts, files…"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="ms-searchbar__input"
          aria-label="Global search (Ctrl+K)"
          autoComplete="off"
          spellCheck={false}
        />
        {query ? (
          <button
            type="button"
            className="ms-searchbar__clear"
            onClick={() => onQueryChange("")}
            title="Clear search"
            aria-label="Clear search"
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
            </svg>
          </button>
        ) : (
          <kbd className="ms-searchbar__kbd">{IS_MAC ? "⌘K" : "Ctrl K"}</kbd>
        )}
      </div>

      {/* Right: status, actions, window controls */}
      <div className="ms-topbar__right" data-tauri-drag-region>
        {/* Empty spacer between center and controls — keeps the gap draggable */}
        <div
          className="ms-topbar__drag-gap"
          data-tauri-drag-region
          aria-hidden="true"
        />
        <div className="ms-topbar__actions" data-tauri-drag-region>
          <button
            type="button"
            className="ms-icon-btn"
            title="Keyboard shortcuts"
            aria-label="Show keyboard shortcuts"
            onClick={() => setPanel("shortcuts")}
          >
            <span className="ms-shortcut-glyph" aria-hidden="true">
              {IS_MAC ? "⌘" : "Ctrl"}
            </span>
          </button>
          <button
            type="button"
            className="ms-icon-btn ms-icon-btn--has-badge"
            title="Notifications"
            aria-label={
              unreadNotifications.size > 0
                ? `View notifications, ${unreadNotifications.size} unread`
                : "View notifications"
            }
            aria-expanded={panel === "notifications"}
            aria-haspopup="dialog"
            aria-controls="ms-popover"
            onClick={() =>
              setPanel(panel === "notifications" ? null : "notifications")
            }
          >
            <Icon name="bell" size={17} />
            {unreadNotifications.size > 0 && (
              <span className="ms-dot-pulse" aria-hidden="true" />
            )}
          </button>
        </div>

        <WindowControls />
      </div>

      {panel && (
        <div
          className="ms-popover-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPanel(null);
          }}
        >
          <section
            className="ms-popover"
            id="ms-popover"
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ms-popover-title"
          >
            <header className="ms-popover__header">
              <div>
                <span className="ms-popover__eyebrow">
                  {panel === "notifications" ? "YOUR ACTIVITY" : "WORK SMARTER"}
                </span>
                <h2 id="ms-popover-title">
                  {panel === "notifications"
                    ? "Notifications"
                    : "Keyboard shortcuts"}
                </h2>
              </div>
              <button
                type="button"
                className="ms-icon-btn ms-popover__close"
                ref={closeButtonRef}
                onClick={() => setPanel(null)}
                aria-label="Close panel"
              >
                ×
              </button>
            </header>
            {panel === "notifications" ? (
              <>
                <div
                  className="ms-notification-list"
                  role="list"
                  aria-label="Recent activity"
                >
                  <article
                    role="listitem"
                    className={
                      unreadNotifications.has("missed-call") ? "is-unread" : ""
                    }
                  >
                    <span className="ms-notification-mark">
                      <Icon name="phone" size={16} />
                      {unreadNotifications.has("missed-call") && (
                        <>
                          <i
                            className="ms-notification-unread"
                            aria-hidden="true"
                          />
                          <span className="ms-sr-only">Unread</span>
                        </>
                      )}
                    </span>
                    <div>
                      <strong>Missed call from Priya</strong>
                      <p>Design critique · 18 minutes ago</p>
                      <button
                        type="button"
                        className="ms-notification-action"
                        onClick={() => {
                          markNotificationRead("missed-call");
                          setPanel(null);
                          onJoinMeeting("https://oka.io/room/design-crit");
                        }}
                      >
                        Call back
                      </button>
                    </div>
                  </article>
                  <article
                    role="listitem"
                    className={
                      unreadNotifications.has("recording-ready")
                        ? "is-unread"
                        : ""
                    }
                  >
                    <span className="ms-notification-mark">
                      <Icon name="file-video" size={16} />
                      {unreadNotifications.has("recording-ready") && (
                        <>
                          <i
                            className="ms-notification-unread"
                            aria-hidden="true"
                          />
                          <span className="ms-sr-only">Unread</span>
                        </>
                      )}
                    </span>
                    <div>
                      <strong>Your recording is ready</strong>
                      <p>Product Roadmap Sync · 1 hour ago</p>
                      <button
                        type="button"
                        className="ms-notification-action"
                        onClick={() => {
                          markNotificationRead("recording-ready");
                          setPanel(null);
                          onNavigate("library");
                        }}
                      >
                        Open
                      </button>
                    </div>
                  </article>
                  <article
                    role="listitem"
                    className={
                      unreadNotifications.has("upcoming-meeting")
                        ? "is-unread"
                        : ""
                    }
                  >
                    <span className="ms-notification-mark">
                      <Icon name="calendar" size={16} />
                      {unreadNotifications.has("upcoming-meeting") && (
                        <>
                          <i
                            className="ms-notification-unread"
                            aria-hidden="true"
                          />
                          <span className="ms-sr-only">Unread</span>
                        </>
                      )}
                    </span>
                    <div>
                      <strong>Coming up {nextMeetingCountdown}</strong>
                      <p>{nextMeetingTitle}</p>
                      <button
                        type="button"
                        className="ms-notification-action"
                        disabled={!nextMeetingLink}
                        onClick={() => {
                          markNotificationRead("upcoming-meeting");
                          setPanel(null);
                          if (nextMeetingLink) onJoinMeeting(nextMeetingLink);
                        }}
                      >
                        Join
                      </button>
                    </div>
                  </article>
                </div>
                {unreadNotifications.size > 0 && (
                  <button
                    className="ms-popover__action"
                    type="button"
                    onClick={() => setUnreadNotifications(new Set())}
                  >
                    Mark all as read
                  </button>
                )}
                <p className="ms-popover__footnote">
                  Sample activity. Notifications from your workspace will appear
                  here.
                </p>
              </>
            ) : (
              <div className="ms-shortcut-list">
                <div>
                  <span>Focus search</span>
                  <kbd>{IS_MAC ? "⌘ K" : "Ctrl K"}</kbd>
                </div>
                <div>
                  <span>Open quick notes</span>
                  <kbd>{IS_MAC ? "⌘ ⇧ N" : "Ctrl Shift N"}</kbd>
                </div>
                <div>
                  <span>Close this panel</span>
                  <kbd>Esc</kbd>
                </div>
                <div>
                  <span>Start a new meeting</span>
                  <kbd>{IS_MAC ? "⌘ ⇧ M" : "Ctrl Shift M"}</kbd>
                </div>
                <p className="ms-popover__footnote">
                  Shortcuts are available while the Oka window is focused.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </header>
  );
}
