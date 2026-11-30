"use client";

import type { AppConfig, Lang } from "./types";

export const SPEECH_LANG: Record<Lang, string> = {
  hi: "hi-IN", en: "en-IN", mr: "mr-IN", ta: "ta-IN", bn: "bn-IN", te: "te-IN",
  gu: "gu-IN", kn: "kn-IN", ml: "ml-IN", pa: "pa-IN",
};

export interface ListenResult {
  transcript: string;
  /** Language detected by the speech service, when it tells us. */
  language?: Lang;
  /** The person's own recording, kept so officials can hear the complaint in their voice. */
  audio?: Blob;
  /** True when the person pressed Off: nothing heard should be used. */
  cancelled?: boolean;
}

export interface ListenHandle {
  result: Promise<ListenResult>;
  /** Stop listening now and use what was heard so far. */
  stop: () => void;
  /** Stop listening now and throw away what was heard. */
  cancel: () => void;
}

export interface ListenOptions {
  lang: Lang;
  onInterim?: (text: string) => void;
  onLevel?: (level: number) => void;
}

const SILENCE_MS = 2200;
const MAX_MS = 25000;

// ---------- the browser's own speech recognition (no key needed) ----------

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getRecognition(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRecognitionLike) | null;
}

export function browserSttSupported(): boolean {
  return !!getRecognition();
}

function listenWithBrowser(opts: ListenOptions): ListenHandle {
  const Recognition = getRecognition();
  if (!Recognition) {
    return { result: Promise.reject(new Error("unsupported")), stop: () => {}, cancel: () => {} };
  }
  const rec = new Recognition();
  rec.lang = SPEECH_LANG[opts.lang] ?? "hi-IN";
  rec.continuous = true;
  rec.interimResults = true;

  let finalText = "";
  let interimText = "";
  let cancelled = false;
  let silenceTimer: ReturnType<typeof setTimeout> | undefined;
  const maxTimer = setTimeout(() => rec.stop(), MAX_MS);

  const result = new Promise<ListenResult>((resolve, reject) => {
    rec.onresult = (e) => {
      interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += `${r[0].transcript} `;
        else interimText += r[0].transcript;
      }
      opts.onInterim?.(`${finalText}${interimText}`.trim());
      opts.onLevel?.(0.7);
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => rec.stop(), SILENCE_MS);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      clearTimeout(maxTimer);
      reject(new Error(e.error));
    };
    rec.onend = () => {
      clearTimeout(maxTimer);
      clearTimeout(silenceTimer);
      resolve(cancelled ? { transcript: "", cancelled: true } : { transcript: `${finalText}${interimText}`.trim() });
    };
  });

  // Keep a copy of the person's voice. iPhone Safari cannot record while its own
  // recogniser listens, so there we skip the copy rather than risk breaking listening.
  const recording = canRecordAlongside() ? startRecording() : null;

  rec.start();
  const withAudio = result.then(async (r) => {
    const audio = (await recording?.finish()) ?? undefined;
    return r.cancelled ? r : { ...r, audio };
  });
  return {
    result: withAudio,
    stop: () => rec.stop(),
    cancel: () => {
      cancelled = true;
      rec.abort();
    },
  };
}

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function canRecordAlongside(): boolean {
  return typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia && !isIOS();
}

function pickMime(): string | undefined {
  return ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));
}

/** Records the microphone until finish() is called; resolves to null if recording is not possible. */
function startRecording(): { finish: () => Promise<Blob | null> } {
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  const chunks: Blob[] = [];
  const ready = navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    .then((s) => {
      stream = s;
      const mime = pickMime();
      recorder = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.start(250);
    })
    .catch(() => null);

  return {
    finish: async () => {
      await ready;
      if (!recorder || recorder.state === "inactive") return null;
      const r = recorder as MediaRecorder;
      await new Promise<void>((resolve) => {
        r.onstop = () => resolve();
        r.stop();
      });
      (stream as MediaStream | null)?.getTracks().forEach((t) => t.stop());
      return chunks.length ? new Blob(chunks, { type: r.mimeType || "audio/webm" }) : null;
    },
  };
}

// ---------- recording + Sarvam AI speech-to-text (needs SARVAM_API_KEY on the server) ----------

function listenWithSarvam(opts: ListenOptions): ListenHandle {
  let stopNow: () => void = () => {};
  let cancelled = false;

  const result = (async (): Promise<ListenResult> => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const mime = pickMime();
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);

    // Watch the volume so we can stop by ourselves after the person goes quiet.
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let heardSpeech = false;
    let quietSince = Date.now();
    const started = Date.now();

    const done = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    stopNow = () => recorder.state !== "inactive" && recorder.stop();

    const tick = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length);
      opts.onLevel?.(Math.min(1, rms * 8));
      if (rms > 0.03) {
        heardSpeech = true;
        quietSince = Date.now();
      }
      const quietFor = Date.now() - quietSince;
      if ((heardSpeech && quietFor > SILENCE_MS) || Date.now() - started > MAX_MS) stopNow();
    }, 100);

    recorder.start(250);
    await done;
    clearInterval(tick);
    stream.getTracks().forEach((t) => t.stop());
    ctx.close();
    opts.onLevel?.(0);

    if (cancelled) return { transcript: "", cancelled: true };
    if (!heardSpeech) return { transcript: "" };
    const audio = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
    const form = new FormData();
    form.append("audio", audio);
    const res = await fetch("/api/transcribe", { method: "POST", body: form });
    if (!res.ok) throw new Error("stt_failed");
    const data = (await res.json()) as { transcript: string; languageCode?: string | null };
    const lang = data.languageCode?.slice(0, 2) as Lang | undefined;
    return { transcript: data.transcript, language: lang && lang in SPEECH_LANG ? lang : undefined, audio };
  })();

  return {
    result,
    stop: () => stopNow(),
    cancel: () => {
      cancelled = true;
      stopNow();
    },
  };
}

export function listen(config: AppConfig, opts: ListenOptions): ListenHandle {
  return config.stt === "sarvam" ? listenWithSarvam(opts) : listenWithBrowser(opts);
}

// ---------- speaking back ----------

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
  currentAudio?.pause();
  currentAudio = null;
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

function speakWithBrowser(text: string, lang: Lang): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[lang] ?? "hi-IN";
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(u.lang.slice(0, 2)));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    // Some phones never fire "end", so we also stop waiting after a sensible time.
    const fallback = setTimeout(resolve, 1500 + text.length * 90);
    u.onend = () => {
      clearTimeout(fallback);
      resolve();
    };
    u.onerror = () => {
      clearTimeout(fallback);
      resolve();
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

export async function speak(config: AppConfig, text: string, lang: Lang): Promise<void> {
  stopSpeaking();
  if (config.tts === "sarvam") {
    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language: lang }),
      });
      const data = (await res.json()) as { audio?: string };
      if (res.ok && data.audio) {
        const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
        currentAudio = audio;
        await new Promise<void>((resolve) => {
          audio.onended = () => resolve();
          audio.onerror = () => resolve();
          audio.play().catch(() => resolve());
        });
        return;
      }
    } catch {
      // fall through to the browser voice
    }
  }
  await speakWithBrowser(text, lang);
}

export function getGps(timeoutMs = 6000): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { timeout: timeoutMs, maximumAge: 120000 },
    );
  });
}
