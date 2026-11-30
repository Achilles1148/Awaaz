export type Category =
  | "water"
  | "electricity"
  | "roads"
  | "sanitation"
  | "ration"
  | "pension"
  | "health"
  | "other";

export type Lang = "hi" | "en" | "mr" | "ta" | "bn" | "te" | "gu" | "kn" | "ml" | "pa";

/** What we understood from what the citizen said. */
export interface Extracted {
  summary: string;
  category: Category;
  locationText: string;
  duration: string;
  urgency: number; // 1 to 5
  department: string;
  language: Lang;
  /** Fields we still need to ask about, in the order we should ask. */
  missing: ("issue" | "location")[];
  /** True when the input looks like spam, abuse or not a civic problem. */
  offTopic: boolean;
  /** Optional replies written by the AI model in the user's own language. */
  question?: string;
  readback?: string;
}

export type IssueStatus = "open" | "escalated" | "resolved_pending" | "fixed";

export interface ScoreItem {
  label: string;
  points: number;
  max: number;
}

export interface Report {
  id: string;
  code: string;
  kind: "voice" | "metoo" | "imported";
  transcript: string;
  language: Lang;
  hasGps: boolean;
  corrections: number;
  score: number;
  breakdown: ScoreItem[];
  createdAt: string;
  /** Photos the citizen attached, as /api/media/... links. */
  photos?: string[];
  /** The citizen's own voice recording, as an /api/media/... link. */
  audio?: string;
  /** Set when this complaint came from another system (for example BBMP Sahaaya) rather than Awaaz. */
  source?: ReportSource;
}

export interface ReportSource {
  id: string;
  name: string;
  /** The complaint's ID in the other system, so it is never imported twice. */
  externalId: string;
  /** How it reached that system: helpline, app, WhatsApp, social media… */
  channel: string;
  status: string;
  subCategory: string;
  ward: string;
}

export interface HistoryEvent {
  at: string;
  event: string;
}

export interface Issue {
  id: string;
  code: string;
  category: Category;
  summary: string;
  locationText: string;
  duration: string;
  department: string;
  urgency: number;
  lat: number;
  lng: number;
  status: IssueStatus;
  reports: Report[];
  history: HistoryEvent[];
  createdAt: string;
  updatedAt: string;
  /** Groups complaints from outside sources: same source, ward and problem type. */
  mergeKey?: string;
  ward?: string;
}

/** Issue plus values worked out when it is read. */
export interface IssueView extends Issue {
  peopleAffected: number;
  reliability: number;
  priority: number;
  ageDays: number;
  formalComplaint: string;
  escalationPost: string | null;
  /** The most recent photo anyone attached, shown on cards. */
  coverPhoto: string | null;
  photoCount: number;
  voiceCount: number;
  /** How many reports came from Awaaz itself and how many from each outside source. */
  awaazCount: number;
  sourceCounts: Record<string, number>;
  /** Total reports; the list view may carry only the newest few in `reports`. */
  reportCount: number;
}

export interface AppConfig {
  stt: "sarvam" | "browser";
  tts: "sarvam" | "browser";
  understanding: "gemini" | "rules";
  missingKeys: string[];
}
