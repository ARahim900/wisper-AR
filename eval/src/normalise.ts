// Turns text into a list of comparable words, so two transcripts that
// differ only in punctuation, capitals or Arabic spelling variants are
// scored as equal.

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_INDIC = "۰۱۲۳۴۵۶۷۸۹";
const DECIMAL_MARK = "\u0001";

export function isNumber(token: string): boolean {
  return /^\d+(\.\d+)?$/.test(token);
}

export function tokenise(text: string): string[] {
  let t = text.normalize("NFKC").toLowerCase();

  // Arabic and Persian digits become 0-9.
  t = t.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)));
  t = t.replace(/[۰-۹]/g, (d) => String(PERSIAN_INDIC.indexOf(d)));

  // Remove Arabic vowel marks and the stretching character (tatweel).
  t = t.replace(/[ً-ٰٟـ]/g, "");

  // Common Arabic spelling variants that are not real errors.
  t = t.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

  // Number punctuation: Arabic decimal and thousands marks, then drop
  // thousands separators (18,450.750 becomes 18450.750).
  t = t.replace(/٫/g, ".").replace(/٬/g, ",");
  t = t.replace(/(\d),(?=\d{3}(?!\d))/g, "$1");

  // Per cent written three ways.
  t = t.replace(/[%٪]/g, " percent ");
  t = t.replace(/\bper cent\b/g, "percent");
  t = t.replace(/(بالمئه|بالمائه|في المئه|في المائه)/g, " percent ");

  // Keep the decimal point inside numbers, drop all other punctuation.
  t = t.replace(/(\d)\.(?=\d)/g, `$1${DECIMAL_MARK}`);
  t = t.replace(/[^\p{L}\p{N}\u0001]+/gu, " ");
  t = t.replaceAll(DECIMAL_MARK, ".");

  // "الSTP" and "ال STP" should score the same: split where Arabic
  // letters touch Latin letters or digits.
  t = t.replace(/(\p{Script=Arabic})(?=[a-z0-9])/gu, "$1 ");
  t = t.replace(/([a-z0-9])(?=\p{Script=Arabic})/gu, "$1 ");

  return t
    .split(/\s+/)
    .filter((tok) => tok.length > 0)
    // A lone "ال" is the Arabic "the" detached from an English word.
    .filter((tok) => tok !== "ال")
    // 6980.250 and 6980.25 are the same number.
    .map((tok) => (isNumber(tok) ? String(Number.parseFloat(tok)) : tok));
}
