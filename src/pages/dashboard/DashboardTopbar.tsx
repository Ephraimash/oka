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
          "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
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
    "relative z-30 grid h-[52px] shrink-0 grid-cols-[minmax(0,1fr)_minmax(200px,440px)_minmax(0,1fr)] items-center gap-x-4 border-b border-[var(--ms-border)] bg-[var(--ms-surface)] px-0 select-none cursor-default transition-[background-color] duration-[150ms]",
    IS_MAC ? "is-mac pl-[88px] max-[720px]:pl-[88px]" : "pl-4 max-[720px]:pl-3",
    "max-[720px]:grid-cols-[minmax(60px,1fr)_minmax(130px,1.4fr)_auto] max-[720px]:gap-x-2",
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
        className="ms-topbar__left [&_>_*]:[pointer-events:none] [display:flex] [align-items:center] [gap:6px] [min-width:0] [height:100%] [font-size:var(--ms-text-sm)] [font-weight:500] [line-height:1] [white-space:nowrap] [.ms-topbar.is-inactive_&]:[opacity:0.6] [transition:opacity_0.15s_ease] max-[860px]:[display:flex]"
        data-tauri-drag-region
        aria-label="Breadcrumb"
      >
        <span
          className="ms-topbar__workspace [color:var(--ms-text-muted)] [font-weight:500]"
          data-tauri-drag-region
        >
          Oka
        </span>
        <span
          className="ms-topbar__divider [color:var(--ms-text-subtle)]"
          data-tauri-drag-region
          aria-hidden="true"
        >
          /
        </span>
        <span
          className="ms-topbar__current [min-width:0] [overflow:hidden] [text-overflow:ellipsis] [color:var(--ms-text-main)] [font-weight:600]"
          data-tauri-drag-region
          aria-current="page"
        >
          {activePage}
        </span>
      </nav>

      {/* Center: global search (interactive, NOT draggable) */}
      <div
        className="ms-searchbar [position:relative] [display:flex] [align-items:center] [width:100%] [min-width:0] [-webkit-app-region:no-drag] [.ms-topbar.is-inactive_&]:[opacity:0.6] [transition:opacity_0.15s_ease]"
        role="search"
        data-tauri-drag-region="false"
      >
        <Icon
          name="search"
          size={15}
          className="ms-searchbar__icon [position:absolute] [left:10px] [color:var(--ms-text-subtle)] [pointer-events:none] [transition:color_0.12s_ease] [.ms-searchbar:focus-within_&]:[color:var(--ms-primary-text)]"
        />
        <input
          ref={searchInputRef}
          type="search"
          placeholder="Search meetings, contacts, files…"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="ms-searchbar__input [-webkit-user-select:text] [user-select:text] [width:100%] [height:var(--tb-control-h)] [padding:0_52px_0_32px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface-alt)] [color:var(--ms-text-main)] [font-family:inherit] [font-size:var(--ms-text-sm)] [font-weight:400] [outline:none] [cursor:text] [transition:background-color_0.12s_ease,_border-color_0.12s_ease,_box-shadow_0.12s_ease] [&::placeholder]:[color:var(--ms-text-muted)] [&::-webkit-search-cancel-button]:[-webkit-appearance:none] [&::-webkit-search-cancel-button]:[appearance:none] [&::-webkit-search-cancel-button]:[display:none] [&::-webkit-search-decoration]:[-webkit-appearance:none] [&::-webkit-search-decoration]:[appearance:none] [&::-webkit-search-decoration]:[display:none] [&:hover]:[border-color:var(--ms-border-strong)] [&:focus]:[background:var(--ms-surface)] [&:focus]:[border-color:var(--ms-primary)] [&:focus]:[box-shadow:0_0_0_2px_rgba(var(--ms-primary-rgb),_0.16)] max-[720px]:[padding-right:12px]"
          aria-label="Global search (Ctrl+K)"
          autoComplete="off"
          spellCheck={false}
        />
        {query ? (
          <button
            type="button"
            className="ms-searchbar__clear [position:absolute] [right:5px] [display:grid] [place-items:center] [width:20px] [height:20px] [padding:0] [border:0] [border-radius:4px] [background:transparent] [color:var(--ms-text-muted)] [cursor:pointer] [&_svg]:[width:10px] [&_svg]:[height:10px] [&_svg]:[fill:none] [&_svg]:[stroke:currentColor] [&_svg]:[stroke-width:1.4] [&_svg]:[stroke-linecap:round] [&_svg]:[pointer-events:none] [&:hover]:[background:var(--ms-surface-hover)] [&:hover]:[color:var(--ms-text-main)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:-2px]"
            onClick={() => onQueryChange("")}
            title="Clear search"
            aria-label="Clear search"
          >
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
            </svg>
          </button>
        ) : (
          <kbd className="ms-searchbar__kbd [position:absolute] [right:6px] [padding:1px_6px] [border:1px_solid_var(--ms-border)] [border-radius:4px] [background:var(--ms-surface)] [color:var(--ms-text-muted)] [font-family:inherit] [font-size:var(--ms-text-xs)] [font-weight:500] [line-height:16px] [pointer-events:none] max-[720px]:[display:none]">
            {IS_MAC ? "⌘K" : "Ctrl K"}
          </kbd>
        )}
      </div>

      {/* Right: status, actions, window controls */}
      <div
        className="ms-topbar__right [display:flex] [align-items:stretch] [justify-content:flex-end] [align-self:stretch] [min-width:0]"
        data-tauri-drag-region
      >
        {/* Empty spacer between center and controls — keeps the gap draggable */}
        <div
          className="ms-topbar__drag-gap"
          data-tauri-drag-region
          aria-hidden="true"
        />
        <div
          className="ms-topbar__actions [display:flex] [align-items:center] [justify-content:flex-end] [gap:6px] [min-width:0] [padding-right:8px] [-webkit-app-region:no-drag] [.ms-topbar.is-inactive_&]:[opacity:0.6] [transition:opacity_0.15s_ease]"
          data-tauri-drag-region
        >
          <button
            type="button"
            className="ms-icon-btn [.ms-topbar_&]:[position:relative] [.ms-topbar_&]:[display:grid] [.ms-topbar_&]:[place-items:center] [.ms-topbar_&]:[flex-shrink:0] [.ms-topbar_&]:[width:var(--tb-control-h)] [.ms-topbar_&]:[height:var(--tb-control-h)] [.ms-topbar_&]:[padding:0] [.ms-topbar_&]:[border:0] [.ms-topbar_&]:[border-radius:var(--ms-radius-sm)] [.ms-topbar_&]:[background:transparent] [.ms-topbar_&]:[color:var(--ms-text-muted)] [.ms-topbar_&]:[cursor:pointer] [.ms-topbar_&:hover]:[background:var(--ms-surface-hover)] [.ms-topbar_&:hover]:[color:var(--ms-text-main)] [.ms-topbar_&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [.ms-topbar_&:focus-visible]:[outline-offset:-2px] [width:32px] [height:32px] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [color:var(--ms-text-muted)] [display:grid] [place-items:center] [cursor:pointer] [position:relative] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[background:var(--ms-surface-hover)] [&:hover]:[color:var(--ms-text-main)] [&.is-copied]:[background:var(--ms-emerald-soft)] [&.is-copied]:[color:var(--ms-emerald)] [&.is-copied]:[border-color:transparent] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:active]:[transform:translateY(1px)]"
            title="Keyboard shortcuts"
            aria-label="Show keyboard shortcuts"
            onClick={() => setPanel("shortcuts")}
          >
            <span
              className="ms-shortcut-glyph [font-size:1rem] [font-weight:600]"
              aria-hidden="true"
            >
              {IS_MAC ? "⌘" : "Ctrl"}
            </span>
          </button>
          <button
            type="button"
            className="ms-icon-btn ms-icon-btn--has-badge [.ms-topbar_&]:[position:relative] [.ms-topbar_&]:[display:grid] [.ms-topbar_&]:[place-items:center] [.ms-topbar_&]:[flex-shrink:0] [.ms-topbar_&]:[width:var(--tb-control-h)] [.ms-topbar_&]:[height:var(--tb-control-h)] [.ms-topbar_&]:[padding:0] [.ms-topbar_&]:[border:0] [.ms-topbar_&]:[border-radius:var(--ms-radius-sm)] [.ms-topbar_&]:[background:transparent] [.ms-topbar_&]:[color:var(--ms-text-muted)] [.ms-topbar_&]:[cursor:pointer] [.ms-topbar_&:hover]:[background:var(--ms-surface-hover)] [.ms-topbar_&:hover]:[color:var(--ms-text-main)] [.ms-topbar_&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [.ms-topbar_&:focus-visible]:[outline-offset:-2px] [width:32px] [height:32px] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [color:var(--ms-text-muted)] [display:grid] [place-items:center] [cursor:pointer] [position:relative] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[background:var(--ms-surface-hover)] [&:hover]:[color:var(--ms-text-main)] [&.is-copied]:[background:var(--ms-emerald-soft)] [&.is-copied]:[color:var(--ms-emerald)] [&.is-copied]:[border-color:transparent] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:active]:[transform:translateY(1px)]"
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
              <span
                className="ms-dot-pulse [.ms-topbar_.ms-icon-btn--has-badge_&]:[position:absolute] [.ms-topbar_.ms-icon-btn--has-badge_&]:[top:5px] [.ms-topbar_.ms-icon-btn--has-badge_&]:[right:6px] [.ms-topbar_.ms-icon-btn--has-badge_&]:[width:8px] [.ms-topbar_.ms-icon-btn--has-badge_&]:[height:8px] [.ms-topbar_.ms-icon-btn--has-badge_&]:[border-radius:50%] [.ms-topbar_.ms-icon-btn--has-badge_&]:[background:var(--ms-danger)] [.ms-topbar_.ms-icon-btn--has-badge_&]:[border:2px_solid_var(--ms-surface)] [.ms-topbar_.ms-icon-btn--has-badge_&]:[box-sizing:content-box]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        <WindowControls />
      </div>

      {panel && (
        <div
          className="ms-popover-backdrop [position:fixed] [inset:0] [z-index:80] [display:flex] [justify-content:flex-end] [background:rgba(8,_14,_12,_0.44)] [backdrop-filter:blur(1px)] [-webkit-backdrop-filter:blur(1px)]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPanel(null);
          }}
        >
          <section
            className="ms-popover [width:min(420px,_100%)] [height:100%] [padding:26px] [overflow-y:auto] [background:var(--ms-surface)] [box-shadow:var(--ms-shadow-pop)] [-webkit-app-region:no-drag] [overscroll-behavior:contain] max-[680px]:[padding:20px]"
            id="ms-popover"
            ref={popoverRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ms-popover-title"
          >
            <header className="ms-popover__header [display:flex] [align-items:flex-start] [justify-content:space-between] [gap:14px] [margin-bottom:24px] [&_h2]:[margin:5px_0_0] [&_h2]:[font-size:1.35rem] [&_h2]:[letter-spacing:-0.03em]">
              <div>
                <span className="ms-popover__eyebrow [color:var(--ms-primary-text)] [font-size:0.7rem] [font-weight:700] [letter-spacing:0.12em]">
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
                className="ms-icon-btn ms-popover__close [.ms-topbar_&]:[position:relative] [.ms-topbar_&]:[display:grid] [.ms-topbar_&]:[place-items:center] [.ms-topbar_&]:[flex-shrink:0] [.ms-topbar_&]:[width:var(--tb-control-h)] [.ms-topbar_&]:[height:var(--tb-control-h)] [.ms-topbar_&]:[padding:0] [.ms-topbar_&]:[border:0] [.ms-topbar_&]:[border-radius:var(--ms-radius-sm)] [.ms-topbar_&]:[background:transparent] [.ms-topbar_&]:[color:var(--ms-text-muted)] [.ms-topbar_&]:[cursor:pointer] [.ms-topbar_&:hover]:[background:var(--ms-surface-hover)] [.ms-topbar_&:hover]:[color:var(--ms-text-main)] [.ms-topbar_&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [.ms-topbar_&:focus-visible]:[outline-offset:-2px] [width:32px] [height:32px] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface)] [border:1px_solid_var(--ms-border)] [color:var(--ms-text-muted)] [display:grid] [place-items:center] [cursor:pointer] [position:relative] [transition:background-color_0.16s_ease,_border-color_0.16s_ease,_color_0.16s_ease,_box-shadow_0.16s_ease,_transform_0.16s_ease] [&:hover]:[background:var(--ms-surface-hover)] [&:hover]:[color:var(--ms-text-main)] [&.is-copied]:[background:var(--ms-emerald-soft)] [&.is-copied]:[color:var(--ms-emerald)] [&.is-copied]:[border-color:transparent] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:1px] [&:active]:[transform:translateY(1px)] [.ms-popover_&]:[flex:0_0_44px] [.ms-popover_&]:[width:44px] [.ms-popover_&]:[height:44px] [.ms-popover_&]:[min-width:44px] [.ms-popover_&]:[min-height:44px] [.ms-popover_&]:[font-size:1.5rem]"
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
                  className="ms-notification-list [&_article]:[display:flex] [&_article]:[align-items:flex-start] [&_article]:[gap:12px] [&_article]:[margin:6px_0] [&_article]:[padding:14px_12px] [&_article]:[border:1px_solid_transparent] [&_article]:[border-top:1px_solid_var(--ms-border)] [&_article]:[border-radius:var(--ms-radius-md)] [&_article_>_div]:[flex:1] [&_article_>_div]:[min-width:0] [&_strong]:[font-size:0.85rem] [&_strong]:[line-height:1.4] [&_p]:[margin:4px_0_0] [&_p]:[color:var(--ms-text-muted)] [&_p]:[font-size:0.82rem] [&_p]:[line-height:1.45]"
                  role="list"
                  aria-label="Recent activity"
                >
                  <article
                    role="listitem"
                    className={
                      unreadNotifications.has("missed-call")
                        ? "is-unread [.ms-notification-list_article&]:[border-color:var(--ms-border)] [.ms-notification-list_article&]:[background:var(--ms-surface-alt)]"
                        : ""
                    }
                  >
                    <span className="ms-notification-mark [position:relative] [flex:0_0_34px] [width:34px] [height:34px] [display:grid] [place-items:center] [border-radius:10px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)]">
                      <Icon name="phone" size={16} />
                      {unreadNotifications.has("missed-call") && (
                        <>
                          <i
                            className="ms-notification-unread [position:absolute] [top:-3px] [right:-3px] [width:10px] [height:10px] [border:2px_solid_var(--ms-surface)] [border-radius:50%] [background:var(--ms-danger)] [.ms-notification-list_article.is-unread_&]:[border-color:var(--ms-surface-alt)]"
                            aria-hidden="true"
                          />
                          <span className="ms-sr-only [position:absolute] [width:1px] [height:1px] [padding:0] [margin:-1px] [overflow:hidden] [clip:rect(0,_0,_0,_0)] [white-space:nowrap] [border:0]">
                            Unread
                          </span>
                        </>
                      )}
                    </span>
                    <div>
                      <strong>Missed call from Priya</strong>
                      <p>Design critique · 18 minutes ago</p>
                      <button
                        type="button"
                        className="ms-notification-action [min-width:44px] [min-height:44px] [margin:6px_0_-6px_-10px] [padding:0_10px] [border:0] [border-radius:var(--ms-radius-sm)] [background:transparent] [color:var(--ms-primary-text)] [font:inherit] [font-size:0.86rem] [font-weight:650] [text-align:left] [cursor:pointer] [&:hover:not(:disabled)]:[background:var(--ms-primary-soft)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:-2px] [&:disabled]:[color:var(--ms-text-subtle)] [&:disabled]:[cursor:not-allowed]"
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
                        ? "is-unread [.ms-notification-list_article&]:[border-color:var(--ms-border)] [.ms-notification-list_article&]:[background:var(--ms-surface-alt)]"
                        : ""
                    }
                  >
                    <span className="ms-notification-mark [position:relative] [flex:0_0_34px] [width:34px] [height:34px] [display:grid] [place-items:center] [border-radius:10px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)]">
                      <Icon name="file-video" size={16} />
                      {unreadNotifications.has("recording-ready") && (
                        <>
                          <i
                            className="ms-notification-unread [position:absolute] [top:-3px] [right:-3px] [width:10px] [height:10px] [border:2px_solid_var(--ms-surface)] [border-radius:50%] [background:var(--ms-danger)] [.ms-notification-list_article.is-unread_&]:[border-color:var(--ms-surface-alt)]"
                            aria-hidden="true"
                          />
                          <span className="ms-sr-only [position:absolute] [width:1px] [height:1px] [padding:0] [margin:-1px] [overflow:hidden] [clip:rect(0,_0,_0,_0)] [white-space:nowrap] [border:0]">
                            Unread
                          </span>
                        </>
                      )}
                    </span>
                    <div>
                      <strong>Your recording is ready</strong>
                      <p>Product Roadmap Sync · 1 hour ago</p>
                      <button
                        type="button"
                        className="ms-notification-action [min-width:44px] [min-height:44px] [margin:6px_0_-6px_-10px] [padding:0_10px] [border:0] [border-radius:var(--ms-radius-sm)] [background:transparent] [color:var(--ms-primary-text)] [font:inherit] [font-size:0.86rem] [font-weight:650] [text-align:left] [cursor:pointer] [&:hover:not(:disabled)]:[background:var(--ms-primary-soft)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:-2px] [&:disabled]:[color:var(--ms-text-subtle)] [&:disabled]:[cursor:not-allowed]"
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
                        ? "is-unread [.ms-notification-list_article&]:[border-color:var(--ms-border)] [.ms-notification-list_article&]:[background:var(--ms-surface-alt)]"
                        : ""
                    }
                  >
                    <span className="ms-notification-mark [position:relative] [flex:0_0_34px] [width:34px] [height:34px] [display:grid] [place-items:center] [border-radius:10px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)]">
                      <Icon name="calendar" size={16} />
                      {unreadNotifications.has("upcoming-meeting") && (
                        <>
                          <i
                            className="ms-notification-unread [position:absolute] [top:-3px] [right:-3px] [width:10px] [height:10px] [border:2px_solid_var(--ms-surface)] [border-radius:50%] [background:var(--ms-danger)] [.ms-notification-list_article.is-unread_&]:[border-color:var(--ms-surface-alt)]"
                            aria-hidden="true"
                          />
                          <span className="ms-sr-only [position:absolute] [width:1px] [height:1px] [padding:0] [margin:-1px] [overflow:hidden] [clip:rect(0,_0,_0,_0)] [white-space:nowrap] [border:0]">
                            Unread
                          </span>
                        </>
                      )}
                    </span>
                    <div>
                      <strong>Coming up {nextMeetingCountdown}</strong>
                      <p>{nextMeetingTitle}</p>
                      <button
                        type="button"
                        className="ms-notification-action [min-width:44px] [min-height:44px] [margin:6px_0_-6px_-10px] [padding:0_10px] [border:0] [border-radius:var(--ms-radius-sm)] [background:transparent] [color:var(--ms-primary-text)] [font:inherit] [font-size:0.86rem] [font-weight:650] [text-align:left] [cursor:pointer] [&:hover:not(:disabled)]:[background:var(--ms-primary-soft)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:-2px] [&:disabled]:[color:var(--ms-text-subtle)] [&:disabled]:[cursor:not-allowed]"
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
                    className="ms-popover__action [width:100%] [margin-top:12px] [padding:10px] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-sm)] [background:var(--ms-surface-alt)] [color:var(--ms-primary-text)] [font:inherit] [font-weight:600] [cursor:pointer] [&:hover]:[border-color:var(--ms-primary)] [&:hover]:[background:var(--ms-primary-soft)] [&:focus-visible]:[outline:2px_solid_var(--ms-primary)] [&:focus-visible]:[outline-offset:2px]"
                    type="button"
                    onClick={() => setUnreadNotifications(new Set())}
                  >
                    Mark all as read
                  </button>
                )}
                <p className="ms-popover__footnote [color:var(--ms-text-muted)] [font-size:0.78rem] [line-height:1.5]">
                  Sample activity. Notifications from your workspace will appear
                  here.
                </p>
              </>
            ) : (
              <div className="ms-shortcut-list [&_>_div]:[display:flex] [&_>_div]:[align-items:center] [&_>_div]:[justify-content:space-between] [&_>_div]:[gap:12px] [&_>_div]:[padding:14px_0] [&_>_div]:[border-top:1px_solid_var(--ms-border)] [&_>_div]:[font-size:0.86rem] [&_kbd]:[padding:4px_8px] [&_kbd]:[border:1px_solid_var(--ms-border)] [&_kbd]:[border-radius:6px] [&_kbd]:[background:var(--ms-surface-alt)] [&_kbd]:[color:var(--ms-text-muted)] [&_kbd]:[font:inherit] [&_kbd]:[font-size:0.76rem] [&_kbd]:[white-space:nowrap]">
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
                <p className="ms-popover__footnote [color:var(--ms-text-muted)] [font-size:0.78rem] [line-height:1.5]">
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
