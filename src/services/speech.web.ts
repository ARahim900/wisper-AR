// Browser stand-in for speech.ts. The browser build exists only to
// preview the design, so this plays a sample sentence instead of
// listening. Nothing here ships to the iPhone.

import type { Diagnostics, SpeechHandlers, SpeechOptions, SpeechSession } from "./types";

const SAMPLE = "الـ STP اليوم فيه مشكلة في الـ blower رقم 2، والـ dissolved oxygen نزل إلى 0.8";

// Nothing is recorded in the browser preview.
export function removeLeftoverRecording(): void {}

export async function askPermission(): Promise<boolean> {
  return true;
}

export async function startSpeech(_options: SpeechOptions, handlers: SpeechHandlers): Promise<SpeechSession> {
  const words = SAMPLE.split(" ");
  let shown = 0;
  const timer = setInterval(() => {
    shown = Math.min(words.length, shown + 1);
    handlers.onText(words.slice(0, shown).join(" "));
    handlers.onLevel(0.3 + Math.random() * 0.6);
  }, 220);
  return {
    stop: () => {
      clearInterval(timer);
      handlers.onEnd({ text: SAMPLE, audioUri: "sample", problem: null, cancelled: false });
    },
    cancel: () => clearInterval(timer),
  };
}

export async function getDiagnostics(): Promise<Diagnostics> {
  return { onDevice: true, canKeepAudio: true, arabic: "ar-SA", english: "en-GB" };
}

export function canKeepAudio(): boolean {
  return true;
}
