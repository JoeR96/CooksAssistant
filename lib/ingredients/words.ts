/** Words that only differ by where the writer is from, or that don't follow the plural rules below. */
const SAME_WORD: Record<string, string> = {
  chili: "chilli", chilis: "chilli", chilies: "chilli", chile: "chilli", chiles: "chilli", chilly: "chilli", chillies: "chilli",
  leaves: "leaf", loaves: "loaf", halves: "half", cookies: "cookie", brownies: "brownie", smoothies: "smoothie",
};

export const plain = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();

/** "tomatoes", "tomatos" and "tomatoe" all give "tomato". */
export function singular(word: string): string {
  if (SAME_WORD[word]) return SAME_WORD[word];
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word;
  return word
    .replace(/ies$/, "y")
    .replace(/oe?s?$/, "o")
    .replace(/(ch|sh|x|ss)es$/, "$1")
    .replace(/s$/, "");
}

export function plural(word: string): string {
  if (word === "leaf" || word === "loaf") return word.replace(/f$/, "ves");
  if (word === "chilli") return "chillies";
  if (/[^aeiou]y$/.test(word)) return word.replace(/y$/, "ies");
  if (/(tomat|potat|mang)o$/.test(word) || /(ch|sh|x|ss)$/.test(word)) return `${word}es`;
  return `${word}s`;
}

/** Letters added, missed, changed or swapped to get from one word to the other. */
function typos(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j));
  for (let i = 0; i <= a.length; i++) rows[i][0] = i;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** "onoin" for "onion". */
const isSwap = (word: string, other: string) =>
  word.length === other.length && word[0] === other[0] && [...word].sort().join("") === [...other].sort().join("") && typos(word, other) === 1;

/**
 * The known word this is most likely a misspelling of. Short words are left alone, because one letter
 * turns them into another food: "pear" and "peas", or "chips" and "chops". Two swapped letters are safe from five.
 */
export function closestWord(word: string, known: Set<string>): string | null {
  if (known.has(word)) return word;
  const allowed = word.length >= 8 ? 2 : word.length >= 6 ? 1 : 0;
  if (word.length === 5) return [...known].find((other) => isSwap(word, other)) ?? null;
  if (!allowed) return null;
  let best: string[] = [];
  let fewest = allowed + 1;
  for (const other of known) {
    if (other[0] !== word[0] || other.length < 5 || Math.abs(other.length - word.length) > allowed) continue;
    const count = typos(word, other);
    if (count < fewest) [best, fewest] = [[other], count];
    else if (count === fewest && count <= allowed) best.push(other);
  }
  return best.length === 1 ? best[0] : null;
}
