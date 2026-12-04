// ==========================================
// Contact Types & Mock Data
// ==========================================
export interface Contact {
  id: string;
  name: string;
  role: string;
  email: string;
  online: boolean;
  initials: string;
  color: string;
  timeZone: string;
}

export const initialContacts: Contact[] = [
  {
    id: "1",
    name: "Sarah Chen",
    role: "Product Lead",
    email: "sarah.c@meetsphere.io",
    online: true,
    initials: "SC",
    color: "linear-gradient(135deg, #2563EB, #3B82F6)",
    timeZone: "America/Los_Angeles",
  },
  {
    id: "2",
    name: "Marcus Lee",
    role: "Engineering Manager",
    email: "marcus.l@meetsphere.io",
    online: true,
    initials: "ML",
    color: "linear-gradient(135deg, #F59E0B, #D97706)",
    timeZone: "America/New_York",
  },
  {
    id: "3",
    name: "Priya Patel",
    role: "Lead Designer",
    email: "priya.p@meetsphere.io",
    online: false,
    initials: "PP",
    color: "linear-gradient(135deg, #EC4899, #DB2777)",
    timeZone: "Europe/London",
  },
  {
    id: "4",
    name: "Tom Becker",
    role: "VP of Enterprise Sales",
    email: "tom.b@meetsphere.io",
    online: false,
    initials: "TB",
    color: "linear-gradient(135deg, #10B981, #059669)",
    timeZone: "America/Chicago",
  },
  {
    id: "5",
    name: "Elena Rostova",
    role: "Senior Cloud Architect",
    email: "elena.r@meetsphere.io",
    online: true,
    initials: "ER",
    color: "linear-gradient(135deg, #8B5CF6, #7C3AED)",
    timeZone: "Europe/Moscow",
  },
];
