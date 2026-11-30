"use client";

import Icon from "./Icon";

export type MicState = "idle" | "listening" | "thinking" | "speaking";

/** Turmeric to speak, kumkum while recording, indigo while Awaaz thinks or talks back. */
const FILL: Record<MicState, string> = {
  idle: "bg-turmeric text-indigo",
  listening: "bg-kumkum text-rice",
  thinking: "bg-indigo text-rice",
  speaking: "bg-indigo text-rice",
};

export default function MicButton({
  state,
  level,
  onPress,
  label,
  sublabel,
  compact = false,
  onStop,
  stopLabel = "Off",
}: {
  compact?: boolean;
  /** Stops listening or speaking straight away. Shown only while the mic is busy. */
  onStop?: () => void;
  stopLabel?: string;
  state: MicState;
  level: number;
  onPress: () => void;
  label: string;
  sublabel?: string;
}) {
  const ring = state === "listening" ? 1 + level * 0.4 : 1;
  const size = compact ? "h-[76px] w-[76px]" : "h-[152px] w-[152px] sm:h-[176px] sm:w-[176px]";
  const glyph = compact ? "h-9 w-9" : "h-16 w-16 sm:h-[76px] sm:w-[76px]";
  return (
    <div className={`flex items-center ${compact ? "gap-4" : "flex-col gap-5"}`}>
      <div className="relative shrink-0">
        {/* the ring answers your voice: it swells with the microphone level */}
        <span
          aria-hidden
          className={`absolute inset-0 rounded-full border-[3px] transition-transform duration-100 ${state === "listening" ? "border-kumkum" : state === "idle" ? "border-turmeric" : "border-indigo"}`}
          style={{ transform: `scale(${ring * (compact ? 1.14 : 1.12)})` }}
        />
        <button
          type="button"
          onClick={onPress}
          disabled={state === "thinking"}
          aria-label={label}
          className={`relative flex ${size} items-center justify-center rounded-full ${FILL[state]} transition-[transform,background-color] duration-300 ease-out active:scale-95 disabled:cursor-wait ${state === "idle" && !compact ? "mic-breathe" : ""}`}
        >
          {state === "thinking" ? (
            <span className={`${compact ? "h-8 w-8 border-[3px]" : "h-14 w-14 border-[5px]"} animate-spin rounded-full border-rice border-t-transparent`} />
          ) : (
            <Icon name={state === "speaking" ? "speaker" : "mic"} className={glyph} strokeWidth={compact ? 2.2 : 1.8} />
          )}
        </button>
      </div>
      <div className={compact ? "min-w-0 text-left" : "text-center"} aria-live="polite">
        <p className={`font-bold text-indigo ${compact ? "text-[17px] leading-snug" : "text-[20px]"}`}>{label}</p>
        {sublabel && <p className={`text-ink-soft ${compact ? "text-[13px]" : "text-[15px]"}`}>{sublabel}</p>}
        {onStop && (state === "listening" || state === "speaking") && (
          <button
            type="button"
            onClick={onStop}
            className={`mt-2 inline-flex items-center gap-1.5 rounded-full border-2 border-kumkum bg-paper px-3.5 py-1.5 text-[15px] font-bold text-kumkum hover:bg-kumkum-soft`}
          >
            <Icon name="stop" className="h-4 w-4" strokeWidth={2.4} />
            {stopLabel}
          </button>
        )}
      </div>
    </div>
  );
}
