import type { Contact } from "../data/contacts";

export type { Contact };

export type NavId =
  | "home"
  | "schedule"
  | "meetings"
  | "contacts"
  | "library"
  | "support"
  | "insights"
  | "spaces"
  | "notes"
  | "settings";

export type RoomMode = "create" | "join";

export interface DeviceStatus {
  camera: boolean;
  microphone: boolean;
  speaker: boolean;
}

export interface Meeting {
  id: string;
  title: string;
  time: string;
  duration: string;
  host: string;
  category: string;
  participants: number;
  color: string;
  link: string;
  startsAt?: string;
  invitees?: string[];
}

export interface RecentCall {
  id: string;
  roomId: string;
  title: string;
  attendees: string;
  duration: string;
  startedAt: string;
}

export interface Asset {
  id: string;
  name: string;
  type: "recording" | "transcript" | "file";
  date: string;
  size: string;
  detail: string;
}
