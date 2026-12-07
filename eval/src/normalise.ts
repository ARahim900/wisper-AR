// Turns text into a list of comparable words, so two transcripts that
// differ only in punctuation, capitals or Arabic spelling variants are
// scored as equal.

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_INDIC = "۰۱۲۳۴۵۶۷۸۹";
const DECIMAL_MARK = "\u0001";

// Number words that a recogniser may write instead of digits. Only single
// words are mapped ("three" to 3, "ثلاثة" to 3). Compound numbers such as
// "one thousand four hundred" are not rebuilt, so a figure broken into
// pieces still counts as an error. Arabic keys are in normalised spelling
// (ة written as ه, hamza dropped).
const NUMBER_WORDS: Record<string, string> = {
  zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6",
  seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12",
  thirteen: "13", fourteen: "14", fifteen: "15", sixteen: "16",
  seventeen: "17", eighteen: "18", nineteen: "19", twenty: "20", thirty: "30",
  forty: "40", fifty: "50", sixty: "60", seventy: "70", eighty: "80",
  ninety: "90", hundred: "100", thousand: "1000",
  صفر: "0", واحد: "1", واحده: "1", اثنين: "2", اثنان: "2", اثنتين: "2",
  ثلاثه: "3", ثلاث: "3", اربعه: "4", اربع: "4", خمسه: "5", خمس: "5",
  سته: "6", سبعه: "7", ثمانيه: "8", ثماني: "8", تسعه: "9", عشره: "10",
  عشرين: "20", ثلاثين: "30", اربعين: "40", خمسين: "50", ستين: "60",
  سبعين: "70", ثمانين: "80", تسعين: "90", مئه: "100", مائه: "100",
  ميه: "100", الف: "1000",
};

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

  const words = t
    .split(/\s+/)
    .filter((tok) => tok.length > 0)
    // A lone "ال" is the Arabic "the" detached from an English word.
    .filter((tok) => tok !== "ال")
    // "three" and "ثلاثة" are the figure 3.
    .map((tok) => (Object.hasOwn(NUMBER_WORDS, tok) ? NUMBER_WORDS[tok]! : tok));

  // "zero point eight" is the figure 0.8.
  const joined: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const [whole, point, fraction] = [words[i]!, words[i + 1], words[i + 2]];
    if (/^\d+$/.test(whole) && point === "point" && fraction !== undefined && /^\d+$/.test(fraction)) {
      joined.push(`${whole}.${fraction}`);
      i += 2;
    } else {
      joined.push(whole);
    }
  }

  // 6980.250 and 6980.25 are the same number.
  return joined.map((tok) => (isNumber(tok) ? String(Number.parseFloat(tok)) : tok));
}
