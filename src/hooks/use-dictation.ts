// The dictation flow in one place:
//
//   listening  ->  transcribing  ->  polishing  ->  done
//
// 1. Listening: the iPhone shows words as you speak (live preview).
// 2. Transcribing: in Accurate mode the audio goes to ElevenLabs and its
//    text replaces the preview. In Private mode the preview is the text.
// 3. Polishing: the text goes to Claude and the reply streams in.
//
// Nothing is saved. Text lives in memory until the next dictation or
// until you clear it. The temporary audio file is deleted straight after
// the upload.

import * as Haptics from "expo-haptics";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useRef, useState } from "react";

import type { StyleId } from "@lib/prompts";

import { useSettings } from "@/hooks/use-settings";
import { polish } from "@/services/polish";
import { askPermission, canKeepAudio, removeLeftoverRecording, startSpeech } from "@/services/speech";
import { discardAudio, transcribeAudio } from "@/services/transcribe";
import type { SpeechResult, SpeechSession } from "@/services/types";
import { readKey } from "@/services/vault";

export type Phase = "idle" | "listening" | "transcribing" | "polishing" | "done";

// All times are measured from the moment you tap stop, in milliseconds.
export type Timings = {
  spoken: number | null; // how long you spoke
  transcript: number | null; // until the final transcript was ready
  firstWords: number | null; // until the first polished words showed
  finished: number | null; // until the polished text was complete
};

export type Dictation = {
  phase: Phase;
  listeningSince: number | null; // clock time when listening began
  liveText: string;
  transcript: string;
  source: "elevenlabs" | "iphone" | null;
  polished: string;
  polishedStyle: StyleId | null;
  notice: string | null;
  level: number;
  timings: Timings;
};

const NO_TIMINGS: Timings = { spoken: null, transcript: null, firstWords: null, finished: null };

const EMPTY: Dictation = {
  phase: "idle",
  listeningSince: null,
  liveText: "",
  transcript: "",
  source: null,
  polished: "",
  polishedStyle: null,
  notice: null,
  level: 0,
  timings: NO_TIMINGS,
};

const KEEP_AWAKE_TAG = "dictation";

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

