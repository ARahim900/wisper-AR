// Listening. Wraps Apple's speech recogniser, which always runs on the
// iPhone here (requiresOnDeviceRecognition), so this step never sends
// voice anywhere.
//
// In Accurate mode it also keeps the audio in a temporary file so the
// screen can send it to ElevenLabs. In Private mode no file is written.

import { ExpoSpeechRecognitionModule as Recogniser } from "expo-speech-recognition";
import { File, Paths } from "expo-file-system";

import { createLiveText, pickLocale } from "@lib/live-text";

import type { Diagnostics, SpeechHandlers, SpeechOptions, SpeechSession } from "./types";

const PROBLEMS: Record<string, string> = {
  "not-allowed":
    "The dictation language may not be downloaded on this iPhone yet. Open Settings > General > Keyboard, switch on Dictation and add Arabic (and English) under Dictation Languages, wait for the download, then try again. If that is done, check Settings > Privacy & Security > Speech Recognition and Microphone.",
  "service-not-allowed": "Speech recognition is switched off on this iPhone.",
  "language-not-supported": "This language is not available on the iPhone without a connection.",
  "audio-capture": "The microphone could not be used. Another app may be using it.",
  interrupted: "Listening was interrupted, for example by a phone call.",
};

// The temporary recording always has this one name, so each dictation
// overwrites the last and a crash can leave at most one file behind.
const RECORDING_NAME = "wisper-dictation.wav";

// If Apple's recogniser does not report the end within this time after
// stop (or after an error), the app finishes with the text it already has.
const END_WAIT_MS = 6_000;

// Deletes a recording left behind by a crash or a forced quit.
export function removeLeftoverRecording(): void {
  try {
    const leftover = new File(Paths.cache, RECORDING_NAME);
    if (leftover.exists) leftover.delete();
  } catch {
    // Nothing to do: iOS also clears the cache folder by itself.
  }
}

export async function askPermission(): Promise<boolean> {
  const answer = await Recogniser.requestPermissionsAsync();
  return answer.granted;
}

export async function startSpeech(options: SpeechOptions, handlers: SpeechHandlers): Promise<SpeechSession> {
  const installed = await installedLocales();
  const live = createLiveText();
  let audioUri: string | null = null;
  let problem: string | null = null;
  let cancelled = false;
  let finished = false;
  let watchdog: ReturnType<typeof setTimeout> | null = null;

  // Reports the end exactly once: either when Apple says so, or when the
  // watchdog gives up waiting.
  const finish = () => {
    if (finished) return;
    finished = true;
    if (watchdog) clearTimeout(watchdog);
    subscriptions.forEach((subscription) => subscription.remove());
    // Let music or podcasts from other apps carry on.
    try {
      Recogniser.setAudioSessionActiveIOS(false, { notifyOthersOnDeactivation: true });
    } catch {
      // Not important if this fails.
    }
    handlers.onEnd({ text: live.text(), audioUri, problem, cancelled });
  };
  const finishSoon = () => {
    if (finished || watchdog) return;
    watchdog = setTimeout(() => {
      Recogniser.abort();
      finish();
    }, END_WAIT_MS);
  };

  const subscriptions = [
    Recogniser.addListener("result", (event) => {
      live.add(event.results[0]?.transcript ?? "", event.isFinal);
      if (!cancelled) handlers.onText(live.text());
    }),
    Recogniser.addListener("volumechange", (event) => {
      // The library reports roughly -2 (silent) to 10 (loud).
      handlers.onLevel(Math.min(1, Math.max(0, (event.value + 2) / 12)));
    }),
    Recogniser.addListener("audioend", (event) => {
      audioUri = event.uri;
    }),
    Recogniser.addListener("error", (event) => {
      // "aborted" is our own cancel. "no-speech" is handled by the screen
      // as an empty result.
      if (event.error === "aborted" || event.error === "no-speech") return;
      problem = PROBLEMS[event.error] ?? `Speech recognition stopped: ${event.message}`;
      // Some start-up errors arrive without an "end" afterwards.
      finishSoon();
    }),
    // Always reported, even after a cancel, so the screen can delete the
    // temporary audio file.
    Recogniser.addListener("end", finish),
  ];

  Recogniser.start({
    lang: pickLocale(options.language, installed),
    interimResults: true,
    continuous: true,
    requiresOnDeviceRecognition: true,
    addsPunctuation: true,
    iosTaskHint: "dictation",
    contextualStrings: options.terms,
    volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
    // 16 kHz, 16-bit, one channel: small enough to upload quickly and
    // the format the transcription service was tested with.
    recordingOptions: options.keepAudio
      ? { persist: true, outputFileName: RECORDING_NAME, outputSampleRate: 16000, outputEncoding: "pcmFormatInt16" }
      : { persist: false },
  });

  return {
    stop: () => {
      Recogniser.stop();
      finishSoon();
    },
    cancel: () => {
      cancelled = true;
      Recogniser.abort();
      finishSoon();
    },
  };
}

async function installedLocales(): Promise<string[]> {
  try {
    return (await Recogniser.getSupportedLocales({})).installedLocales;
  } catch {
    return [];
  }
}

// What this iPhone can do, shown in Settings.
export async function getDiagnostics(): Promise<Diagnostics> {
  const installed = await installedLocales();
  const find = (prefix: string) =>
    installed.find((locale) => locale.toLowerCase().startsWith(prefix)) ?? null;
  return {
    onDevice: Recogniser.supportsOnDeviceRecognition(),
    canKeepAudio: Recogniser.supportsRecording(),
    arabic: find("ar"),
    english: find("en"),
  };
}

export function canKeepAudio(): boolean {
  return Recogniser.supportsRecording();
}
