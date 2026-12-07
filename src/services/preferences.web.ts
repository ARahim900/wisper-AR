// Browser stand-in for preferences.ts: choices live in memory only.

import { DEFAULT_PREFERENCES, type Preferences } from "./preference-defaults";

let memory: Preferences = DEFAULT_PREFERENCES;

export async function loadPreferences(): Promise<Preferences> {
  return memory;
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  memory = preferences;
}
