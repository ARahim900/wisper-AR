import assert from "node:assert/strict";
import { test } from "node:test";
import { tokenise } from "../src/normalise.ts";
import { checkNumbers, editDistance, median, score } from "../src/score.ts";

test("punctuation and capitals do not count as errors", () => {
  assert.deepEqual(tokenise("Hello, World!"), ["hello", "world"]);
  assert.equal(score("Good morning. Quick update.", "good morning quick update").wer, 0);
});

test("thousands separators and trailing zeros are ignored in figures", () => {
  assert.deepEqual(tokenise("18,450.750 rials"), ["18450.75", "rials"]);
  assert.deepEqual(tokenise("16,900.000"), ["16900"]);
  assert.deepEqual(tokenise("1,234,567"), ["1234567"]);
});

test("a comma between small numbers is not a thousands separator", () => {
  assert.deepEqual(tokenise("clips 11,12"), ["clips", "11", "12"]);
});

test("Arabic digits, vowel marks and spelling variants are normalised", () => {
  assert.deepEqual(tokenise("٤٢٥٠٠ متر"), ["42500", "متر"]);
  assert.deepEqual(tokenise("تقريباً"), tokenise("تقريبا"));
  assert.deepEqual(tokenise("إفادة"), tokenise("افاده"));
});

test("per cent is the same in symbols, English and Arabic", () => {
  assert.deepEqual(tokenise("9.2%"), ["9.2", "percent"]);
  assert.deepEqual(tokenise("9.2 per cent"), ["9.2", "percent"]);
  assert.deepEqual(tokenise("6.8 بالمئة"), ["6.8", "percent"]);
});

test("Arabic 'the' attached to an English word scores the same in every spelling", () => {
  const expected = ["stp", "اليوم"];
  assert.deepEqual(tokenise("الـ STP اليوم"), expected);
  assert.deepEqual(tokenise("الSTP اليوم"), expected);
  assert.deepEqual(tokenise("STP اليوم"), expected);
});

test("Arabic words keep their own attached 'the'", () => {
  assert.deepEqual(tokenise("المضخة رقم 3"), ["المضخه", "رقم", "3"]);
});

test("edit distance counts substitutions, insertions and deletions", () => {
  assert.equal(editDistance(["a", "b", "c"], ["a", "b", "c"]), 0);
  assert.equal(editDistance(["a", "b", "c"], ["a", "x", "c"]), 1);
  assert.equal(editDistance(["a", "b", "c"], ["a", "c"]), 1);
  assert.equal(editDistance([], ["a", "b"]), 2);
});

test("word error rate is errors divided by words in the script", () => {
  const result = score("the pump is running today", "the pump was running");
  assert.equal(result.referenceWords, 5);
  assert.equal(result.wer, 2 / 5);
});

test("a changed figure is reported as missing", () => {
  const result = checkNumbers("we paid 6,980.250 for 3 units", "we paid 6,980.520 for 3 units");
  assert.equal(result.expected, 2);
  assert.equal(result.found, 1);
  assert.deepEqual(result.missing, ["6980.25"]);
});

test("a figure spoken twice must appear twice", () => {
  const result = checkNumbers("blower 2 and pump 2", "blower 2 and pump");
  assert.equal(result.expected, 2);
  assert.equal(result.found, 1);
});

test("median handles odd, even and empty lists", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
});

test("number words count as figures in English and Arabic", () => {
  assert.deepEqual(tokenise("blower number two"), ["blower", "number", "2"]);
  assert.deepEqual(tokenise("المضخة رقم ثلاثة"), tokenise("المضخة رقم 3"));
  assert.deepEqual(tokenise("بعد خمسة أيام"), tokenise("بعد 5 أيام"));
  assert.equal(checkNumbers("pump 3 after 5 days", "pump three after five days").found, 2);
});

test("a decimal spoken with 'point' is one figure", () => {
  assert.deepEqual(tokenise("Zero Point eight"), ["0.8"]);
  assert.equal(checkNumbers("نزل إلى 0.8", "نزل إلى Zero Point eight").found, 1);
});

test("a figure broken into pieces is still missing", () => {
  assert.deepEqual(checkNumbers("يقرأ 1410", "يقرأ 1000 واربع 110").missing, ["1410"]);
  assert.deepEqual(checkNumbers("scored 82 out of 100", "scored a two out of hundred").missing, ["82"]);
});
