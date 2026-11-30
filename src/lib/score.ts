import type { Extracted, ScoreItem } from "./types";

export interface ScoreInput {
  extracted: Extracted;
  transcript: string;
  hasGps: boolean;
  gpsNearIssue: boolean;
  corrections: number;
  similarReports: number;
  /** Number of photos attached. */
  photos: number;
  /** True when a photo was taken recently (its file date is within the last week). */
  photoFresh: boolean;
}

/**
 * Reliability score (0-100): how much we trust that a complaint is genuine.
 * A low score never blocks a complaint; it only means we ask for more proof.
 */
export function reliabilityScore(input: ScoreInput): { score: number; breakdown: ScoreItem[] } {
  const words = input.transcript.trim().split(/\s+/).filter(Boolean).length;
  const breakdown: ScoreItem[] = [
    { label: "Clear location given", points: input.extracted.locationText ? 15 : 0, max: 15 },
    {
      label: input.gpsNearIssue ? "Phone GPS matches the place" : "Phone GPS shared",
      points: input.hasGps ? (input.gpsNearIssue ? 15 : 8) : 0,
      max: 15,
    },
    {
      label: input.photos ? (input.photoFresh ? "Recent photo attached" : "Photo attached (older file)") : "Photo attached",
      points: input.photos ? (input.photoFresh ? 15 : 8) : 0,
      max: 15,
    },
    { label: "Others nearby reported the same", points: Math.min(15, input.similarReports * 5), max: 15 },
    { label: "Answers stayed consistent", points: input.corrections <= 1 ? 10 : 5, max: 10 },
    { label: "Enough detail (what, how long)", points: (words >= 6 ? 6 : 3) + (input.extracted.duration ? 4 : 0), max: 10 },
    { label: "Phone number verified (OTP, coming next)", points: 0, max: 20 },
  ];
  let score = breakdown.reduce((s, b) => s + b.points, 0);
  if (input.extracted.offTopic) {
    breakdown.push({ label: "Looks like spam or abuse", points: -40, max: 0 });
    score -= 40;
  }
  return { score: Math.max(0, Math.min(100, score)), breakdown };
}
