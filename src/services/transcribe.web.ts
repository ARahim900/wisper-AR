// Browser stand-in for transcribe.ts: returns sample text after a short
// wait. Design preview only.

const SAMPLE =
  "الـ STP اليوم فيه مشكلة في الـ blower رقم 2، والـ dissolved oxygen نزل إلى 0.8. كلمت الـ contractor وقال بيرسل الـ technician قبل الظهر.";

export async function transcribeAudio(_audioUri: string, _apiKey: string, _signal: AbortSignal): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return SAMPLE;
}

export function discardAudio(_audioUri: string | null): void {}
