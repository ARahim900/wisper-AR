// Browser stand-in for vault.ts: keys live in memory only and vanish on
// reload. Design preview only; real keys do not belong in a browser.

import type { KeyName } from "./types";

const memory = new Map<KeyName, string>([
  ["claude", "preview"],
  ["elevenlabs", "preview"],
]);

export async function readKey(name: KeyName): Promise<string | null> {
  return memory.get(name) ?? null;
}

export async function saveKey(name: KeyName, value: string): Promise<void> {
  memory.set(name, value.trim());
}

export async function removeKey(name: KeyName): Promise<void> {
  memory.delete(name);
}
