import { isNumber, tokenise } from "./normalise.ts";

// Smallest number of insertions, deletions and substitutions that turns
// list a into list b (Levenshtein distance).
export function editDistance<T>(a: readonly T[], b: readonly T[]): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        previous[j]! + 1,
        current[j - 1]! + 1,
        previous[j - 1]! + cost,
      );
    }
    previous = current;
  }
  return previous[b.length]!;
}

export type NumberCheck = {
  expected: number;
  found: number;
  missing: string[];
};

// Every figure in the source must appear in the output. Counted as a
// multiset, so a figure spoken twice must appear twice.
export function checkNumbers(source: string, output: string): NumberCheck {
  const wanted = tokenise(source).filter(isNumber);
  const available = new Map<string, number>();
  for (const tok of tokenise(output).filter(isNumber)) {
    available.set(tok, (available.get(tok) ?? 0) + 1);
  }
  const missing: string[] = [];
  for (const tok of wanted) {
    const left = available.get(tok) ?? 0;
    if (left > 0) available.set(tok, left - 1);
    else missing.push(tok);
  }
  return {
    expected: wanted.length,
    found: wanted.length - missing.length,
    missing,
  };
}

export type Score = {
  wer: number; // word error rate: 0 is perfect, 0.10 is one word in ten wrong
  cer: number; // character error rate, kinder to near-miss spellings
  referenceWords: number;
  numbers: NumberCheck;
};

export function score(reference: string, hypothesis: string): Score {
  const ref = tokenise(reference);
  const hyp = tokenise(hypothesis);
  const refChars = [...ref.join("")];
  const hypChars = [...hyp.join("")];
  return {
    wer: editDistance(ref, hyp) / Math.max(1, ref.length),
    cer: editDistance(refChars, hypChars) / Math.max(1, refChars.length),
    referenceWords: ref.length,
    numbers: checkNumbers(reference, hypothesis),
  };
}

export function mean(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]!
    : (sorted[mid - 1]! + sorted[mid]!) / 2;
}
