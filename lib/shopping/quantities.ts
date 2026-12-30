import { readUnit, type IngredientAmount } from "@/lib/ingredients";
import { plural } from "@/lib/ingredients/words";

const SEPARATOR = " + ";
const AMOUNT = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/i;
const NEVER_PLURAL = new Set(["g", "ml", "kg", "l", "tsp", "tbsp", "oz", "lb"]);

/** "300g", "1.5kg", "2 tins", or plain "2". You can't buy part of an egg, so amounts round up. */
export function formatQuantity(amount: number, unit = ""): string {
  if ((unit === "g" || unit === "ml") && amount >= 1000) return `${Math.ceil(amount / 10) / 100}${unit === "g" ? "kg" : "l"}`;
  const whole = Math.ceil(Number(amount.toFixed(3))); // 0.1 + 0.2 must not round up on its last decimal
  if (unit.length <= 2) return `${whole}${unit}`;
  return `${whole} ${whole === 1 || NEVER_PLURAL.has(unit) ? unit : plural(unit)}`;
}

const FRACTIONS: Record<number, string> = { 0.25: "¼", 0.5: "½", 0.75: "¾" };

/** An amount to cook with, which must not be rounded up: "1300g", "7½ tsp", "½". */
function cookingQuantity(amount: number, unit: string): string {
  const rounded = Number(amount.toFixed(2));
  const whole = Math.floor(rounded);
  const fraction = FRACTIONS[Number((rounded - whole).toFixed(2))];
  if (unit === "g" || unit === "ml") return `${rounded}${unit}`;
  const number = fraction ? `${whole || ""}${fraction}` : String(rounded);
  return unit ? `${number} ${rounded <= 1 || NEVER_PLURAL.has(unit) ? unit : plural(unit)}` : number;
}

/** Adds up a recipe's own amounts. Teaspoons and tablespoons are left as they are. */
export function formatForCooking(amounts: IngredientAmount[]): string {
  const totals = new Map<string, number>();
  for (const { amount, unit } of amounts) totals.set(unit, (totals.get(unit) ?? 0) + amount);
  return [...totals].map(([unit, amount]) => cookingQuantity(amount, unit)).join(SEPARATOR);
}

/** Adds amounts up. Ones that don't share a unit are kept side by side, such as "200g + 1 tin". */
export function formatAmounts(amounts: IngredientAmount[]): string | null {
  const totals = new Map<string, number>();
  for (const { amount, unit } of amounts) totals.set(unit, (totals.get(unit) ?? 0) + amount);
  if (totals.has("tsp") && totals.has("tbsp")) {
    totals.set("tbsp", totals.get("tbsp")! + totals.get("tsp")! / 3);
    totals.delete("tsp");
  }
  return [...totals].map(([unit, amount]) => formatQuantity(amount, unit)).join(SEPARATOR) || null;
}

function parse(quantity: string | null): { amounts: IngredientAmount[]; other: string[] } {
  const amounts: IngredientAmount[] = [];
  const other: string[] = [];
  for (const part of quantity?.split(SEPARATOR) ?? []) {
    const found = AMOUNT.exec(part.trim());
    const [unit, times] = found?.[2] ? readUnit(found[2]) ?? [found[2].toLowerCase(), 1] : ["", 1];
    if (found) amounts.push({ amount: Number(found[1]) * times, unit });
    else other.push(part);
  }
  return { amounts, other };
}

export function addQuantities(a: string | null, b: string | null): string | null {
  if (!a || !b) return a || b;
  const [first, second] = [parse(a), parse(b)];
  return [formatAmounts([...first.amounts, ...second.amounts]), ...new Set([...first.other, ...second.other])].filter(Boolean).join(SEPARATOR);
}

/** True when `wanted` is more than was already bought. */
export function needsMore(bought: string | null, wanted: string | null): boolean {
  if (!bought) return false;
  const had = new Map(parse(bought).amounts.map(({ amount, unit }) => [unit, amount]));
  return parse(wanted).amounts.some(({ amount, unit }) => amount > (had.get(unit) ?? 0));
}
