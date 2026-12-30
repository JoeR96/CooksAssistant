import { readIngredients, readShoppingText } from "@/lib/ingredients";
import type { ShoppingListItem } from "@/lib/db/types";
import type { ShoppingItemView } from "@/lib/services/shopping-list-generator";
import { isCupboard } from "./cupboard";
import { addQuantities, formatAmounts } from "./quantities";

export const MAX_NAME = 255; // shopping_list_items.name

/** Which ingredient a stored item is. Older items hold the whole text, such as "2 tomatoes, diced". */
export function readItem({ name, quantity, fromPlan }: Pick<ShoppingListItem, "name" | "quantity" | "fromPlan">) {
  const all = fromPlan ? readIngredients(name) : [];
  const { key, name: found, amount } = all.length === 1 ? all[0] : readShoppingText(name);
  return { key, name: found.slice(0, MAX_NAME), quantity: quantity ?? (amount && formatAmounts([amount])) };
}

/** One line on the page: every item for the same ingredient, whether planned, built or typed in. */
export interface ShoppingLine {
  key: string;
  ids: string[];
  /** The ones that can be removed. Planned items go when the plan changes. */
  ownIds: string[];
  name: string;
  quantity: string | null;
  checked: boolean;
  /** Only typed in, so not needed for any meal. */
  typedIn: boolean;
  /** Probably in the kitchen already, so it isn't bought unless `needed`. Never set for something the user added. */
  cupboard: boolean;
  /** A cupboard item the user has run out of. */
  needed: boolean;
  usedFor: string[];
}

export const lineKey = (ingredient: string, checked: boolean) => `${ingredient}:${checked}`;

export const isToBuy = (line: ShoppingLine) => !line.checked && (!line.cupboard || line.needed);

/** What is bought and what is still to buy stay apart, so needing more of something ticked shows up. */
export function shoppingLines(items: ShoppingItemView[]): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  for (const item of items) {
    const { key: ingredient, name, quantity } = readItem(item);
    const key = lineKey(ingredient, item.checked);
    const line = lines.get(key) ?? { key, ids: [], ownIds: [], name, quantity: null, checked: item.checked, typedIn: true, cupboard: !item.checked && isCupboard(name), needed: false, usedFor: [] };
    line.ids.push(item.id);
    if (!item.fromPlan) line.ownIds.push(item.id);
    line.quantity = addQuantities(line.quantity, quantity);
    line.typedIn &&= !item.fromPlan && item.builtFor.length === 0;
    line.cupboard &&= item.fromPlan;
    line.needed ||= item.needed;
    line.usedFor = [...new Set([...line.usedFor, ...item.recipes, ...item.builtFor])];
    lines.set(key, line);
  }
  return [...lines.values()];
}
