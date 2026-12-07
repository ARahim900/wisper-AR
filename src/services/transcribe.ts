// Accurate transcription. Sends the temporary audio file to ElevenLabs
// Scribe v3, the engine that scored best on mixed Arabic and English in
// the tests (10% word error rate against 54% for the iPhone alone).
//
// The audio file is deleted as soon as the upload finishes, whether it
// worked or not. The app keeps no audio.

import { fetch } from "expo/fetch";
import { File } from "expo-file-system";

import { buildMultipart, newBoundary } from "@lib/multipart";

const ENDPOINT = "https://api.elevenlabs.io/v1/speech-to-text";
// Time allowed for upload plus transcription: 30 seconds, plus one second
// for every 40 KB (a slow mobile connection). One minute of speech is about
// 1.9 MB, so a five-minute dictation gets about four minutes.
const BASE_TIMEOUT_MS = 30_000;
const timeoutFor = (bytes: number) => Math.min(600_000, BASE_TIMEOUT_MS + Math.ceil(bytes / 40));

export async function transcribeAudio(audioUri: string, apiKey: string, signal: AbortSignal): Promise<string> {
  const file = new File(audioUri);
  try {
    const boundary = newBoundary();
    const bytes = await file.bytes();
    const body = buildMultipart(
      { model_id: "scribe_v3", numbers_format: "digits", tag_audio_events: "false" },
      { field: "file", filename: "dictation.wav", contentType: "audio/wav", bytes },
      boundary,
    );
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "xi-api-key": apiKey, "content-type": `multipart/form-data; boundary=${boundary}` },
      body,
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeoutFor(bytes.length))]),
      credentials: "omit",
    });
    const reply = await response.text();
    if (response.status === 401) throw new Error("ElevenLabs did not accept the API key. Check it in Settings.");
    if (!response.ok) throw new Error(`ElevenLabs returned an error (${response.status}).`);
    const text = (JSON.parse(reply) as { text?: unknown }).text;
    if (typeof text !== "string") throw new Error("ElevenLabs sent no text back.");
    return text.trim();
  } finally {
    discardAudio(audioUri);
  }
}

// Deletes a temporary audio file. Safe to call twice.
export function discardAudio(audioUri: string | null): void {
  if (!audioUri) return;
  try {
    const file = new File(audioUri);
    if (file.exists) file.delete();
  } catch {
    // The file is in the system cache folder; iOS clears it if this fails.
  }
}
