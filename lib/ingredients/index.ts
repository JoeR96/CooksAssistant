import { CATALOGUE_ENTRIES } from "./catalogue";
import { closestWord, plain, plural, singular } from "./words";

/**
 * Turns the free text of an ingredient ("2 large tomatos, diced") into the one ingredient it means
 * ("Tomatoes") and an amount. Everything that compares ingredients goes through here.
 */

export interface IngredientAmount {
  amount: number;
  /** Singular, such as "tin", or "" for a plain count. Weights are in "g" and volumes in "ml". */
  unit: string;
}

export interface ReadIngredient {
  /** The same for every way of writing one ingredient. */
  key: string;
  /** The catalogue's name, or the text's own words if the catalogue doesn't have it. */
  name: string;
  known: boolean;
  amount: IngredientAmount | null;
}

const UNITS: Record<string, [unit: string, times: number]> = {};
const addUnit = (unit: string, times: number, ...words: string[]) => words.forEach((word) => { UNITS[word] = [unit, times]; });
addUnit("g", 1, "g", "gram", "grams", "gm", "gms");
addUnit("g", 1000, "kg", "kgs", "kilo", "kilos");
addUnit("ml", 1, "ml", "mls");
addUnit("ml", 1000, "l", "litre", "litres", "liter", "liters");
addUnit("tsp", 1, "tsp", "tsps", "teaspoon", "teaspoons");
addUnit("tbsp", 1, "tbsp", "tbsps", "tbs", "tablespoon", "tablespoons");
addUnit("oz", 1, "oz", "ounce", "ounces");
addUnit("lb", 1, "lb", "lbs", "pound", "pounds");
addUnit("tin", 1, "tin", "tins", "can", "cans");
addUnit("pack", 1, "pack", "packs", "packet", "packets");
for (const unit of ["cup", "slice", "clove", "scoop", "handful", "pinch", "bunch", "jar", "bag", "sprig", "stick", "rasher", "head", "bulb", "knob", "dash", "piece", "sheet"]) {
  addUnit(unit, 1, unit, plural(unit));
}

/** The unit a word stands for, and how many of it the word is: "kg" is 1000 "g". */
export const readUnit = (word: string): [unit: string, times: number] | undefined => UNITS[word.toLowerCase()];

