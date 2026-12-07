// Browser stand-in for polish.ts: types out sample text. Design preview
// only.

import type { PolishInput } from "./types";

const SAMPLE =
  "اليوم توجد مشكلة في الـ STP في الـ blower رقم 2، وانخفض الـ dissolved oxygen إلى 0.8. تواصلت مع الـ contractor وأفاد بأنه سيرسل الـ technician قبل الظهر.";

export async function polish(input: PolishInput): Promise<string> {
  const words = SAMPLE.split(" ");
  for (let shown = 1; shown <= words.length; shown++) {
    await new Promise((resolve) => setTimeout(resolve, 45));
    if (input.signal.aborted) throw new Error("Cancelled");
    input.onText(words.slice(0, shown).join(" "));
  }
  return SAMPLE;
}
