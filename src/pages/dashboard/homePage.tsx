import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
//import { Icon } from "../../components/svgIcons";
import { useTimeout } from "../../hooks/useTimeout";
import {
  initialMeetings,
  PAGE_META,
  sampleRecentCalls,
} from "../../types/homePage.data";
import type {
  Meeting,
  NavId,
  RecentCall,
  RoomMode,
} from "../../types/homePage.types";
import { extractRoomId } from "../../types/homePage.utils";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";
import PageHeader from "./components/PageHeader";
import {
  ContactsTab,
  HomeTab,
  LibraryTab,
  MeetingsTab,
  ScheduleTab,
  SupportTab,
  InsightsWorkspace,
  NotesWorkspace,
  SettingsWorkspace,
  SpacesWorkspace,
} from "../../hooks";

const recentCallKey = "oka-recent-calls";
const scheduledMeetingKey = "oka-scheduled-meetings";

function readRecentCalls(): RecentCall[] {
  try {
    const stored = localStorage.getItem(recentCallKey);
    const calls: unknown = stored ? JSON.parse(stored) : sampleRecentCalls;
    if (
      Array.isArray(calls) &&
      calls.every(
        (call) =>
          typeof call?.id === "string" &&
          typeof call?.roomId === "string" &&
          typeof call?.title === "string" &&
          typeof call?.duration === "string",
      )
    ) {
      return calls as RecentCall[];
    }
    return sampleRecentCalls;
  } catch (error) {
    console.error("Could not read recent calls:", error);
    return sampleRecentCalls;
  }
}

function isStoredMeeting(value: unknown): value is Meeting {
  if (typeof value !== "object" || value === null) return false;
  const meeting = value as Record<string, unknown>;
  return (
    typeof meeting.id === "string" &&
    typeof meeting.title === "string" &&
    typeof meeting.time === "string" &&
    typeof meeting.duration === "string" &&
    typeof meeting.host === "string" &&
    typeof meeting.category === "string" &&
    typeof meeting.participants === "number" &&
    typeof meeting.color === "string" &&
    typeof meeting.link === "string" &&
    (meeting.startsAt === undefined ||
      (typeof meeting.startsAt === "string" &&
        Number.isFinite(Date.parse(meeting.startsAt))))
  );
}

function readScheduledMeetings(): Meeting[] {
  try {
    const stored = localStorage.getItem(scheduledMeetingKey);
    if (!stored) return [];
    const meetings: unknown = JSON.parse(stored);
    if (Array.isArray(meetings) && meetings.every(isStoredMeeting)) {
      return meetings;
    }
    console.error("Could not read scheduled meetings: stored data is invalid.");
    return [];
  } catch (error) {
    console.error("Could not read scheduled meetings:", error);
    return [];
  }
}

function getDefaultMeetings(now: Date): Meeting[] {
  return initialMeetings.map((meeting) => {
    const [clock, period] = meeting.time.split(" ");
    const [hours, minutes] = clock.split(":").map(Number);
    const startsAt = new Date(now);
    startsAt.setHours((hours % 12) + (period === "PM" ? 12 : 0), minutes, 0, 0);
    if (startsAt <= now) startsAt.setDate(startsAt.getDate() + 1);
    return { ...meeting, startsAt: startsAt.toISOString() };
  });
}

