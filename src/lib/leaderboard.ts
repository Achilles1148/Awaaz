import { toViewForBoard } from "./store";
import { OVERDUE_DAYS, type AuthorityStats, type Leaderboard, type OverdueItem } from "./leaderboard-types";
import type { Issue } from "./types";

const HOUR = 3600000;

function firstEvent(issue: Issue, pattern: RegExp): string | null {
  return issue.history.find((h) => pattern.test(h.event))?.at ?? null;
}

export function buildLeaderboard(issues: Issue[]): Leaderboard {
  const byDept = new Map<string, AuthorityStats & { actHours: number[] }>();
  const overdue: OverdueItem[] = [];
  const now = Date.now();

  for (const issue of issues) {
    const view = toViewForBoard(issue);
    const s =
      byDept.get(issue.department) ??
      {
        department: issue.department,
        category: issue.category,
        acted: 0,
        avgHoursToAct: null,
        fastestHours: null,
        verifiedFixed: 0,
        reopened: 0,
        open: 0,
        peopleWaiting: 0,
        overdue: 0,
        oldestOpenDays: 0,
        actHours: [],
      };
    byDept.set(issue.department, s);

    const actedAt = firstEvent(issue, /Officer marked resolved/i);
    if (actedAt) {
      s.acted++;
      s.actHours.push(Math.max(0, (new Date(actedAt).getTime() - new Date(issue.createdAt).getTime()) / HOUR));
    }
    s.reopened += issue.history.filter((h) => /Kaam nahi hua/i.test(h.event)).length;
    if (view.status === "fixed") {
      s.verifiedFixed++;
      continue;
    }

    // Anything not confirmed fixed by residents is still open, including "officer says done, awaiting confirmation".
    const days = Math.floor((now - new Date(issue.createdAt).getTime()) / (24 * HOUR));
    s.open++;
    s.peopleWaiting += view.peopleAffected;
    s.oldestOpenDays = Math.max(s.oldestOpenDays, days);
    if (days > OVERDUE_DAYS) {
      s.overdue++;
      overdue.push({
        id: issue.id,
        summary: issue.summary,
        locationText: issue.locationText,
        department: issue.department,
        category: issue.category,
        days,
        people: view.peopleAffected,
        status: view.status,
      });
    }
  }

  const authorities = [...byDept.values()].map(({ actHours, ...s }) => ({
    ...s,
    avgHoursToAct: actHours.length ? Math.round((actHours.reduce((a, b) => a + b, 0) / actHours.length) * 10) / 10 : null,
    fastestHours: actHours.length ? Math.round(Math.min(...actHours) * 10) / 10 : null,
  }));

  return {
    authorities,
    overdue: overdue.sort((a, b) => b.days - a.days || b.people - a.people),
    totals: {
      authorities: authorities.length,
      open: authorities.reduce((s, a) => s + a.open, 0),
      overdue: overdue.length,
      verifiedFixed: authorities.reduce((s, a) => s + a.verifiedFixed, 0),
      reopened: authorities.reduce((s, a) => s + a.reopened, 0),
    },
  };
}
