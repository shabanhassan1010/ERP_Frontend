// Two kinds of marks inside a text, so a sentence stays ONE text and each language can order its words freely.

// Bold. <app-rich-text> turns it into <strong>. The two characters are private ones that nobody can type.
export const BOLD_START = '\uE000';
export const BOLD_END = '\uE001';
export const bold = (text: string): string => BOLD_START + text + BOLD_END;

// A name in the other direction inside a sentence, such as "IT (old)" in an Arabic one. Without this the
// browser puts the bracket or the full stop at the wrong side. It does the same as <bdi>, but also works in
// a title, an <option> and an aria-label. A name that already fits the sentence stays as it is.
const RTL_LETTER = /[\u0590-\u08FF]/;
const ONLY_RTL = /^[\u0600-\u06FF\s]*$/;
const isolate = (text: string): string => `\u2068${text}\u2069`;

export const inEnglish = (text: string | null | undefined): string => {
  const name = text ?? '';
  return RTL_LETTER.test(name) ? isolate(name) : name;
};

export const inArabic = (text: string | null | undefined): string => {
  const name = text ?? '';
  return ONLY_RTL.test(name) ? name : isolate(name);
};
