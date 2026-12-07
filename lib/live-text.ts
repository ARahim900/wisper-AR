// Small text helpers for the live preview. One file, no imports.

// The iPhone recogniser sends text in pieces. A piece is replaced again
// and again while you speak ("interim"), then marked final. After a pause
// it starts a new piece from empty. This keeps the finished pieces and
// adds the piece in progress.
export function createLiveText() {
  let finished = "";
  let inProgress = "";
  const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
  return {
    add(piece: string, isFinal: boolean): void {
      if (isFinal) {
        finished = `${finished} ${piece}`;
        inProgress = "";
      } else {
        inProgress = piece;
      }
    },
    text(): string {
      return tidy(`${finished} ${inProgress}`);
    },
  };
}

// True when the text should be laid out right to left: its first letter
// is Arabic. Digits, punctuation and spaces are skipped.
export function startsRightToLeft(text: string): boolean {
  for (const char of text) {
    if (/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(char)) return true;
    if (/\p{L}/u.test(char)) return false;
  }
  return false;
}

// Picks the recogniser language to use. "installed" is the list of
// languages the phone can recognise without a connection, for example
// ["ar-SA", "en-GB"]. The first preferred one that is installed wins;
// then any installed variant of the language; then the first preference.
export function pickLocale(language: "ar" | "en", installed: string[]): string {
  const preferred = language === "ar" ? ["ar-SA"] : ["en-GB", "en-US"];
  const norm = (locale: string) => locale.replace("_", "-").toLowerCase();
  const available = installed.map((locale) => locale.replace("_", "-"));
  for (const want of preferred) {
    const hit = available.find((locale) => norm(locale) === norm(want));
    if (hit) return hit;
  }
  return available.find((locale) => norm(locale).startsWith(`${language}-`)) ?? preferred[0]!;
}

// "3.4 s" from milliseconds; a dash when there is nothing to show.
export function formatSeconds(ms: number | null): string {
  return ms === null ? "-" : `${(ms / 1000).toFixed(1)} s`;
}