const FRACTIONS: Record<string, string> = { "½": "1/2", "¼": "1/4", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8" };
const NUMBER = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|\.\d+)`;
const AMOUNT = new RegExp(String.raw`^(${NUMBER})(?:\s*(?:-|–|to)\s*(${NUMBER}))?(?![\d/%])\s*(x\s+)?`, "i");
const SIZE = /^\d+(?:\.\d+)?\s*(?:g|kg|ml|l|oz)\s+(?=(?:tins?|cans?|packs?|packets?|jars?|bags?)\b)/i;

const toNumber = (text: string) =>
  text.trim().split(/\s+/).reduce((sum, part) => {
    const [top, bottom] = part.split("/").map(Number);
    return sum + (bottom ? top / bottom : top);
  }, 0);

/** Splits "1 1/2 tbsp of olive oil" into the amount and "olive oil". A range gives its larger end. */
export function splitAmount(text: string): { amount: IngredientAmount | null; rest: string } {
  let rest = text.replace(/\b(large|small|big|generous) (?=(handful|pinch|knob|bunch|bulb|clove|slice|tin)(e?s)?\b)/i, "").replace(/[½¼¾⅓⅔⅛]/g, (character) => ` ${FRACTIONS[character]}`).trim().replace(/^an?\s+(?=\S)/i, "1 ");
  const found = AMOUNT.exec(rest);
  if (!found) return { amount: null, rest };
  const amount = toNumber(found[2] ?? found[1]);
  rest = rest.slice(found[0].length).replace(SIZE, "");
  const word = /^([a-z]+)\b\.?\s*/i.exec(rest);
  const unit = word && UNITS[word[1].toLowerCase()];
  if (word && unit && rest.length > word[0].length) {
    return { amount: { amount: amount * unit[1], unit: unit[0] }, rest: rest.slice(word[0].length).replace(/^of\s+/i, "") };
  }
  // "7up" is a name, not seven of something.
  if (/^[a-z]/i.test(rest) && !/\s$/.test(found[0])) return { amount: null, rest: text };
  return { amount: { amount, unit: "" }, rest };
}

/** How it is prepared or how big it is, which doesn't change what you buy. */
const DETAIL = new Set(("large medium small big fresh freshly ripe raw chopped diced sliced minced grated crushed peeled finely roughly thinly thickly coarsely "
  + "cubed halved quartered shredded torn melted softened beaten cooked boneless skinless organic leftover cold warm hot heaped level optional extra").split(" "));

const wordsOf = (text: string) => plain(text).split(/[^a-z0-9'&-]+/).filter(Boolean);
/** What an ingredient is matched on, so capitals and plurals make no difference. */
export const nameKey = (name: string) => keyOf(wordsOf(name)) || plain(name);
const keyOf = (words: string[]) => words.map(singular).join(" ");

const byName = new Map<string, string>();
const vocabulary = new Set<string>();
for (const { name, otherNames } of CATALOGUE_ENTRIES) {
  for (const text of [name, ...otherNames]) {
    byName.set(keyOf(wordsOf(text)), name);
    for (const word of wordsOf(text)) vocabulary.add(singular(word));
  }
}

/** The catalogue's name for these words, and the words once their spelling is corrected. */
function lookUp(words: string[]): { name: string; words: string[] } | null {
  const exact = (singulars: string[]) => {
    const name = byName.get(singulars.join(" "));
    return name ? { name, words: singulars } : null;
  };
  const singulars = words.map(singular);
  const found = exact(singulars);
  if (found) return found;
  const corrected = singulars.map((word) => closestWord(word, vocabulary) ?? word);
  return exact(corrected);
}

function identify(text: string, amount: IngredientAmount | null) {
  const words = wordsOf(text);
  const bare = words.filter((word) => !DETAIL.has(word));
  if (bare.length === 0) return { words, match: null, bare: words };

  // One pepper is a vegetable, and so are peppers. Pepper by the spoon or on its own is the spice.
  if (bare.length === 1 && (bare[0] === "peppers" || (bare[0] === "pepper" && amount?.unit === ""))) {
    return { words, bare, match: { name: "Peppers", words: ["pepper"] } };
  }
  const tinned = amount?.unit === "tin" ? lookUp(["tinned", ...words]) ?? lookUp(["tinned", ...bare]) : null;
  if (tinned) return { words, bare, match: { name: tinned.name, words: tinned.words.slice(1) } };
  // Four chopped tomatoes are fresh, but 400g of them come in a tin.
  const match = amount?.unit === "" ? lookUp(bare) ?? lookUp(words) : lookUp(words) ?? lookUp(bare);
  return { words, bare, match };
}

const withoutNotes = (text: string) =>
  text.replace(/\(.*?\)/g, " ").replace(/\b(to taste|to serve|for serving|to garnish|for garnish|as needed|for (the|frying) ?\w*)\s*$/i, " ").replace(/\s+/g, " ").trim();
const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function readOne(text: string): ReadIngredient {
  let { amount, rest } = splitAmount(text.replace(/^(?:the )?(?:juice|zest)(?: and (?:juice|zest))? of (?=an?\b|[\d½¼¾])/i, ""));
  rest = rest.split(",")[0].trim() || rest;
  // "Milk or water" and "olive oil/butter" need only one of the two.
  const either = rest.split(/\s+or\s+|\s*\/\s*/i);
  if (either.length > 1 && identify(either[0], amount).match) rest = either[0];

  if (amount?.unit === "" && /\bgarlic cloves?\b/i.test(rest)) amount = { ...amount, unit: "clove" };
  const { match, bare } = identify(rest, amount);
  if (match) return { key: keyOf(wordsOf(match.name)), name: match.name, known: true, amount };
  return { key: keyOf(bare) || plain(rest), name: capitalised(rest), known: false, amount };
}

/** The separate ingredients in a text, or none unless the catalogue has every one. An amount for all of them says nothing about each. */
function partsOf(text: string, separator: RegExp | string): ReadIngredient[] {
  const parts = text.split(separator).filter(Boolean).map((part) => readOne(part));
  return parts.every((part) => part.known) ? parts : [];
}

/** What a recipe's ingredient line means. "Salt and pepper" gives two, and an empty line none. */
export function readIngredients(line: string): ReadIngredient[] {
  const text = withoutNotes(line) || line.trim();
  if (!text) return [];
  const { amount, rest } = splitAmount(text);
  const whole = readOne(text);
  if (whole.known) {
    // "Salt, pepper" is two things, but "tomatoes, chopped" is one.
    const listed = amount ? [] : partsOf(rest, /\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i);
    return listed.length > 1 ? listed : [whole];
  }
  const parts = partsOf(amount ? rest.split(",")[0] : rest, amount ? /\s+and\s+/i : /\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i);
  if (parts.length > 1) return parts;
  // "Red and green peppers"
  const shared = /^(\w+) and (\w+) (\w+)$/i.exec(rest.split(",")[0].trim());
  const both = shared ? partsOf(`${shared[1]} ${shared[3]}|${shared[2]} ${shared[3]}`, "|") : [];
  return both.length > 1 ? both : [whole];
}

/** Corrects misspelt words in a recipe's ingredient line and leaves the rest as written. */
export function correctSpelling(line: string): string {
  const notes = line.search(/[,(]/);
  const text = notes === -1 ? line : line.slice(0, notes);
  const { amount, rest } = splitAmount(text);
  const { match, words } = identify(rest, amount);
  if (!match) return line;

  let corrected = text;
  for (const word of words) {
    const one = singular(word);
    if (DETAIL.has(word) || word === one || word === plural(one)) {
      if (vocabulary.has(one)) continue;
    }
    const right = closestWord(one, vocabulary);
    if (!right || !match.words.includes(right)) continue;
    // American spellings such as "chili" are not mistakes.
    if (/^chil/.test(word)) continue;
    const spelling = word.endsWith("s") && one !== word ? plural(right) : right;
    corrected = corrected.replace(new RegExp(`\\b${word}\\b`, "i"), (written) => (/^[A-Z]/.test(written) ? capitalised(spelling) : spelling));
  }
  return corrected + (notes === -1 ? "" : line.slice(notes));
}
