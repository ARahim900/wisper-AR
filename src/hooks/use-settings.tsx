// Holds your choices and whether each API key is saved, for every screen.
// The keys themselves stay in the Keychain and are read only at the
// moment a request is sent.

import { createContext, use, useEffect, useState, type ReactNode } from "react";

import { DEFAULT_PREFERENCES, type Preferences } from "@/services/preference-defaults";
import { loadPreferences, savePreferences } from "@/services/preferences";
import type { KeyName } from "@/services/types";
import { readKey, removeKey, saveKey } from "@/services/vault";

type Settings = {
  preferences: Preferences;
  // False until the saved choices have been read from the iPhone.
  ready: boolean;
  update: (changes: Partial<Preferences>) => void;
  hasKey: Record<KeyName, boolean>;
  setKey: (name: KeyName, value: string) => Promise<void>;
  clearKey: (name: KeyName) => Promise<void>;
};

const SettingsContext = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [hasKey, setHasKey] = useState<Record<KeyName, boolean>>({ claude: false, elevenlabs: false });

  useEffect(() => {
    loadPreferences().then((loaded) => {
      setPreferences(loaded);
      setReady(true);
    });
    Promise.all([readKey("claude"), readKey("elevenlabs")]).then(([claude, elevenlabs]) =>
      setHasKey({ claude: Boolean(claude), elevenlabs: Boolean(elevenlabs) }),
    );
  }, []);

  const settings: Settings = {
    preferences,
    ready,
    update: (changes) => {
      const next = { ...preferences, ...changes };
      setPreferences(next);
      void savePreferences(next);
    },
    hasKey,
    setKey: async (name, value) => {
      await saveKey(name, value);
      setHasKey((current) => ({ ...current, [name]: true }));
    },
    clearKey: async (name) => {
      await removeKey(name);
      setHasKey((current) => ({ ...current, [name]: false }));
    },
  };

  return <SettingsContext value={settings}>{children}</SettingsContext>;
}

export function useSettings(): Settings {
  const settings = use(SettingsContext);
  if (!settings) throw new Error("useSettings must be used inside SettingsProvider");
  return settings;
}
