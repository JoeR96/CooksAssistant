import { nameKey } from "@/lib/ingredients";
import type { ShoppingListItem } from "@/lib/db/types";
import type { ShoppingItemView } from "@/lib/services/shopping-list-generator";
import { addQuantities } from "./quantities";

/** What a stored item is grouped by: its catalogue entry, or its own words when it has none. */
export const itemKey = ({ ingredientId, name }: Pick<ShoppingListItem, "ingredientId" | "name">) => ingredientId ?? nameKey(name);

/** One line on the page: every item for the same ingredient, whether planned, built or typed in. */
export interface ShoppingLine {
  key: string;
  ids: string[];
  /** The ones that can be removed. Planned items go when the plan changes. */
  ownIds: string[];
  name: string;
  quantity: string | null;
  checked: boolean;
  /** Null for things that aren't in the catalogue, such as kitchen roll. */
  aisle: string | null;
  /** One of the user's pantry items, so it isn't bought unless `needed`. Never set for something the user added. */
  pantry: boolean;
  /** The same for something in the user's freezer. */
  freezer: boolean;
  /** A pantry or freezer item the user has run out of. */
  needed: boolean;
  usedFor: string[];
}

export const lineKey = (ingredient: string, checked: boolean) => `${ingredient}:${checked}`;

export const isToBuy = (line: ShoppingLine) => !line.checked && (!(line.pantry || line.freezer) || line.needed);

/** What is bought and what is still to buy stay apart, so needing more of something ticked shows up. */
export function shoppingLines(items: ShoppingItemView[]): ShoppingLine[] {
  const lines = new Map<string, ShoppingLine>();
  for (const item of items) {
    const key = lineKey(itemKey(item), item.checked);
    const line = lines.get(key) ?? { key, ids: [], ownIds: [], name: item.name, quantity: null, checked: item.checked, aisle: item.aisle, pantry: !item.checked && item.pantry, freezer: !item.checked && item.freezer, needed: false, usedFor: [] };
    line.ids.push(item.id);
    if (!item.fromPlan) line.ownIds.push(item.id);
    line.quantity = addQuantities(line.quantity, item.quantity);
    line.pantry &&= item.fromPlan;
    line.freezer &&= item.fromPlan;
    line.needed ||= item.needed;
    line.usedFor = [...new Set([...line.usedFor, ...item.recipes, ...item.builtFor])];
    lines.set(key, line);
  }
  return [...lines.values()];
}
