// Types shared by the iPhone and browser versions of the services.

import type { StyleId } from "@lib/prompts";

export type SpeechOptions = {
  language: "ar" | "en";
  keepAudio: boolean;
  terms: string[];
};

export type SpeechResult = {
  text: string;
  audioUri: string | null;
  problem: string | null;
  cancelled: boolean;
};

export type SpeechHandlers = {
  onText: (text: string) => void;
  onLevel: (level: number) => void; // 0 (silent) to 1 (loud)
  onEnd: (result: SpeechResult) => void;
};

export type SpeechSession = { stop: () => void; cancel: () => void };

// What this iPhone can do, shown in Settings.
export type Diagnostics = {
  onDevice: boolean;
  canKeepAudio: boolean;
  arabic: string | null;
  english: string | null;
};

export type PolishInput = {
  transcript: string;
  style: StyleId;
  dictionary: string[];
  apiKey: string;
  signal: AbortSignal;
  onText: (textSoFar: string) => void;
};

export type KeyName = "claude" | "elevenlabs";
