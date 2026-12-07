// API keys. Stored in the iPhone Keychain: encrypted by iOS, readable
// only by this app while the phone is unlocked, and not copied to
// another device by a backup. Keys are never written anywhere else.

import * as SecureStore from "expo-secure-store";

import type { KeyName } from "./types";

const SLOT: Record<KeyName, string> = { claude: "claude_api_key", elevenlabs: "elevenlabs_api_key" };
const OPTIONS = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export async function readKey(name: KeyName): Promise<string | null> {
  return SecureStore.getItemAsync(SLOT[name], OPTIONS);
}

export async function saveKey(name: KeyName, value: string): Promise<void> {
  await SecureStore.setItemAsync(SLOT[name], value.trim(), OPTIONS);
}

export async function removeKey(name: KeyName): Promise<void> {
  await SecureStore.deleteItemAsync(SLOT[name], OPTIONS);
}
