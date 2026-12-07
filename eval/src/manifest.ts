import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const EVAL_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const CLIPS_DIR = path.join(EVAL_DIR, "clips");
export const RESULTS_DIR = path.join(EVAL_DIR, "results");

export type Group = "english" | "arabic" | "mixed";

type RawClip = {
  id: string;
  group: Group;
  noisy?: boolean;
  script?: string;
  sameScriptAs?: string;
};

export type Clip = {
  id: string;
  group: Group;
  noisy: boolean;
  script: string;
};

const AUDIO_TYPES: Record<string, string> = {
  ".m4a": "audio/mp4",
  ".mp4": "audio/mp4",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
  ".flac": "audio/flac",
};

export function loadClips(): Clip[] {
  const raw = JSON.parse(
    readFileSync(path.join(CLIPS_DIR, "manifest.json"), "utf8"),
  ) as { clips: RawClip[] };
  const byId = new Map(raw.clips.map((c) => [c.id, c]));
  return raw.clips.map((c) => {
    const script = c.script ?? byId.get(c.sameScriptAs ?? "")?.script;
    if (!script) throw new Error(`Clip ${c.id} has no script`);
    return { id: c.id, group: c.group, noisy: c.noisy ?? false, script };
  });
}

// Finds the recording for a clip, for example clips/07.m4a.
export function findAudio(
  clipId: string,
): { filePath: string; fileName: string; mimeType: string } | null {
  for (const [ext, mimeType] of Object.entries(AUDIO_TYPES)) {
    const filePath = path.join(CLIPS_DIR, `${clipId}${ext}`);
    if (existsSync(filePath)) {
      return { filePath, fileName: `${clipId}${ext}`, mimeType };
    }
  }
  return null;
}

// Reads --name=value and --flag arguments from the command line.
export function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const arg of argv) {
    const match = /^--([^=]+)(?:=(.*))?$/.exec(arg);
    if (match) out[match[1]!] = match[2] ?? "true";
  }
  return out;
}

export function listArg(value: string | undefined): string[] | null {
  if (!value) return null;
  return value
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}
