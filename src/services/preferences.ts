// Your choices (mode, style, preview language, dictionary), kept in one
// small file inside the app. No dictated text is ever stored here.

import { File, Paths } from "expo-file-system";

import { DEFAULT_PREFERENCES, type Preferences } from "./preference-defaults";

const file = () => new File(Paths.document, "preferences.json");

export async function loadPreferences(): Promise<Preferences> {
  try {
    const stored = file();
    if (!stored.exists) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(await stored.text()) as Partial<Preferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  const target = file();
  if (!target.exists) target.create();
  target.write(JSON.stringify(preferences));
}
