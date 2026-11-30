"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { classifyAnswer, phrases } from "@/lib/phrases";
import type { AppConfig, Extracted, IssueView, Lang, Report } from "@/lib/types";
import { en as EN, ui, type UiStrings } from "@/lib/ui";
import { uploadVoice, type UploadedPhoto } from "@/lib/upload";
import { browserSttSupported, getGps, listen, speak, stopSpeaking, type ListenHandle } from "@/lib/voice";
import Icon, { CategoryIcon, type IconName } from "./Icon";
import { JourneyKolam, PeopleDots } from "./Kolam";
import MicButton, { type MicState } from "./MicButton";
import MyReports, { rememberReport } from "./MyReports";
import PhotoPicker from "./PhotoPicker";
import ScoreCard from "./ScoreCard";

type Phase = "complaint" | "followup" | "confirm" | "whatwrong" | "merge" | "done";
type MatchScores = { keyword: number; meaning: number; combined: number; mode: "embeddings" | "concepts" };
type Match = { issue: IssueView; distance: number; scores?: MatchScores | null };
type Message = { from: "user" | "app"; text: string };
type SubmitResult = { issue: IssueView; report: Report; merged: boolean };

const MAX_FOLLOWUPS = 3;

interface ConvState {
  phase: Phase;
  extracted: Extracted | null;
  expecting?: "issue" | "location";
  followups: number;
  corrections: number;
  failures: number;
  lang: Lang;
  langSetting: Lang | "auto";
  /** An open issue that looks like the same problem, offered for merging. */
  match: Match | null;
  photos: UploadedPhoto[];
}

const INITIAL = {
  phase: "complaint" as Phase,
  extracted: null,
  expecting: undefined,
  followups: 0,
  corrections: 0,
  failures: 0,
  match: null,
  photos: [] as UploadedPhoto[],
};
const LANG_KEY = "awaaz-lang";
const VOICE_KEY = "awaaz-voice";

export const LANG_OPTIONS: { value: Lang | "auto"; label: string }[] = [
  { value: "auto", label: "Auto · अपने आप" },
  { value: "hi", label: "हिन्दी / Hinglish" },
  { value: "en", label: "English" },
  { value: "mr", label: "मराठी" },
  { value: "ta", label: "தமிழ்" },
  { value: "bn", label: "বাংলা" },
  { value: "te", label: "తెలుగు" },
  { value: "gu", label: "ગુજરાતી" },
  { value: "kn", label: "ಕನ್ನಡ" },
  { value: "ml", label: "മലയാളം" },
  { value: "pa", label: "ਪੰਜਾਬੀ" },
];

function guessDeviceLang(): Lang {
  const nav = typeof navigator !== "undefined" ? navigator.language.slice(0, 2) : "hi";
  return (["hi", "mr", "ta", "bn", "te", "gu", "kn", "ml", "pa"].includes(nav) ? nav : "hi") as Lang;
}

