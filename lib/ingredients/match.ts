import type { Ingredient } from "@/lib/db/types";
import { nameKey, readIngredients, splitAmount, type IngredientAmount } from ".";
import { closestWord } from "./words";

/** What a line needs from the catalogue. `entry` is null when nothing there fits, and `name` is then what to add. */
export interface Match {
  entry: Ingredient | null;
  name: string;
  amount: IngredientAmount | null;
  /** True when the text is a food the app knows, even if the user's catalogue doesn't have it yet. */
  known: boolean;
}

/** Finds the user's own catalogue entries, by their name or any of their other names. */
export function catalogueMatcher(entries: Ingredient[]) {
  const byKey = new Map<string, Ingredient>();
  for (const entry of entries) for (const other of entry.otherNames) byKey.set(nameKey(other), entry);
  // An entry's own name wins over another entry's other name.
  for (const entry of entries) byKey.set(entry.key, entry);
  const words = new Set([...byKey.keys()].filter((key) => !key.includes(" ")));

  const find = (key: string) => byKey.get(key) ?? (key.includes(" ") ? undefined : byKey.get(closestWord(key, words) ?? "")) ?? null;

  /** One name, such as "Gochujang". */
  const byName = (name: string): Match => {
    const own = byKey.get(nameKey(name));
    if (own) return { entry: own, name: own.name, amount: null, known: true };
    const read = readIngredients(name);
    // "Salt and pepper" is no single ingredient, so the name is taken as given.
    if (read.length !== 1) return { entry: null, name: name.trim(), amount: null, known: false };
    return { entry: find(read[0].key), name: read[0].name, amount: null, known: read[0].known };
  };

  /** A whole line, which can hold more than one ingredient. */
  const byLine = (line: string): Match[] =>
    readIngredients(line).map(({ key, name, known, amount }) => ({ entry: find(key), name, amount, known }));

  return { byName, byLine };
}

/** What a line says apart from the ingredient's name and amount: "sliced", "for the sauce", "semi-skimmed milk". */
export function noteFor(line: string, name: string, isOnlyOne: boolean): string | null {
  if (!isOnlyOne) return line.trim();
  const brackets = [...line.matchAll(/\((.*?)\)/g)].map((found) => found[1]);
  const [written, ...after] = line.replace(/\(.*?\)/g, " ").split(",").map((part) => part.replace(/\s+/g, " ").trim());
  const own = new Set(nameKey(name).split(" "));
  const bare = splitAmount(written).rest;
  // Units after the name, as in "2 garlic cloves", are already in the amount.
  const saysMore = nameKey(bare).split(" ").some((word) => !own.has(word) && !(word === "clove" && own.has("garlic")));
  return [saysMore ? bare : "", ...after, ...brackets].filter(Boolean).join(", ") || null;
}
