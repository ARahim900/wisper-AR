// Sends the test recordings to a cloud speech engine built for language
// switching (ElevenLabs Scribe v3) and saves the text it returns.
//
// Two settings: the engine guesses the languages, or it is told to expect
// Arabic with English. Request shape checked against the ElevenLabs API
// reference in December 2026.
//
// Audio files are named by clip number (11.wav ... 18.wav), or all.wav
// for one unsplit recording. Only text is written.
//
//   npm run eval:cloud -- --audio=DIR --out=results/transcripts
//
// The key comes from ELEVENLABS_API_KEY. In a Claude cloud session the
// key is added by the network proxy instead, so a placeholder is sent.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "./manifest.ts";

const MIME: Record<string, string> = { ".wav": "audio/wav", ".m4a": "audio/mp4", ".mp3": "audio/mpeg" };
const SETTINGS = [
  { name: "elevenlabs-auto", hintLanguages: false },
  { name: "elevenlabs-ar-en", hintLanguages: true },
];

async function transcribe(file: string, hintLanguages: boolean): Promise<string> {
  const form = new FormData();
  const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  form.append("file", new Blob([readFileSync(file)], { type }), path.basename(file));
  form.append("model_id", "scribe_v3");
  form.append("numbers_format", "digits");
  form.append("tag_audio_events", "false");
  if (hintLanguages) {
    form.append("language_code", "ar");
    form.append("secondary_language_codes", "en");
  }
  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY ?? "added-by-proxy" },
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`ElevenLabs returned HTTP ${res.status}: ${body.slice(0, 300)}`);
  const text = (JSON.parse(body) as { text?: unknown }).text;
  if (typeof text !== "string") throw new Error("ElevenLabs: no transcript text in the response");
  return text.trim();
}

const args = parseArgs(process.argv.slice(2));
if (!args.audio || !args.out) {
  console.error("Usage: npm run eval:cloud -- --audio=DIR --out=DIR");
  process.exit(1);
}
const audioDir = path.resolve(args.audio);
const outDir = path.resolve(args.out);
const files = readdirSync(audioDir)
  .filter((f) => path.extname(f).toLowerCase() in MIME)
  .sort();
if (files.length === 0) {
  console.error(`No audio files in ${audioDir}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
for (const setting of SETTINGS) {
  const texts: Record<string, string> = {};
  for (const file of files) {
    const id = path.basename(file, path.extname(file));
    try {
      texts[id] = await transcribe(path.join(audioDir, file), setting.hintLanguages);
      console.log(`${setting.name.padEnd(17)} ${id.padEnd(4)} ${texts[id].slice(0, 70)}`);
    } catch (error) {
      const cause = error instanceof Error && error.cause instanceof Error ? ` (${error.cause.message})` : "";
      console.error(`${setting.name} ${id}: ${error instanceof Error ? error.message : String(error)}${cause}`);
      process.exit(1);
    }
  }
  const target = path.join(outDir, `${setting.name}.json`);
  writeFileSync(target, `${JSON.stringify(texts, null, 2)}\n`);
  console.log(`Wrote ${target}`);
}