function tap(kind: "press" | "success") {
  if (process.env.EXPO_OS !== "ios") return;
  if (kind === "press") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

export function useDictation() {
  const { preferences } = useSettings();
  const [state, setState] = useState<Dictation>(EMPTY);

  const session = useRef<SpeechSession | null>(null);
  const work = useRef<AbortController | null>(null);
  // Each dictation gets a number. Late replies from an older one are
  // ignored by comparing against it.
  const run = useRef(0);
  const startedAt = useRef(0);
  const stoppedAt = useRef<number | null>(null);
  // Blocks a second tap while the first one is still starting up.
  const starting = useRef(false);

  const change = (id: number, update: (current: Dictation) => Dictation) => {
    if (run.current === id) setState(update);
  };

  async function start() {
    if (starting.current || session.current) return;
    starting.current = true;
    try {
      await beginListening();
    } finally {
      starting.current = false;
    }
  }

  async function beginListening() {
    work.current?.abort();
    const id = ++run.current;
    setState(EMPTY);

    if (!(await askPermission())) {
      change(id, () => ({
        ...EMPTY,
        notice: "Allow the microphone and speech recognition for Wisper AR in the iPhone Settings app.",
      }));
      return;
    }

    const elevenKey = preferences.mode === "accurate" ? await readKey("elevenlabs") : null;
    const keepAudio = Boolean(elevenKey) && canKeepAudio();
    const style = preferences.style;
    const missingKey = preferences.mode === "accurate" && !elevenKey;

    startedAt.current = Date.now();
    stoppedAt.current = null;
    try {
      session.current = await startSpeech(
        { language: preferences.language, keepAudio, terms: preferences.dictionary },
        {
          onText: (liveText) => change(id, (current) => ({ ...current, liveText })),
          onLevel: (level) => change(id, (current) => ({ ...current, level })),
          onEnd: (result) => void afterListeningSafely(id, result, elevenKey, style, missingKey),
        },
      );
      tap("press");
      change(id, (current) => ({ ...current, phase: "listening", listeningSince: startedAt.current }));
    } catch (error) {
      change(id, () => ({ ...EMPTY, notice: `Listening could not start. ${reason(error)}` }));
    }
  }

  function stop() {
    if (!session.current) return;
    tap("press");
    stoppedAt.current = Date.now();
    session.current.stop();
    setState((current) => ({ ...current, phase: "transcribing", level: 0 }));
  }

  // Whatever goes wrong after listening, the screen must not stay stuck on
  // "Writing it down".
  async function afterListeningSafely(
    id: number,
    result: SpeechResult,
    elevenKey: string | null,
    style: StyleId,
    missingKey: boolean,
  ) {
    try {
      await afterListening(id, result, elevenKey, style, missingKey);
    } catch (error) {
      change(id, (current) => ({
        ...current,
        phase: current.transcript ? "done" : "idle",
        level: 0,
        notice: `Something went wrong. ${reason(error)}`,
      }));
    }
  }

  async function afterListening(
    id: number,
    result: SpeechResult,
    elevenKey: string | null,
    style: StyleId,
    missingKey: boolean,
  ) {
    if (result.cancelled || run.current !== id) {
      discardAudio(result.audioUri);
      return;
    }
    session.current = null;
    // The recogniser can also stop by itself; then "now" is the stop time.
    const stopped = stoppedAt.current ?? Date.now();
    const spoken = stopped - startedAt.current;
    const controller = new AbortController();
    work.current = controller;

    let transcript = result.text;
    let source: Dictation["source"] = "iphone";
    let notice = result.problem;
    if (missingKey) {
      notice = "Accurate mode needs an ElevenLabs key. This text came from the iPhone alone. Add the key in Settings.";
    }

    if (result.audioUri && elevenKey) {
      change(id, (current) => ({ ...current, phase: "transcribing", level: 0 }));
      try {
        transcript = await transcribeAudio(result.audioUri, elevenKey, controller.signal);
        source = "elevenlabs";
      } catch (error) {
        if (controller.signal.aborted) return;
        notice = `${reason(error)} Showing the iPhone's own text instead.`;
      }
    } else {
      discardAudio(result.audioUri);
    }
    if (run.current !== id) return;

    if (!transcript) {
      change(id, () => ({ ...EMPTY, notice: notice ?? "No speech was heard. Tap the microphone and try again." }));
      return;
    }
    change(id, (current) => ({
      ...current,
      transcript,
      source,
      notice,
      level: 0,
      timings: { ...NO_TIMINGS, spoken, transcript: Date.now() - stopped },
    }));
    await runPolish(id, transcript, style, stopped, controller);
  }

  async function runPolish(id: number, transcript: string, style: StyleId, since: number, controller: AbortController) {
    let claudeKey: string | null = null;
    try {
      claudeKey = await readKey("claude");
    } catch {
      claudeKey = null;
    }
    if (run.current !== id) return;
    if (!claudeKey) {
      change(id, (current) => ({
        ...current,
        phase: "done",
        notice: current.notice ?? "Add your Claude key in Settings to polish this text.",
      }));
      return;
    }
    change(id, (current) => ({
      ...current,
      phase: "polishing",
      polished: "",
      polishedStyle: style,
      timings: { ...current.timings, firstWords: null, finished: null },
    }));
    try {
      const polished = await polish({
        transcript,
        style,
        dictionary: preferences.dictionary,
        apiKey: claudeKey,
        signal: controller.signal,
        onText: (polishedSoFar) =>
          change(id, (current) => ({
            ...current,
            polished: polishedSoFar,
            timings: { ...current.timings, firstWords: current.timings.firstWords ?? Date.now() - since },
          })),
      });
      tap("success");
      change(id, (current) => ({
        ...current,
        phase: "done",
        polished,
        timings: { ...current.timings, finished: Date.now() - since },
      }));
    } catch (error) {
      if (controller.signal.aborted) return;
      change(id, (current) => ({ ...current, phase: "done", notice: reason(error) }));
    }
  }

  // Polish the same transcript again in another style. No new recording.
  function repolish(style: StyleId) {
    if (!state.transcript) return;
    work.current?.abort();
    const id = ++run.current;
    const controller = new AbortController();
    work.current = controller;
    setState((current) => ({ ...current, notice: null }));
    void runPolish(id, state.transcript, style, Date.now(), controller);
  }

  // Stop everything and forget the text.
  function clear() {
    run.current++;
    session.current?.cancel();
    session.current = null;
    work.current?.abort();
    setState(EMPTY);
  }

  // Keep the screen on while you dictate and while the text is prepared,
  // so Auto-Lock cannot cut a long dictation short.
  const awake = state.phase === "listening" || state.phase === "transcribing" || state.phase === "polishing";
  useEffect(() => {
    if (!awake) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [awake]);

  useEffect(() => {
    // A crash or forced quit during an earlier dictation can leave the
    // temporary recording behind. Delete it when the app opens.
    removeLeftoverRecording();
    return () => {
      session.current?.cancel();
      work.current?.abort();
    };
  }, []);

  return { state, start, stop, repolish, clear };
}
