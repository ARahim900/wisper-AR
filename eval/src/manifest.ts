import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const EVAL_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const RESULTS_DIR = path.join(EVAL_DIR, "results");
export const DICTATED_FILE = path.join(EVAL_DIR, "dictated.json");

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

export function loadClips(): Clip[] {
  const raw = JSON.parse(
    readFileSync(path.join(EVAL_DIR, "scripts", "manifest.json"), "utf8"),
  ) as { clips: RawClip[] };
  const byId = new Map(raw.clips.map((c) => [c.id, c]));
  return raw.clips.map((c) => {
    const script = c.script ?? byId.get(c.sameScriptAs ?? "")?.script;
    if (!script) throw new Error(`Clip ${c.id} has no script`);
    return { id: c.id, group: c.group, noisy: c.noisy ?? false, script };
  });
}

// The clips as they were actually read aloud. Three mixed scripts were
// displayed, and so read, in a different word order (see
// scripts/as-spoken.json). Scoring uses this; the guide uses loadClips.
export function loadSpokenClips(): (Clip & { reordered: boolean })[] {
  const spoken = (
    JSON.parse(readFileSync(path.join(EVAL_DIR, "scripts", "as-spoken.json"), "utf8")) as {
      clips: Record<string, string>;
    }
  ).clips;
  const byId = new Map(loadClips().map((c) => [c.id, c]));
  return [...byId.values()].map((c) => {
    // Clip 19 repeats clip 11, so it follows clip 11's spoken order too.
    const source = [...byId.values()].find((o) => o.script === c.script && spoken[o.id]);
    const script = spoken[c.id] ?? (source ? spoken[source.id] : undefined);
    return script ? { ...c, script, reordered: true } : { ...c, reordered: false };
  });
}

// The text the iPhone produced, keyed by clip number:
//   { "01": "good morning quick update ...", "06": "..." }
// Text only. No audio is ever stored.
export function loadDictated(file: string = DICTATED_FILE): Map<string, string> {
  if (!existsSync(file)) {
    throw new Error(`No dictated text found at ${file}`);
  }
  const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  const out = new Map<string, string>();
  for (const [id, text] of Object.entries(raw)) {
    if (typeof text === "string" && text.trim().length > 0) {
      out.set(id.padStart(2, "0"), text.trim());
    }
  }
  return out;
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
