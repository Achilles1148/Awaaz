import type { Category, IssueStatus } from "./types";

/** Unresolved for longer than this many days counts as overdue. */
export const OVERDUE_DAYS = 15;

export interface AuthorityStats {
  department: string;
  category: Category;
  /** Problems where an officer has acted (marked resolved at least once). */
  acted: number;
  /** Average hours from the first complaint to the officer's first action. */
  avgHoursToAct: number | null;
  /** Fastest single action, in hours. */
  fastestHours: number | null;
  /** Fixes that residents confirmed ("Haan, kaam ho gaya"). */
  verifiedFixed: number;
  /** Times residents said "Kaam nahi hua" after the officer marked a problem resolved. */
  reopened: number;
  open: number;
  peopleWaiting: number;
  overdue: number;
  oldestOpenDays: number;
}

export interface OverdueItem {
  id: string;
  summary: string;
  locationText: string;
  department: string;
  category: Category;
  days: number;
  people: number;
  status: IssueStatus;
}

export interface Leaderboard {
  authorities: AuthorityStats[];
  overdue: OverdueItem[];
  totals: { authorities: number; open: number; overdue: number; verifiedFixed: number; reopened: number };
}

