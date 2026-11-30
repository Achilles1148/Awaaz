import type { IssueStatus } from "./types";

/** Status colours carry meaning: kumkum open, turmeric escalated, indigo waiting on residents, leaf fixed. */
export const STATUS: Record<IssueStatus, { label: string; hindi: string; color: string; badge: string; text: string }> = {
  open: { label: "Open", hindi: "खुली", color: "#b42f1c", badge: "bg-kumkum-soft text-kumkum", text: "text-kumkum" },
  escalated: { label: "Escalated", hindi: "ऊपर भेजी गई", color: "#e9a21a", badge: "bg-turmeric-soft text-turmeric-ink", text: "text-turmeric-ink" },
  resolved_pending: { label: "Awaiting resident confirmation", hindi: "पुष्टि बाकी", color: "#22306e", badge: "bg-indigo-soft text-indigo", text: "text-indigo" },
  fixed: { label: "Verified fixed", hindi: "ठीक हो गया", color: "#2f7a4b", badge: "bg-leaf-soft text-leaf", text: "text-leaf" },
};
