// Reads what it can from free-text steps and ingredients.

export const toLines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

const BULLET = /^[-–•*▢☐·]\s*/;

/** One ingredient per line. Leading numbers are amounts, so only bullets are removed. */
export const parseIngredients = (text: string) => toLines(text).map((line) => line.replace(BULLET, "").trim()).filter(Boolean);

/** One step per line, without pasted bullets or step numbers. */
export const parseSteps = (text: string) =>
  toLines(text)
    .map((line) => line.replace(BULLET, "").replace(/^(step\s+\d+\s*[.:)-]?|\d+\s*[.)])(\s+|$)/i, "").trim())
    .filter(Boolean);

export interface Step {
  text: string;
  /** The heading it is under, such as "Make the sauce base". */
  section: string | null;
}

const ENDS_LIKE_A_SENTENCE = /[.!?…)]["'”’]?$/;

/**
 * The steps of a saved method, with headings kept apart. A heading is a short line without closing
 * punctuation. Many methods have no punctuation at all, so this only counts when most lines do.
 */
export function readMethod(text: string): Step[] {
  const lines = toLines(text);
  const punctuated = lines.filter((line) => ENDS_LIKE_A_SENTENCE.test(line)).length;
  const hasHeadings = punctuated * 2 >= lines.length;
  const steps: Step[] = [];
  let section: string | null = null;
  lines.forEach((line, index) => {
    const isHeading = hasHeadings && index < lines.length - 1 && line.length <= 45 && !ENDS_LIKE_A_SENTENCE.test(line);
    if (isHeading) section = line.replace(/:$/, "");
    else steps.push({ text: line, section });
  });
  return steps;
}

const HOURS = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+(?:\.\d+)?)?\s*(?:hours?|hrs?)\b/i;
const MINUTES = /(\d+)(?:\s*(?:-|–|to)\s*\d+)?\s*(?:minutes?|mins?)\b/i;

/** Seconds for the first time a step mentions, or 0. "4-5 minutes" gives 4, so food is checked early. */
export function timerSeconds(text: string): number {
  // "In the last 5 minutes" says when to do something, not how long for.
  const step = text.replace(/\blast\s+\d+\s*(?:minutes?|mins?)\b/gi, "");
  const hours = step.match(HOURS);
  const minutes = step.match(MINUTES);
  if (hours && minutes) {
    // "1 hour 30 minutes" is one time. Otherwise the step has two, and the first counts.
    const gap = step.slice(hours.index! + hours[0].length, minutes.index!);
    if (minutes.index! > hours.index! && /^\s*(and|,)?\s*$/i.test(gap)) return Number(hours[1]) * 3600 + Number(minutes[1]) * 60;
    return minutes.index! < hours.index! ? Number(minutes[1]) * 60 : Number(hours[1]) * 3600;
  }
  if (hours) return Number(hours[1]) * 3600;
  return minutes ? Number(minutes[1]) * 60 : 0;
}

export function durationLabel(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return [hours && `${hours} hour`, minutes && `${minutes} minute`].filter(Boolean).join(" ");
}

export function clock(seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}

const VAGUE = new Set("with and the into from fresh large small chopped sliced minced diced cooked light dark ground plain over halved grated thinly through taste handful pinch each mixed warm more serve until then them".split(" "));
const singular = (word: string) => word.replace(/(?<=[a-z]{3})(?:es|s)$/, "");
const wordsOf = (text: string) => (text.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((word) => !VAGUE.has(word)).map(singular);

/** The ingredients a step seems to use, matched on shared words. */
export function ingredientsForStep(step: string, ingredients: string[]): string[] {
  const inStep = new Set(wordsOf(step));
  return ingredients.filter((ingredient) => {
    const words = wordsOf(ingredient.split(",")[0].replace(/\(.*?\)/g, " "));
    // "chicken stock" is not the chicken.
    if (words.includes("stock") && !inStep.has("stock")) return false;
    return words.some((word) => inStep.has(word));
  });
}