function getPreferredTimeZone() {
  try {
    const preferences = JSON.parse(
      localStorage.getItem("oka-preferences") ?? "{}",
    );
    return typeof preferences.timeZone === "string"
      ? preferences.timeZone
      : Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (error) {
    console.error("Could not read the preferred time zone:", error);
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
}

export default function HomePage() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState<NavId>(() => {
    try {
      const saved = localStorage.getItem("oka-active-nav");
      if (saved && saved in PAGE_META) return saved as NavId;
    } catch {}
    return "home";
  });
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(() => new Date());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [roomModeHint, setRoomModeHint] = useState<RoomMode>("create");
  const [roomModeRequestId, setRoomModeRequestId] = useState(0);
  const [recentCalls, setRecentCalls] = useState(readRecentCalls);
  const [scheduledMeetings, setScheduledMeetings] = useState(
    readScheduledMeetings,
  );
  const [scheduleStorageError, setScheduleStorageError] = useState<
    string | null
  >(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { scheduleTimeout } = useTimeout();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      const preferences = JSON.parse(
        localStorage.getItem("oka-preferences") ?? "{}",
      );
      const appearance =
        typeof preferences.appearance === "string"
          ? preferences.appearance
          : "light";
      const applyAppearance = () => {
        document.documentElement.dataset.appearance =
          appearance === "system"
            ? window.matchMedia("(prefers-color-scheme: dark)").matches
              ? "dark"
              : "light"
            : appearance;
      };
      applyAppearance();
      document.documentElement.lang =
        typeof preferences.language === "string" ? preferences.language : "en";
      if (appearance !== "system") return;
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", applyAppearance);
      return () => media.removeEventListener("change", applyAppearance);
    } catch (error) {
      console.error("Could not apply saved appearance settings:", error);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(recentCallKey, JSON.stringify(recentCalls));
    } catch (error) {
      console.error("Could not save recent calls:", error);
    }
  }, [recentCalls]);

  const navigateTo = (id: NavId) => {
    setActiveNav(id);
    setQuery("");
    try {
      localStorage.setItem("oka-active-nav", id);
    } catch (error) {
      console.error("Could not save active navigation:", error);
    }
  };

  useEffect(() => {
    const title = PAGE_META[activeNav]?.title
      ? `Oka - ${PAGE_META[activeNav].title}`
      : "Oka";
    document.title = title;
    if (isTauri()) {
      getCurrentWindow()
        .setTitle(title)
        .catch(() => {});
    }
  }, [activeNav]);

  const handleNavigateToMeetings = (mode: RoomMode) => {
    setRoomModeHint(mode);
    setRoomModeRequestId((id) => id + 1);
    navigateTo("meetings");
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.key === "/" ||
          (event.key.toLowerCase() === "k" &&
            (event.metaKey || event.ctrlKey)) ||
          (event.key.toLowerCase() === "f" &&
            (event.metaKey || event.ctrlKey))) &&
        document.activeElement !== searchInputRef.current
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        event.key.toLowerCase() === "n" &&
        event.shiftKey &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        navigateTo("notes");
      } else if (
        event.key.toLowerCase() === "m" &&
        event.shiftKey &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        handleNavigateToMeetings("create");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const openRoom = (
    roomId: string,
    cameraOn?: boolean,
    microphoneOn?: boolean,
    title?: string,
  ) => {
    let preferences: {
      cameraOn?: boolean;
      microphoneOn?: boolean;
      cameraId?: string;
      microphoneId?: string;
    } = {};
    try {
      preferences = JSON.parse(localStorage.getItem("oka-preferences") ?? "{}");
    } catch (error) {
      console.error("Could not read meeting preferences:", error);
    }
    const callId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setRecentCalls((calls) =>
      [
        {
          id: callId,
          roomId,
          title: title || roomId.replaceAll("-", " "),
          attendees: "You and invited guests",
          duration: "In progress",
          startedAt: new Date().toISOString(),
        },
        ...calls,
      ].slice(0, 20),
    );
    const params = new URLSearchParams({
      room: roomId,
      name: "Alex Johnson",
      camera: (cameraOn ?? preferences.cameraOn ?? true) ? "on" : "off",
      mic: (microphoneOn ?? preferences.microphoneOn ?? true) ? "on" : "off",
      callId,
    });
    if (preferences.cameraId) params.set("cameraDevice", preferences.cameraId);
    if (preferences.microphoneId)
      params.set("microphoneDevice", preferences.microphoneId);
    navigate(`/room?${params.toString()}`);
  };

  const handleJoinMeeting = (link: string) => {
    const roomId = extractRoomId(link);
    if (roomId) openRoom(roomId);
  };

  const handleScheduleMeeting = (meeting: Meeting) => {
    const updatedMeetings = [meeting, ...scheduledMeetings];
    setScheduledMeetings(updatedMeetings);
    try {
      localStorage.setItem(
        scheduledMeetingKey,
        JSON.stringify(updatedMeetings),
      );
      setScheduleStorageError(null);
    } catch (error) {
      console.error("Could not save scheduled meetings:", error);
      setScheduleStorageError(
        "This meeting is available for now, but could not be saved on this device.",
      );
    }
  };

  const handleCopyLink = async (link: string, id: string) => {
    setCopiedId(null);
    setCopyError(null);
    if (!navigator.clipboard) {
      setCopyError("Clipboard access is unavailable in this browser.");
      return;
    }

    try {
      await navigator.clipboard.writeText(link);
      setCopyError(null);
      setCopiedId(id);
      scheduleTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error("Could not copy the meeting link:", error);
      setCopyError(
        "Could not copy the meeting link. Check clipboard permissions.",
      );
    }
  };

  const queryText = query.trim().toLowerCase();
  const upcomingMeetings = [...getDefaultMeetings(now), ...scheduledMeetings]
    .filter(
      (meeting) =>
        meeting.startsAt && Date.parse(meeting.startsAt) > now.getTime(),
    )
    .sort(
      (first, second) =>
        Date.parse(first.startsAt ?? "") - Date.parse(second.startsAt ?? ""),
    );
  const nextMeeting = upcomingMeetings[0];
  const nextMeetingCountdown = nextMeeting
    ? `in ${Math.ceil(
        (Date.parse(nextMeeting.startsAt ?? "") - now.getTime()) / 60000,
      )}m`
    : "—";
  const filteredMeetings: Meeting[] = upcomingMeetings.filter(
    (meeting) =>
      !queryText ||
      meeting.title.toLowerCase().includes(queryText) ||
      meeting.host.toLowerCase().includes(queryText) ||
      meeting.category.toLowerCase().includes(queryText),
  );

  const currentHour = now.getHours();
  const greeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 18
        ? "Good afternoon"
        : "Good evening";
  const clockString = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: getPreferredTimeZone(),
  });
  const dateString = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: getPreferredTimeZone(),
  });

  return (
    <div className="ms-layout [box-sizing:border-box] [&_*]:[box-sizing:border-box] [&_*::before]:[box-sizing:border-box] [&_*::after]:[box-sizing:border-box] [display:flex] [width:100%] [height:100vh] [min-height:0] [overflow:hidden] [background-color:var(--ms-bg)] [color:var(--ms-text-main)] [font-family:var(--ms-font)] [font-size:var(--ms-text-base)] [line-height:1.45] [-webkit-font-smoothing:antialiased] [&_button]:[font:inherit] [&_input]:[font:inherit] [&_select]:[font:inherit] [&_textarea]:[font:inherit] motion-reduce:[&_*]:[transition:none!important] motion-reduce:[&_*]:[animation:none!important] motion-reduce:[&_*]:[scroll-behavior:auto!important] motion-reduce:[&_*::before]:[transition:none!important] motion-reduce:[&_*::before]:[animation:none!important] motion-reduce:[&_*::before]:[scroll-behavior:auto!important] motion-reduce:[&_*::after]:[transition:none!important] motion-reduce:[&_*::after]:[animation:none!important] motion-reduce:[&_*::after]:[scroll-behavior:auto!important] max-[860px]:[flex-direction:column]">
      <DashboardSidebar activeNav={activeNav} onNavigate={navigateTo} />
      <div className="ms-content-wrapper [flex:1] [display:flex] [flex-direction:column] [min-width:0] [min-height:0] [height:100vh]">
        <DashboardTopbar
          activePage={PAGE_META[activeNav].title}
          query={query}
          searchInputRef={searchInputRef}
          nextMeetingTitle={nextMeeting?.title ?? "No upcoming meetings"}
          nextMeetingCountdown={nextMeetingCountdown}
          nextMeetingLink={nextMeeting?.link ?? null}
          onQueryChange={setQuery}
          onNavigate={navigateTo}
          onJoinMeeting={handleJoinMeeting}
        />
        <main
          className={`ms-main ms-main--${activeNav}${activeNav === "support" ? " ms-main--support" : ""} [flex:1] [max-width:1360px] [width:100%] [min-height:0] [overflow-y:auto] [overscroll-behavior:contain] [margin:0_auto] [&.ms-main--support]:[display:flex] [&.ms-main--support]:[flex-direction:column] max-[860px]:[&.ms-main--support]:[display:block] [&.ms-main--home]:[padding:24px_32px_32px] [&.ms-main--meetings]:[padding:16px_16px_24px] [&.ms-main--schedule]:[padding:12px_20px_24px] [&.ms-main--contacts]:[padding:24px_28px_32px] [&.ms-main--library]:[padding:20px_28px_32px] [&.ms-main--support]:[padding:24px_28px_32px] [&.ms-main--insights]:[padding:12px_24px_28px] [&.ms-main--spaces]:[padding:16px_24px_32px] [&.ms-main--notes]:[padding:20px_28px_36px] [&.ms-main--settings]:[display:flex] [&.ms-main--settings]:[flex-direction:column] [&.ms-main--settings]:[padding:24px_32px_24px] max-[860px]:[&.ms-main--home]:[padding:20px_16px_90px] max-[860px]:[&.ms-main--meetings]:[padding:8px_8px_90px] max-[860px]:[&.ms-main--schedule]:[padding:10px_12px_90px] max-[860px]:[&.ms-main--contacts]:[padding:18px_16px_90px] max-[860px]:[&.ms-main--library]:[padding:16px_18px_90px] max-[860px]:[&.ms-main--support]:[padding:18px_18px_90px] max-[860px]:[&.ms-main--insights]:[padding:12px_18px_90px] max-[860px]:[&.ms-main--spaces]:[padding:14px_18px_90px] max-[860px]:[&.ms-main--notes]:[padding:16px_16px_90px] max-[860px]:[&.ms-main--settings]:[padding:18px_20px_90px]`}
        >
          <PageHeader
            activeNav={activeNav}
            query={query}
            onResetQuery={() => setQuery("")}
          />
          {copyError && (
            <p
              className="ms-filter-badge [display:inline-flex] [align-items:center] [gap:8px] [background:var(--ms-primary-soft)] [color:var(--ms-primary-text)] [border:1px_solid_rgba(var(--ms-primary-rgb),_0.2)] [padding:6px_14px] [border-radius:999px] [font-size:0.82rem]"
              role="status"
            >
              {copyError}
            </p>
          )}
          {activeNav === "home" && (
            <HomeTab
              now={now}
              greeting={greeting}
              clockString={clockString}
              dateString={dateString}
              meetings={filteredMeetings}
              recentCalls={recentCalls}
              copiedId={copiedId}
              onCopy={handleCopyLink}
              onJoin={handleJoinMeeting}
              onNavigateToMeetings={handleNavigateToMeetings}
              onNavigate={navigateTo}
            />
          )}
          {activeNav === "meetings" && (
            <MeetingsTab
              key={roomModeRequestId}
              recentCalls={recentCalls}
              onOpenRoom={openRoom}
              initialRoomMode={roomModeHint}
            />
          )}
          {activeNav === "schedule" && (
            <ScheduleTab
              meetings={filteredMeetings}
              copiedId={copiedId}
              storageError={scheduleStorageError}
              onCopy={handleCopyLink}
              onJoin={handleJoinMeeting}
              onSchedule={handleScheduleMeeting}
            />
          )}
          {activeNav === "contacts" && (
            <ContactsTab
              query={query}
              now={now}
              onCall={(roomId) => openRoom(roomId)}
            />
          )}
          {activeNav === "library" && <LibraryTab query={query} />}
          {activeNav === "support" && <SupportTab />}
          {activeNav === "insights" && (
            <section
              className="wk [width:min(100%,_1120px)] [margin:0_auto] [color:var(--ms-text-main)] max-[900px]:[padding:16px_12px_28px] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[flex:1] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[display:flex] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[justify-content:center] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[align-items:center] [max-width:1120px]"
              aria-label="insights workspace"
            >
              <InsightsWorkspace />
            </section>
          )}
          {activeNav === "spaces" && (
            <section
              className="wk [width:min(100%,_1120px)] [margin:0_auto] [color:var(--ms-text-main)] max-[900px]:[padding:16px_12px_28px] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[flex:1] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[display:flex] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[justify-content:center] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[align-items:center] [max-width:1120px]"
              aria-label="spaces workspace"
            >
              <SpacesWorkspace onOpenRoom={(roomId) => openRoom(roomId)} />
            </section>
          )}
          {activeNav === "notes" && (
            <section
              className="wk [width:min(100%,_1120px)] [margin:0_auto] [color:var(--ms-text-main)] max-[900px]:[padding:16px_12px_28px] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[flex:1] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[display:flex] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[justify-content:center] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[align-items:center] [max-width:1120px]"
              aria-label="notes workspace"
            >
              <NotesWorkspace />
            </section>
          )}
          {activeNav === "settings" && (
            <section
              className="wk [width:min(100%,_1120px)] [margin:0_auto] [color:var(--ms-text-main)] max-[900px]:[padding:16px_12px_28px] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[flex:1] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[display:flex] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[justify-content:center] [.ms-main--settings_>_&[aria-label='settings_workspace']]:[align-items:center] [max-width:1120px]"
              aria-label="settings workspace"
            >
              <SettingsWorkspace />
            </section>
          )}
        </main>
        {/* 
        <footer className="ms-security-footer [padding:0_32px_16px]">
          <div className="ms-security-banner [display:flex] [align-items:flex-start] [gap:14px] [background:var(--ms-surface-alt)] [border:1px_solid_var(--ms-border)] [border-radius:var(--ms-radius-md)] [padding:16px_18px] [.ms-security-footer_&]:[padding:10px_14px]">
            <div className="ms-security-banner__icon [width:36px] [height:36px] [border-radius:8px] [background:var(--ms-surface-hover)] [color:var(--ms-text-main)] [display:grid] [place-items:center] [flex-shrink:0]">
              <Icon name="shield" size={20} />
            </div>
            <div className="ms-security-banner__text [font-size:0.8rem] [display:flex] [flex-direction:column] [gap:2px] [&_strong]:[color:var(--ms-text-main)] [&_span]:[color:var(--ms-text-muted)]">
              <strong>Encrypted in transit</strong>
              <span>Video and audio are encrypted during transmission.</span>
            </div>
          </div>
        </footer> */}
      </div>
    </div>
  );
}
