import { addQuantities, formatQuantity } from "./quantities";

/**
 * What the meal builder offers. A Built Meal is not a Recipe: it only exists to put its
 * ingredients on the Shopping List. To offer something new, add it here.
 */

interface Ingredient {
  name: string;
  /** Per serving. Leave out for things bought once whatever the servings, such as curry powder. */
  amount?: number;
  /** "g", "ml" or a singular word such as "tin". Leave out to count them. */
  unit?: string;
  /** Usually already in the cupboard, so it starts unticked. */
  staple?: boolean;
}

export interface MealOption {
  id: string;
  label: string;
  ingredients: Ingredient[];
}

const option = (id: string, label: string, ...ingredients: Ingredient[]): MealOption => ({ id, label, ingredients });
const staple = (name: string): Ingredient => ({ name, staple: true });

const EGG: Ingredient = { name: "Eggs", amount: 1 };
const STEAK: Ingredient = { name: "Sirloin steak", amount: 1 };
const CHIPS: Ingredient = { name: "Frozen chips", amount: 200, unit: "g" };
const TOAST: Ingredient = { name: "Bread", amount: 2, unit: "slice" };
const TUNA: Ingredient = { name: "Tinned tuna", amount: 1, unit: "tin" };

export const REGULARS: MealOption[] = [
  option("tuna-toast", "Tuna on toast", TUNA, TOAST, staple("Mayonnaise"), staple("Butter")),
  option("skyr-biscoff", "Skyr with Biscoff protein", { name: "Danone Skyr yoghurt", amount: 200, unit: "g" }, { name: "Biscoff protein powder", amount: 30, unit: "g" }),
  option("oatmeal-shake", "Oatmeal and protein shake", { name: "Oats", amount: 50, unit: "g" }, { name: "Milk", amount: 500, unit: "ml" }, { name: "Protein powder", amount: 30, unit: "g" }),
  option("steak-egg-chips", "Steak, egg and chips", STEAK, EGG, CHIPS, staple("Olive oil")),
];

export const PROTEINS: MealOption[] = [
  option("chicken", "Chicken", { name: "Chicken breast", amount: 1 }),
  option("steak", "Steak", STEAK),
  option("beef-mince", "Beef mince", { name: "Beef mince", amount: 125, unit: "g" }),
  option("turkey", "Turkey", { name: "Turkey breast steaks", amount: 1 }),
  option("salmon", "Salmon", { name: "Salmon fillets", amount: 1 }),
  option("prawns", "Prawns", { name: "King prawns", amount: 125, unit: "g" }),
  option("tuna", "Tuna", TUNA),
];

export const BASES: MealOption[] = [
  option(
    "jollof", "Jollof rice",
    { name: "Long grain rice", amount: 75, unit: "g" },
    { name: "Tinned chopped tomatoes", amount: 0.5, unit: "tin" },
    { name: "Red peppers", amount: 0.5 },
    { name: "Onions", amount: 0.5 },
    { name: "Scotch bonnet chillies", amount: 0.25 },
    staple("Tomato puree"), staple("Chicken stock cubes"), staple("Curry powder"), staple("Dried thyme"), staple("Bay leaves"),
  ),
  option("rice", "Plain rice", { name: "Long grain rice", amount: 75, unit: "g" }),
  option("chips", "Chips", CHIPS),
  option("potatoes", "Potatoes", { name: "Potatoes", amount: 250, unit: "g" }),
  option("sweet-potato", "Sweet potato", { name: "Sweet potatoes", amount: 1 }),
  option("pasta", "Pasta", { name: "Pasta", amount: 100, unit: "g" }),
  option("toast", "Toast", TOAST),
];

export const EXTRAS: MealOption[] = [
  option("egg", "Egg", EGG),
  option("green-beans", "Green beans", { name: "Green beans", amount: 80, unit: "g" }),
  option("broccoli", "Broccoli", { name: "Broccoli", amount: 80, unit: "g" }),
  option("peas", "Peas", { name: "Frozen peas", amount: 80, unit: "g" }),
  option("spinach", "Spinach", { name: "Spinach", amount: 80, unit: "g" }),
  option("peppers", "Peppers", { name: "Red peppers", amount: 0.5 }),
  option("plantain", "Plantain", { name: "Plantain", amount: 0.5 }),
  option("avocado", "Avocado", { name: "Avocados", amount: 0.5 }),
];

export interface BuiltItem {
  name: string;
  quantity: string | null;
  staple: boolean;
}

/** Everything the picked options need, with an ingredient that two of them share listed once. */
export function itemsFor(options: MealOption[], servings: number): BuiltItem[] {
  const items = new Map<string, BuiltItem>();
  for (const { name, amount, unit, staple: isStaple = false } of options.flatMap((picked) => picked.ingredients)) {
    const quantity = amount === undefined ? null : formatQuantity(amount * servings, unit);
    const same = items.get(name);
    items.set(name, same
      ? { name, quantity: addQuantities(same.quantity, quantity), staple: same.staple && isStaple }
      : { name, quantity, staple: isStaple });
  }
  return [...items.values()];
}

/** "Chicken and jollof rice". Extras are left out unless they are all there is, to keep it short on the list. */
export function mealName(main: MealOption[], extras: MealOption[]): string {
  const words = (main.length > 0 ? main : extras)
    .map(({ label }, index) => (index === 0 ? label : label[0].toLowerCase() + label.slice(1)));
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
