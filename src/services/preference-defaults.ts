// The shape of your choices and their starting values. Shared by the
// iPhone and browser versions of preferences.

import type { StyleId } from "@lib/prompts";

export type Preferences = {
  mode: "accurate" | "private";
  style: StyleId;
  language: "ar" | "en";
  dictionary: string[];
  // Copy the finished text straight away, ready to paste in another app.
  autoCopy: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = {
  mode: "accurate",
  style: "clean",
  autoCopy: true,
  language: "ar",
  // Starter list from the test scripts. Edit it in Settings.
  dictionary: [
    "STP",
    "MBR",
    "AMC",
    "BOQ",
    "HVAC",
    "BTU meter",
    "kWh_th",
    "chiller plant",
    "lifting station",
    "pumping station",
    "as-built drawings",
  ],
};