export default function Conversation() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  // Conversation state lives in a ref so voice callbacks always read the latest values.
  const conv = useRef<ConvState>({ ...INITIAL, langSetting: "auto", lang: "hi" });
  const [, rerender] = useState(0);
  const update = (patch: Partial<ConvState>) => {
    Object.assign(conv.current, patch);
    rerender((n) => n + 1);
  };
  const { phase, extracted, lang, langSetting, match, photos } = conv.current;
  const [mic, setMic] = useState<MicState>("idle");
  const [level, setLevel] = useState(0);
  const [hint, setHint] = useState<string>();
  const [interim, setInterim] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [showTyping, setShowTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sttBroken, setSttBroken] = useState(false);
  /** When off, Awaaz shows its replies as text but does not speak them. */
  const [voiceOn, setVoiceOn] = useState(true);
  const voiceOnRef = useRef(true);

  const handle = useRef<ListenHandle | null>(null);
  const transcripts = useRef<string[]>([]);
  /** The person's own voice clips from this conversation; the first one is the complaint itself. */
  const voiceClips = useRef<Blob[]>([]);
  const gpsPromise = useRef<Promise<{ lat: number; lng: number } | null> | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((c: AppConfig) => setConfig(c))
      .catch(() => setConfig({ stt: "browser", tts: "browser", understanding: "rules", missingKeys: [] }));
    const saved = (typeof localStorage !== "undefined" && localStorage.getItem(LANG_KEY)) as Lang | "auto" | null;
    const setting = saved || "auto";
    try {
      const v = localStorage.getItem(VOICE_KEY) !== "off";
      voiceOnRef.current = v;
      setVoiceOn(v);
    } catch {
      // ignore
    }
    update({ langSetting: setting, lang: setting === "auto" ? guessDeviceLang() : setting });
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, interim, phase]);

  const effectiveConfig: AppConfig | null = config && sttBroken ? { ...config, stt: "browser" } : config;
  const canListen = !!effectiveConfig && (effectiveConfig.stt === "sarvam" || browserSttSupported());

  // ---------- talking ----------

  /**
   * Shows (and, if voice is on, speaks) a reply. Awaaz never starts listening by itself:
   * the person taps the mic when they are ready, so it cannot get stuck talking to itself.
   */
  async function say(text: string, speakLang: Lang, expectsAnswer: boolean) {
    setMessages((m) => [...m, { from: "app", text }]);
    if (effectiveConfig && voiceOnRef.current) {
      setMic("speaking");
      await speak(effectiveConfig, text, speakLang);
    }
    setMic((m) => (m === "speaking" ? "idle" : m));
    if (expectsAnswer) setHint(ui(speakLang).tapToAnswer);
  }

  /** The Off button: stop speaking and listening at once, and ignore anything half-heard. */
  function turnOff() {
    stopSpeaking();
    handle.current?.cancel();
    handle.current = null;
    setLevel(0);
    setInterim("");
    setMic("idle");
    setHint(ui(conv.current.lang).stopped);
  }

  function toggleVoice() {
    const next = !voiceOnRef.current;
    voiceOnRef.current = next;
    setVoiceOn(next);
    if (!next) {
      stopSpeaking();
      setMic((m) => (m === "speaking" ? "idle" : m));
    }
    try {
      localStorage.setItem(VOICE_KEY, next ? "on" : "off");
    } catch {
      // ignore
    }
  }

  function startListening(listenLang: Lang = conv.current.lang) {
    if (!effectiveConfig) return;
    stopSpeaking();
    setHint(undefined);
    setInterim("");
    setMic("listening");
    const h = listen(effectiveConfig, { lang: listenLang, onInterim: setInterim, onLevel: setLevel });
    handle.current = h;
    h.result
      .then(({ transcript, language, audio, cancelled }) => {
        if (handle.current !== h) return; // a newer listen or the Off button replaced this one
        handle.current = null;
        setLevel(0);
        setInterim("");
        if (cancelled) return setMic("idle");
        if (audio && transcript.trim()) voiceClips.current.push(audio);
        if (language && conv.current.langSetting === "auto") update({ lang: language });
        handleUtterance(transcript);
      })
      .catch((err: Error) => {
        setLevel(0);
        setMic("idle");
        if (err.message === "stt_failed") {
          // Server speech service failed; quietly switch to the browser's recogniser.
          setSttBroken(true);
          setHint("Tap the mic again");
        } else if (err.message === "not-allowed" || err.message === "service-not-allowed") {
          setHint("Microphone blocked. Allow it in your browser settings, or type below.");
          setShowTyping(true);
        } else {
          setHint("Tap the mic to answer");
        }
      });
  }

  function onMicPress() {
    if (mic === "listening") return handle.current?.stop();
    if (mic === "speaking") {
      stopSpeaking();
      setMic("idle");
      if (conv.current.phase === "done") return resetConversation(true);
      return startListening();
    }
    if (conv.current.phase === "done") return resetConversation(true);
    if (messages.length === 0 && conv.current.phase === "complaint") {
      // First tap: a short greeting, then listen. The tap also unlocks audio on iPhone.
      const l = conv.current.lang;
      return say(phrases(l).greeting, l, false).then(() => startListening(l));
    }
    startListening();
  }

  // ---------- understanding ----------

  async function callUnderstand(text: string, stage: "initial" | "followup" | "correction"): Promise<Extracted> {
    const res = await fetch("/api/understand", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, stage, expecting: conv.current.expecting, previous: conv.current.extracted }),
    });
    return (await res.json()) as Extracted;
  }

  async function handleUtterance(raw: string) {
    const text = raw.trim();
    const { phase, lang } = conv.current;
    // Once filed, anything the mic hears (often the app's own voice) is not a new answer.
    if (phase === "done") {
      setMic("idle");
      return;
    }
    if (!text) {
      // Heard nothing or only noise: say nothing, just show a quiet hint and wait for a tap.
      const fails = conv.current.failures + 1;
      update({ failures: fails });
      setMic("idle");
      if (fails >= 2) setShowTyping(true);
      setHint(ui(lang).heardNothing);
      return;
    }
    update({ failures: 0 });
    setMessages((m) => [...m, { from: "user", text }]);
    setMic("thinking");

    try {
      if (phase === "merge") {
        const answer = classifyAnswer(text);
        const target = conv.current.match;
        if (answer.kind === "yes" && target) return submit(target.issue.id);
        if (answer.kind === "no") return submit("new");
        setMic("idle");
        return say(phrases(lang).mergeYesNo, lang, true);
      }
      if (phase === "confirm") {
        const answer = classifyAnswer(text);
        if (answer.kind === "yes") return checkForSameProblem();
        if (answer.kind === "no") {
          update({ phase: "whatwrong" });
          setMic("idle");
          return say(phrases(lang).whatIsWrong, lang, true);
        }
        transcripts.current.push(answer.text);
        update({ corrections: conv.current.corrections + 1 });
        return next(await callUnderstand(answer.text, "correction"));
      }
      transcripts.current.push(text);
      if (phase === "whatwrong") {
        update({ corrections: conv.current.corrections + 1 });
        return next(await callUnderstand(text, "correction"));
      }
      return next(await callUnderstand(text, phase === "followup" ? "followup" : "initial"));
    } catch {
      setMic("idle");
      setHint("Something went wrong. Tap to try again.");
    }
  }

  function next(e: Extracted) {
    const { langSetting, followups } = conv.current;
    const replyLang = langSetting === "auto" ? e.language : langSetting;
    update({ lang: replyLang });
    setMic("idle");
    const p = phrases(replyLang);

    if (e.offTopic) {
      update({ extracted: null, phase: "complaint" });
      transcripts.current = [];
      return say(p.offTopic, replyLang, false);
    }
    update({ extracted: e });
    if (e.missing.length && followups < MAX_FOLLOWUPS) {
      const field = e.missing[0];
      update({ expecting: field, followups: followups + 1, phase: "followup" });
      return say(e.question || (field === "location" ? p.askLocation : p.askIssue), replyLang, true);
    }
    update({ expecting: undefined, phase: "confirm" });
    gpsPromise.current = getGps();
    return say(e.readback || p.readback(e), replyLang, true);
  }

  /** Before filing, look for the same problem already open nearby and ask whether to join it. */
  async function checkForSameProblem() {
    const { extracted, lang } = conv.current;
    if (!extracted) return;
    setMic("thinking");
    const gps = await (gpsPromise.current ?? Promise.resolve(null));
    try {
      const res = await fetch("/api/issues/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extracted, gps }),
      });
      const found = (await res.json()) as { issue: IssueView | null; distance: number | null; scores: MatchScores | null };
      if (found.issue) {
        update({ phase: "merge", match: { issue: found.issue, distance: found.distance ?? 0, scores: found.scores } });
        setMic("idle");
        return say(phrases(lang).askMerge(found.issue.peopleAffected, found.issue.locationText), lang, true);
      }
    } catch {
      // If the check fails, still file the complaint as its own.
    }
    return submit("new");
  }

  /** Files the complaint: into an existing issue the person agreed to join, or as a new one. */
  async function submit(mergeInto: string) {
    const { extracted, corrections, lang, photos } = conv.current;
    if (!extracted) return;
    setMic("thinking");
    const gps = await (gpsPromise.current ?? Promise.resolve(null));
    const audio = await uploadVoice(voiceClips.current[0]);
    const res = await fetch("/api/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        extracted,
        transcript: transcripts.current.join(" · "),
        gps,
        corrections,
        photos: photos.map((p) => p.url),
        photoFresh: photos.some((p) => p.fresh),
        audio,
        mergeInto,
      }),
    });
    const data = (await res.json()) as SubmitResult;
    setResult(data);
    rememberReport(data.report.code);
    setRefreshKey((k) => k + 1);
    update({ phase: "done" });
    setMic("idle");
    const p = phrases(lang);
    const addedProof = data.merged && (photos.length > 0 || !!audio);
    const text =
      (data.merged ? `${p.merged(data.issue.peopleAffected)} ` : "") +
      (addedProof ? `${p.trailAdded} ` : "") +
      p.submitted(data.report.code);
    say(text, lang, false);
  }

  function resetConversation(greetAgain = false) {
    stopSpeaking();
    handle.current?.stop();
    setMessages([]);
    setResult(null);
    update({ ...INITIAL });
    setMic("idle");
    setHint(undefined);
    transcripts.current = [];
    voiceClips.current = [];
    if (greetAgain) {
      const l = conv.current.lang;
      say(phrases(l).greeting, l, false).then(() => startListening(l));
    }
  }

  function submitTyped(e: React.FormEvent) {
    e.preventDefault();
    if (!typed.trim()) return;
    const t = typed;
    setTyped("");
    if (messages.length === 0) setMessages([{ from: "app", text: phrases(conv.current.lang).greeting }]);
    handleUtterance(t);
  }

  function changeLang(value: Lang | "auto") {
    update({ langSetting: value, lang: value === "auto" ? guessDeviceLang() : value });
    try {
      localStorage.setItem(LANG_KEY, value);
    } catch {
      // ignore
    }
  }

  // ---------- screen ----------

  const t = ui(lang);
  const bilingual = t !== EN;
  // Where this complaint is on its journey: speaking, checking, then registered and sent on.
  const step = phase === "done" ? 3 : phase === "confirm" || phase === "whatwrong" || phase === "merge" ? 1 : 0;
  const micLabel: Record<MicState, [string, string]> = {
    idle: phase === "done" ? [t.another, EN.another] : [t.tap, EN.tap],
    listening: [t.listening, EN.listening],
    thinking: [t.thinking, EN.thinking],
    speaking: [t.speaking, EN.speaking],
  };
  const [label, labelEn] = hint ? [hint, ""] : micLabel[mic];
  const started = messages.length > 0;

  const typingForm =
    (showTyping || (config && !canListen)) && phase !== "done" ? (
      <form onSubmit={submitTyped} className="mt-4 flex w-full gap-2">
        <label htmlFor="typed" className="sr-only">
          {t.typePlaceholder}
        </label>
        <input
          id="typed"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={t.typePlaceholder}
          className="min-w-0 flex-1 rounded-lg border-2 border-rule bg-paper px-3 py-3 text-[17px] placeholder:text-ink-faint focus:border-oxide focus:outline-none"
        />
        <button type="submit" className="rounded-lg bg-oxide px-5 text-[17px] font-bold text-rice hover:bg-oxide-deep">
          {t.send}
        </button>
      </form>
    ) : (
      phase !== "done" && (
        <button
          type="button"
          onClick={() => setShowTyping(true)}
          className={`flex items-center gap-1.5 text-[15px] font-medium text-ink-soft underline decoration-rule hover:text-oxide ${started ? "mt-3" : "mx-auto mt-3 sm:mt-6"}`}
        >
          <Icon name="keyboard" className="h-4 w-4" />
          {t.typeInstead}
        </button>
      )
    );

  const cantListen = config && !canListen && (
    <p className="rounded-lg bg-turmeric-soft p-3 text-center text-[15px] text-turmeric-ink">
      This browser can’t listen. Please use Chrome or Safari, or type your complaint below.
    </p>
  );

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
      {/* the journey band continues the red-oxide header */}
      <section className="bg-oxide pb-4 text-rice">
        <div className="mx-auto max-w-lg px-4">
          <div className="flex items-center justify-between gap-3 border-t border-rice/15 pt-3">
            <label className="flex items-center gap-1.5 rounded-full border-[1.5px] border-rice/70 py-1 pr-2 pl-2.5 text-[15px] font-semibold focus-within:border-turmeric">
              <Icon name="globe" className="h-4 w-4" />
              <span className="sr-only">Language</span>
              <select
                value={langSetting}
                onChange={(e) => changeLang(e.target.value as Lang | "auto")}
                className="cursor-pointer appearance-none bg-transparent pr-1 focus:outline-none [&>option]:text-ink"
              >
                {LANG_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <Icon name="chevron" className="h-3.5 w-3.5" />
            </label>
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={voiceOn}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] py-1 pr-3 pl-2.5 text-[15px] font-semibold ${voiceOn ? "border-rice/70" : "border-turmeric bg-turmeric text-indigo"}`}
            >
              <Icon name={voiceOn ? "speaker" : "mute"} className="h-4 w-4" />
              {voiceOn ? t.voiceOn : t.voiceOff}
            </button>
            <span className="hidden truncate text-right text-[12px] leading-tight text-rice/90 sm:block" title={config && config.missingKeys.length ? `Key not set: ${config.missingKeys.join(", ")}` : undefined}>
              Demo data · Bengaluru
              {config && <span className="block text-rice/85">{config.missingKeys.length > 0 ? "Browser voice" : "Indian-language AI voice on"}</span>}
            </span>
          </div>
          <JourneyKolam
            className="mt-4"
            step={step}
            onDark
            title={`Step ${step + 1} of 5: ${EN.steps[step]}`}
            labels={t.steps.map((main, i) => ({ main, sub: bilingual ? EN.steps[i] : undefined }))}
          />
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-4">
        {!started ? (
          <>
            <div className="pt-6 text-center sm:pt-8">
              <h1 className="text-[38px] leading-[1.05] font-extrabold tracking-tight text-balance text-ink">{t.prompt}</h1>
              <p className="mx-auto mt-3 max-w-sm text-[17px] text-ink-soft">{t.sub}</p>
              {bilingual && <p className="mt-1 text-[14px] text-ink-faint">{EN.sub}</p>}
            </div>
            <div className="mt-7 flex flex-col items-center sm:mt-9">
              {config && canListen ? <MicButton state={mic} level={level} onPress={onMicPress} label={label} sublabel={bilingual ? labelEn : undefined} onStop={turnOff} stopLabel={t.off} /> : cantListen}
              <p className="mt-4 max-w-xs text-center text-[15px] text-balance text-ink-soft sm:mt-6">{t.example}</p>
              {typingForm}
            </div>
            <MyReports config={config} lang={lang} refreshKey={refreshKey} />
          </>
        ) : (
          <>
            <div className="flex-1 space-y-3 pt-5 pb-4" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                  <p
                    className={`max-w-[86%] rounded-xl px-4 py-3 text-[17px] leading-snug ${
                      m.from === "user" ? "rounded-br-sm border border-rule bg-paper text-ink" : "rounded-bl-sm bg-indigo text-rice"
                    }`}
                  >
                    {m.text}
                  </p>
                </div>
              ))}
              {interim && (
                <div className="flex justify-end">
                  <p className="max-w-[86%] rounded-xl rounded-br-sm border-2 border-dashed border-kumkum/50 px-4 py-3 text-[17px] text-ink-soft">{interim}</p>
                </div>
              )}

              {phase === "confirm" && extracted && (
                <section className="rounded-xl border-2 border-oxide bg-paper p-4" aria-labelledby="check-title">
                  <h2 id="check-title" className="text-[26px] leading-tight font-extrabold text-ink">
                    {t.confirmTitle}
                  </h2>
                  {bilingual && <p className="text-[14px] text-ink-faint">{EN.confirmTitle}</p>}
                  <dl className="mt-3 divide-y divide-rule/70">
                    <CheckRow icon={extracted.category} category label={t.fProblem} value={extracted.summary} />
                    <CheckRow icon="pin" label={t.fWhere} value={extracted.locationText || "—"} />
                    <CheckRow icon="clock" label={t.fHowLong} value={extracted.duration || "—"} />
                    <CheckRow icon="office" label={t.fGoesTo} value={extracted.department} />
                    <div className="flex items-center gap-3 py-2.5">
                      <dt className="w-24 shrink-0 text-[13px] font-semibold text-ink-faint">{t.fUrgency}</dt>
                      <dd className="flex gap-1.5" aria-label={`${extracted.urgency} of 5`}>
                        {Array.from({ length: 5 }, (_, i) => (
                          <span key={i} className={`h-3 w-3 rounded-full ${i < extracted.urgency ? "bg-kumkum" : "bg-lime-sunk"}`} />
                        ))}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 border-t border-rule/70 pt-3">
                    <PhotoPicker photos={photos} onChange={(next) => update({ photos: next })} t={t} />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleUtterance("haan")}
                      className="flex h-14 items-center justify-center gap-2 rounded-lg bg-oxide text-[18px] font-bold text-rice hover:bg-oxide-deep"
                    >
                      <Icon name="check" className="h-6 w-6" strokeWidth={2.6} />
                      {t.yes}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUtterance("nahi")}
                      className="flex h-14 items-center justify-center gap-2 rounded-lg border-2 border-oxide text-[18px] font-bold text-oxide hover:bg-oxide/5"
                    >
                      <Icon name="cross" className="h-5 w-5" strokeWidth={2.6} />
                      {t.no}
                    </button>
                  </div>
                  <p className="mt-2.5 text-center text-[14px] text-ink-soft">{t.orSay}</p>
                </section>
              )}

              {phase === "merge" && match && (
                <MergeCard match={match} photos={photos.length} t={t} bilingual={bilingual} onAnswer={(yes) => handleUtterance(yes ? "haan" : "nahi")} />
              )}

              {phase === "done" && result && (
                <section className="overflow-hidden rounded-xl border border-rule bg-paper" aria-labelledby="done-title">
                  <h2 id="done-title" className="flex items-center gap-2 bg-oxide px-4 py-3 text-[18px] font-bold text-rice">
                    <Icon name="check" className="h-6 w-6" strokeWidth={2.6} />
                    {t.registered}
                    {bilingual && <span className="font-medium opacity-85">· {EN.registered}</span>}
                  </h2>
                  <div className="p-4">
                    <p className="text-[13px] font-semibold text-ink-faint">
                      {t.complaintNumber}
                      {bilingual && ` · ${EN.complaintNumber}`}
                    </p>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <p className="display-num text-[56px] leading-[0.95] text-ink">{result.report.code}</p>
                      <button
                        type="button"
                        onClick={() => effectiveConfig && speak(effectiveConfig, phrases(lang).submitted(result.report.code), lang)}
                        className="mb-1 flex items-center gap-1.5 rounded-full border-2 border-indigo px-3 py-1.5 text-[15px] font-bold text-indigo hover:bg-indigo-soft"
                      >
                        <Icon name="speaker" className="h-4 w-4" />
                        {t.listenNumber}
                      </button>
                    </div>

                    <div className="mt-5 border-t border-rule pt-4">
                      <div className="flex items-baseline gap-2">
                        <span className="display-num text-[40px] leading-none text-oxide">{result.issue.peopleAffected}</span>
                        <span className="text-[17px] font-semibold text-ink">{result.merged ? t.peopleWithYou : t.firstHere}</span>
                      </div>
                      <p className="text-[14px] text-ink-soft">
                        {(result.merged ? t.joined : t.firstReport).replace("{n}", String(result.issue.peopleAffected - 1))}
                        {bilingual && (
                          <span className="block text-ink-faint">{(result.merged ? EN.joined : EN.firstReport).replace("{n}", String(result.issue.peopleAffected - 1))}</span>
                        )}
                      </p>
                      <PeopleDots count={result.issue.peopleAffected} you className="mt-2.5" />
                      {result.merged && (result.report.photos?.length || result.report.audio) ? (
                        <p className="mt-3 flex items-start gap-2 rounded-md bg-leaf-soft px-3 py-2 text-[15px] font-semibold text-leaf">
                          <Icon name="merge" className="mt-0.5 h-5 w-5 shrink-0" />
                          {t.addedToTrail}
                        </p>
                      ) : null}
                      <Link
                        href={`/issue/${result.issue.id}`}
                        className="mt-3 inline-flex items-center gap-1.5 text-[16px] font-bold text-indigo underline decoration-indigo/40 hover:decoration-indigo"
                      >
                        {t.viewTrail}
                        {bilingual && <span className="font-medium text-ink-soft">· {EN.viewTrail}</span>}
                        <Icon name="arrow" className="h-4 w-4" />
                      </Link>
                    </div>

                    <ul className="mt-5 space-y-2.5 border-t border-rule pt-4 text-[15px]">
                      <li className="flex gap-2.5">
                        <Icon name="office" className="mt-0.5 h-5 w-5 shrink-0 text-oxide" />
                        <span>
                          {t.sentTo} <b className="font-semibold">{result.issue.department}</b>
                        </span>
                      </li>
                      <li className="flex gap-2.5 text-ink-soft">
                        <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-indigo" />
                        <span>
                          {t.privacy}
                          {bilingual && <span className="block text-[13px] text-ink-faint">{EN.privacy}</span>}
                        </span>
                      </li>
                    </ul>

                    <div className="mt-5">
                      <ScoreCard score={result.report.score} breakdown={result.report.breakdown} />
                    </div>

                    <details className="group mt-4 border-t border-rule pt-3 text-[15px]">
                      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-ink">
                        <Icon name="doc" className="h-5 w-5 text-oxide" />
                        {t.formal}
                        <Icon name="chevron" className="ml-auto h-4 w-4 transition-transform group-open:rotate-180" />
                      </summary>
                      <pre className="mt-2 rounded-md bg-lime p-3 font-sans text-[14px] whitespace-pre-wrap text-ink-soft">{result.issue.formalComplaint}</pre>
                    </details>
                  </div>
                  <Link
                    href={`/map?focus=${result.issue.id}`}
                    className="flex items-center justify-center gap-2 bg-oxide py-3.5 text-[17px] font-bold text-rice hover:bg-oxide-deep"
                  >
                    <Icon name="map" className="h-5 w-5" />
                    {t.seeOnMap}
                    {bilingual && ` · ${EN.seeOnMap}`}
                    <Icon name="arrow" className="h-5 w-5" />
                  </Link>
                </section>
              )}
              <div ref={bottom} className="scroll-mb-40" />
            </div>

            <div className="sticky bottom-0 -mx-4 border-t-2 border-oxide bg-lime px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {config && canListen ? <MicButton compact state={mic} level={level} onPress={onMicPress} label={label} sublabel={bilingual ? labelEn : undefined} onStop={turnOff} stopLabel={t.off} /> : cantListen}
              {typingForm}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CheckRow({ icon, label, value, category = false }: { icon: IconName; label: string; value: string; category?: boolean }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <dt className="flex w-24 shrink-0 items-center gap-1.5 pt-0.5 text-[13px] font-semibold text-ink-faint">
        {category ? <CategoryIcon category={icon as Extracted["category"]} className="h-4 w-4 text-oxide" /> : <Icon name={icon} className="h-4 w-4 text-oxide" />}
        {label}
      </dt>
      <dd className="text-[17px] leading-snug font-semibold text-ink">{value}</dd>
    </div>
  );
}

function MergeCard({
  match,
  photos,
  t,
  bilingual,
  onAnswer,
}: {
  match: Match;
  photos: number;
  t: UiStrings;
  bilingual: boolean;
  onAnswer: (yes: boolean) => void;
}) {
  const { issue, distance, scores } = match;
  const lastVoice = [...issue.reports].reverse().find((r) => r.transcript);
  return (
    <section className="overflow-hidden rounded-xl border-2 border-indigo bg-paper" aria-labelledby="merge-title">
      <div className="flex items-center gap-2 bg-indigo px-4 py-3 text-rice">
        <Icon name="merge" className="h-6 w-6 shrink-0" />
        <h2 id="merge-title" className="text-[19px] leading-tight font-bold">
          {t.mergeTitle}
          {bilingual && <span className="block text-[13px] font-medium opacity-85">{EN.mergeTitle}</span>}
        </h2>
      </div>
      <div className="flex gap-3 p-4">
        {issue.coverPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={issue.coverPhoto} alt="" className="h-24 w-24 shrink-0 rounded-lg border border-rule object-cover" />
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-lime-sunk">
            <CategoryIcon category={issue.category} className="h-10 w-10 text-oxide" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[17px] leading-snug font-bold text-ink">{issue.summary}</p>
          <p className="mt-0.5 text-[14px] text-ink-soft">
            {issue.locationText}
            {distance > 0 && distance < 5000 ? ` · ${distance < 1000 ? `${distance} m` : `${(distance / 1000).toFixed(1)} km`}` : ""}
          </p>
          <p className="mt-1.5 flex items-baseline gap-1.5">
            <span className="display-num text-[30px] leading-none text-oxide">{issue.peopleAffected}</span>
            <span className="text-[14px] font-semibold text-ink-soft">{t.people}</span>
            {issue.photoCount > 0 && (
              <span className="ml-2 flex items-center gap-1 text-[13px] text-ink-faint">
                <Icon name="camera" className="h-4 w-4" /> {issue.photoCount}
              </span>
            )}
          </p>
        </div>
      </div>
      {lastVoice && (
        <p className="mx-4 mb-3 rounded-md bg-lime px-3 py-2 text-[15px] text-ink-soft">
          <span className="block text-[12px] font-semibold text-ink-faint">{t.lastSaid}</span>“{lastVoice.transcript}”
        </p>
      )}
      {Object.keys(issue.sourceCounts).length > 0 && (
        <p className="mx-4 mb-3 rounded-md bg-leaf-soft px-3 py-2 text-[14px] text-leaf">
          {Object.entries(issue.sourceCounts)
            .map(([name, n]) => `${n} complaint${n > 1 ? "s" : ""} on ${name}`)
            .join(" · ")}
          {issue.ward ? ` · ${issue.ward} ward` : ""}
        </p>
      )}
      {scores && (
        <p className="mx-4 mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft" title="Hybrid search: BM25 keywords + meaning">
          <span className="rounded-full bg-indigo px-2 py-0.5 font-bold text-rice">{Math.round(scores.combined * 100)}% match</span>
          <span>words {Math.round(scores.keyword * 100)}%</span>
          <span>
            meaning {Math.round(scores.meaning * 100)}% ({scores.mode === "embeddings" ? "AI embeddings" : "problem type"})
          </span>
        </p>
      )}
      <p className="px-4 text-[15px] text-ink">
        {t.mergeSub.replace("{n}", String(issue.peopleAffected))}
        {photos > 0 && <span className="text-ink-soft"> ({photos} 📷)</span>}
      </p>
      <div className="grid grid-cols-2 gap-2 p-4">
        <button
          type="button"
          onClick={() => onAnswer(true)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-lg bg-indigo px-2 text-[17px] font-bold text-rice hover:brightness-110"
        >
          <Icon name="merge" className="h-5 w-5 shrink-0" />
          {t.mergeYes}
        </button>
        <button
          type="button"
          onClick={() => onAnswer(false)}
          className="flex min-h-14 items-center justify-center gap-2 rounded-lg border-2 border-indigo px-2 text-[17px] font-bold text-indigo hover:bg-indigo-soft"
        >
          {t.mergeNo}
        </button>
      </div>
      <p className="-mt-2 pb-3 text-center text-[14px] text-ink-soft">{t.mergeOrSay}</p>
    </section>
  );
}
