import type { Asset, Meeting, NavId, RecentCall } from "./homePage.types";
import type { IconName } from "../components/svgIcons";

export const PAGE_META: Record<NavId, { title: string; subtitle: string }> = {
  home: {
    title: "Home",
    subtitle: "Here is your daily overview and quick actions.",
  },
  meetings: {
    title: "Meetings",
    subtitle: "Start or join a room, and pick up where you left off.",
  },
  schedule: {
    title: "Schedule",
    subtitle: "Plan upcoming meetings and keep your calendar in view.",
  },
  contacts: {
    title: "Contacts",
    subtitle: "Connect instantly with team members and external collaborators.",
  },
  library: {
    title: "Recordings & Files",
    subtitle:
      "Access encrypted cloud recordings, smart transcripts, and shared assets.",
  },
  support: {
    title: "System Diagnostics & Support",
    subtitle:
      "Test audio/video hardware and connect with our 24/7 technical team.",
  },
  insights: {
    title: "Insights",
    subtitle: "A thoughtful look at your team's meeting rhythm this week.",
  },
  spaces: {
    title: "Spaces",
    subtitle: "Drop into a public room or meet your team in a shared space.",
  },
  notes: {
    title: "Quick notes",
    subtitle: "Your meeting notes are saved on this device as you type.",
  },
  settings: {
    title: "Settings",
    subtitle: "Make Oka feel right for the way you work.",
  },
};

export const navItems: {
  id: NavId;
  label: string;
  icon: IconName;
  badge?: string;
}[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "meetings", label: "Meetings", icon: "video" },
  { id: "schedule", label: "Schedule", icon: "calendar" },

  { id: "contacts", label: "Contacts", icon: "users" },
  { id: "spaces", label: "Spaces", icon: "message-circle" },
  { id: "notes", label: "Quick notes", icon: "file-text" },

  { id: "library", label: "Recordings", icon: "folder" },
  { id: "insights", label: "Insights", icon: "sparkles" },

  { id: "support", label: "Diagnostics", icon: "life-ring" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export const initialMeetings: Meeting[] = [
  {
    id: "1",
    title: "Product Roadmap Sync",
    time: "09:30 AM",
    duration: "45m",
    host: "Sarah Chen",
    category: "Sprint Planning",
    participants: 6,
    color: "#3e4d41", //Do not change colot!!
    link: "https://oka.io/room/prd-sync-930",
  },
  {
    id: "2",
    title: "Design Review — Dashboard v2",
    time: "11:00 AM",
    duration: "1h",
    host: "You",
    category: "Design System",
    participants: 4,
    color: "#3e4d41",
    link: "https://oka.io/room/design-v2-1100",
  },
  {
    id: "3",
    title: "1-on-1 Engineering Check-in",
    time: "02:15 PM",
    duration: "30m",
    host: "Marcus Lee",
    category: "1:1 Alignment",
    participants: 2,
    color: "#3e4d41",
    link: "https://oka.io/room/1on1-marcus-215",
  },
  {
    id: "4",
    title: "Marketing & Growth Huddle",
    time: "04:30 PM",
    duration: "45m",
    host: "Priya Patel",
    category: "Growth & Sales",
    participants: 8,
    color: "#3e4d41",
    link: "https://oka.io/room/growth-huddle-430",
  },
];

export const initialAssets: Asset[] = [
  {
    id: "1",
    name: "Weekly All-Hands Q3 Kickoff",
    type: "recording",
    date: "2 hours ago",
    size: "412 MB",
    detail: "48 min · 1080p Full HD",
  },
  {
    id: "2",
    name: "Design Review AI Transcript",
    type: "transcript",
    date: "Yesterday",
    size: "48 KB",
    detail: "32 min audio · 99.4% accuracy",
  },
  {
    id: "3",
    name: "Product Roadmap Q3-Q4.pdf",
    type: "file",
    date: "2 days ago",
    size: "1.2 MB",
    detail: "18 pages · Presentation Deck",
  },
  {
    id: "4",
    name: "Enterprise Customer Interview #12",
    type: "recording",
    date: "3 days ago",
    size: "285 MB",
    detail: "34 min · 1080p Full HD",
  },
];

export const sampleRecentCalls: RecentCall[] = [
  {
    id: "sample-roadmap",
    roomId: "prd-sync-930",
    title: "Product Roadmap Sync",
    attendees: "Sarah, Marcus + 4",
    duration: "42 min",
    startedAt: "2026-10-26T10:18:00",
  },
  {
    id: "sample-design",
    roomId: "design-crit",
    title: "Design critique",
    attendees: "Priya, Elena + 2",
    duration: "31 min",
    startedAt: "2026-10-25T14:30:00",
  },
];
