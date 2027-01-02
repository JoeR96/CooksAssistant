import { nameKey } from "./index";

/** Kcal and grams of protein, carbohydrate and fat. */
export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** What 100g of an ingredient has, as bought and uncooked, and how many grams its other measures weigh. */
export interface Figures extends Macros {
  weights: Record<string, number>;
  /** A seasoning or garnish, so a recipe that gives no amount for it has used next to nothing. */
  trace: boolean;
}

/**
 * Typical figures for ordinary ingredients, rounded from food tables and UK supermarket labels. They are close
 * enough for any brand of onions or rice. Where the brand matters, the user's own label figures
 * (`ingredients.label`) replace them.
 *
 * Each line is names: kcal, protein, carbs, fat per 100g, then weights in grams. "each" is one of it, and "ml" is
 * 1ml (1 when left out), which also gives spoons and cups. "cooked" is how much uncooked food is in 1g cooked.
 */
const FIGURES = `
Apples: 52 0.3 12 0.1 each=150
Asparagus: 25 2.9 2 0.6 each=20
Aubergines: 25 1 3 0.2 each=300
Avocados: 190 1.9 1.9 19 each=150
Bananas: 89 1.1 20 0.3 each=110
Beansprouts: 30 3 4 0.2
Beetroot: 43 1.7 8 0.1 each=80
Blueberries: 57 0.7 12 0.3
Broccoli, Tenderstem broccoli: 34 3.5 3 0.5 each=300 head=300
Brussels sprouts: 43 3.5 4 1.4 each=15
Butternut squash: 40 1 8 0.1 each=800
Cabbage, Kale, Pak choi: 27 2 4 0.3 each=500
Carrots: 41 0.7 8 0.3 each=80
Cauliflower: 30 2.5 4 0.4 each=600 head=600
Celery: 10 0.5 1 0.2 each=40 stick=40
Cherry tomatoes: 20 1 3 0.3 each=15
Tomatoes: 20 0.8 3.3 0.2 each=100
Chillies, Red chillies, Green chillies, Scotch bonnet chillies, Jalapenos: 30 1.8 4 0.4 each=12
Courgettes: 18 1.5 2 0.3 each=200
Cucumbers: 15 0.9 1.5 0.1 each=350
Garlic: 110 6 18 0.5 each=4 clove=4 bulb=40
Ginger: 60 1.7 10 0.8 knob=15 each=15
Garlic paste, Ginger paste: 130 2.5 13 7
Green beans: 27 1.8 3.5 0.3
Leeks: 30 1.5 4 0.4 each=150
Lemons, Limes: 25 0.8 4 0.3 each=60
Lemon juice, Lime juice: 22 0.4 2.5 0.1 each=40
Lettuce, Rocket: 15 1.2 1.6 0.3 each=300 handful=20 bag=100
Mangoes: 60 0.8 14 0.4 each=200
Mushrooms, Chestnut mushrooms: 20 2.2 0.5 0.4 each=15
Onions, Red onions: 38 1.1 8 0.1 each=130
Oranges: 45 0.9 9 0.1 each=150
Parsnips: 68 1.7 13 1.1 each=120
Peas: 75 5.4 9.5 1 
Peppers, Red peppers, Green peppers, Yellow peppers: 28 1 5 0.3 each=150
Pineapple: 50 0.5 12 0.1 each=900
Plantain: 122 1.3 30 0.4 each=180
Potatoes, New potatoes: 77 2 17 0.1 each=180
Raspberries: 40 1.3 5 0.5
Shallots: 50 1.8 9 0.1 each=30
Spinach: 23 2.8 1.5 0.5 handful=30 bag=240
Spring onions: 30 1.8 4 0.4 each=15 bunch=100
Strawberries: 33 0.7 6.5 0.3 each=15
Swede: 30 0.8 5 0.2 each=600
Sweet potatoes: 86 1.5 19 0.1 each=200
Sweetcorn: 85 2.8 15 1.3 tin=165 each=150
Basil, Chives, Coriander, Dill, Mint, Parsley, Rosemary, Thyme: 35 3 3 0.8 ml=0.25 handful=15 bunch=30 sprig=1 each=1
Bacon: 215 16 0.3 17 each=30 rasher=30
Beef mince: 175 20 0 10.5
Lean beef mince: 124 21 0 4.5
Topside beef: 130 22.5 0 4.5
Beef brisket: 200 19 0 14
Sirloin steak, Steak: 190 22 0 11.5 each=227
Chicken breast: 106 24 0 1.1 each=170
Chicken thighs: 135 19.5 0 6.3 each=100
Chicken mince: 130 20 0 5.5
Turkey mince: 120 22 0 3.5
Turkey breast steaks: 107 24 0 1 each=125
Whole chicken: 130 12 0 9 each=1500
Chorizo: 455 24 3 39
Cod fillets: 78 18 0 0.7 each=140
Duck breast: 210 18 0 15 each=180
Gammon: 140 20 1 6.5 slice=50 each=225
Ham: 110 20 1 3 slice=25 each=25
King prawns, Prawns: 75 17 0.2 0.7
Lamb mince: 220 19 0 16
Nduja: 500 13 3 49
Pork belly: 270 18 0 22
Pork mince: 165 20 0 9.5
Salmon fillets: 210 20 0 14.5 each=125
Sausages: 260 14 6 20 each=57
Butter: 740 0.6 0.6 82 knob=10 stick=113
Light butter: 350 0.5 0.5 39 knob=10
Buttermilk: 45 3.5 5 1
Cheddar: 416 25 0.1 35 ml=0.45 slice=25
Light cheddar: 310 28 0.1 22 ml=0.45 slice=25
Cheese, Comte, Fleur des Alpes: 410 27 0.5 34 ml=0.45 slice=25
Blue stilton: 410 24 0.1 35 ml=0.5
Mozzarella: 280 19 1.5 22 ml=0.45 each=125
Parmesan: 400 33 0 30 ml=0.4
Feta: 275 16 1 23 each=200 pack=200
Halloumi: 320 22 2 25 each=225 pack=225
Cream cheese, Garlic and herb cream cheese: 230 5.5 4 21
Light cream cheese: 105 8 5 6
Creme fraiche: 300 2.2 2.5 31
Double cream: 467 1.5 1.6 50
Single cream: 190 3 4 18
Soured cream: 190 2.9 3.8 18
Eggs: 131 12.6 0.2 9 each=57
Egg yolk: 322 16 1 28 each=18
Egg white: 50 11 0.5 0.1 each=33
Greek yoghurt: 125 5 5 9.5
Yoghurt: 80 4.5 6 3.5
Low-fat yoghurt: 57 5 7 0.8
Skyr: 62 10.5 4 0.2
Milk, Semi-skimmed milk: 50 3.6 4.8 1.8
Whole milk: 65 3.5 4.7 3.6
Skimmed milk: 35 3.6 5 0.1
Almond milk: 15 0.5 0.3 1.2
Evaporated milk: 160 8.2 11.5 9
Light evaporated milk: 108 7.5 10.5 4
Bagels: 260 10 50 1.7 each=85
Bread: 235 9 44 2 each=40 slice=40
Sourdough bread: 245 9 48 1.3 slice=55 each=55
Burger buns: 270 9 46 5 each=60
Naan: 290 9 48 7 each=130
Ciabatta rolls: 265 9 48 3.5 each=90
Tortilla wraps: 300 8 50 7.5 each=62
Low-carb wraps: 240 12 20 8 each=45
Almonds: 610 21 7 53
Cashews: 580 18 23 47
Basmati rice, Long grain rice, Rice, Risotto rice: 352 8 77 1 ml=0.8 cooked=0.37
Couscous: 360 12 72 1.5 ml=0.75 cooked=0.4
Quinoa: 360 14 62 6 ml=0.72 cooked=0.35
Pasta, Macaroni, Orzo, Penne, Spaghetti: 355 12.5 71 1.5 ml=0.8 cooked=0.42
Tagliatelle: 275 11 50 3 
Noodles, Egg noodles: 350 12 69 2.5 each=65 cooked=0.4
Porridge oats: 372 11 60 8 ml=0.4
Flour, Self raising flour: 350 10 72 1.3 ml=0.53
Cornflour: 355 0.5 87 0.5 ml=0.55
Breadcrumbs, Panko breadcrumbs: 360 11 73 2.5 ml=0.35
Lentils, Red lentils: 340 24 54 1.5 ml=0.8 cooked=0.4
Black beans, Butter beans, Chickpeas, Kidney beans: 115 7.5 16 1.8 tin=240
Beef stock, Chicken stock, Vegetable stock: 5 0.4 0.5 0.2
Beef stock cubes, Chicken stock cubes, Vegetable stock cubes: 290 11 30 14 each=10
Tinned chopped tomatoes: 22 1.1 3.8 0.1 tin=400
Passata: 30 1.4 5 0.2 jar=680
Tomato puree: 90 4.5 16 0.3
Sun-dried tomatoes: 200 4 12 14
Tinned tuna: 110 25 0 0.8 tin=102
Coconut milk: 170 1.3 3 17 tin=400
Hummus: 290 7 11 24
Peanut butter: 610 26 13 49
Biscoff biscuits: 484 4.9 72.6 19 each=7.8
Biscoff spread: 584 2.9 57 38.1
Chocolate, Milk chocolate: 535 7.5 57 30 each=100
Dark chocolate: 570 8 35 42 each=100
Cocoa powder, Dark cocoa powder: 340 22 14 20 ml=0.45
Protein powder, Vanilla protein powder, Biscoff protein powder: 390 76 8 6 scoop=30 each=30 ml=0.45
Chocolate protein shake: 45 7.5 2 0.7
High-protein chocolate milk: 62 5.5 5.5 2
Honey: 320 0.4 80 0 ml=1.4
Maple syrup: 265 0 67 0 ml=1.3
Sugar, Brown sugar, Caster sugar, Icing sugar: 400 0 100 0 ml=0.85
Fig and honey chutney: 230 0.8 55 0.5 ml=1.2
Olive oil, Extra virgin olive oil, Sesame oil, Sunflower oil, Vegetable oil: 890 0 0 99 ml=0.92
Mayonnaise: 720 1 1.5 79
Light mayonnaise: 270 0.7 7 26
Tomato ketchup: 102 1.2 23 0.1 ml=1.1
Reduced-sugar ketchup: 60 1.5 11 0.1 ml=1.1
BBQ sauce: 150 0.8 35 0.3 ml=1.1
Reduced-sugar BBQ sauce: 75 1 16 0.3 ml=1.1
Buffalo hot sauce: 30 0.8 3 1.5
Chilli garlic sauce: 110 1.5 24 0.5 ml=1.1
Chipotle paste: 130 2 16 6 ml=1.1
Gochujang: 200 4.5 43 1 ml=1.2
Hoisin sauce: 220 3 45 3 ml=1.2
Sriracha: 110 1.5 23 1 ml=1.1
Fish sauce: 60 10 4 0 ml=1.1
Soy sauce, Dark soy sauce, Light soy sauce: 70 7 9 0 ml=1.1
Peri peri marinade, Peri peri sauce: 90 1 7 6
Dijon mustard, Mustard: 145 7 5 10
Rice vinegar: 20 0 2 0
White wine: 75 0.1 1 0
Kimchi: 30 1.5 4 0.4
Frozen chips: 145 2.5 24 4
Sesame seeds, Black sesame seeds: 600 20 7 52 ml=0.6 trace
Cinnamon, Cardamom, Cumin, Cumin seeds, Curry powder, Garam masala, Turmeric, Sumac, Chinese five-spice, Ground coriander, Ground ginger, Chilli flakes, Chilli powder, Paprika, Smoked paprika, Garlic powder, Onion powder, Peri peri rub: 320 13 50 7 ml=0.5 trace
Dried basil, Dried oregano, Dried parsley, Dried rosemary, Dried thyme, Italian herbs: 270 10 35 6 ml=0.2 trace
Salt, Sea salt, Black pepper, Water, Bay leaves, Bicarbonate of soda, Baking powder, Cooking spray, Xanthan gum, Monk fruit sweetener, Sugar-free syrup, Vanilla extract: 0 0 0 0 each=1 trace
`;

const byKey = new Map<string, Figures>();
for (const line of FIGURES.trim().split("\n")) {
  const [names, figures] = line.split(":");
  const parts = figures.trim().split(/\s+/);
  const [calories, protein, carbs, fat] = parts.map(Number);
  const weights = Object.fromEntries(parts.filter((part) => part.includes("=")).map((part) => part.split("=")).map(([unit, grams]) => [unit === "each" ? "" : unit, Number(grams)]));
  // A spoonful of something this light adds nothing that shows in a portion.
  const trace = parts.includes("trace") || calories <= 60;
  for (const name of names.split(",")) byKey.set(nameKey(name), { calories, protein, carbs, fat, weights, trace });
}

/** The usual figures for a name, or none when the app doesn't know the food. */
export const standardFigures = (name: string): Figures | undefined => byKey.get(nameKey(name));

const IN_ML: Record<string, number> = { ml: 1, tsp: 5, tbsp: 15, cup: 240 };
const IN_GRAMS: Record<string, number> = { g: 1, oz: 28.35, lb: 453.6, pinch: 0.3, dash: 0.6 };

/** How many grams an amount weighs, or null when nothing says. */
export function gramsOf({ amount, unit }: { amount: number; unit: string }, weights: Record<string, number>): number | null {
  const one = weights[unit] ?? IN_GRAMS[unit] ?? (IN_ML[unit] && IN_ML[unit] * (weights.ml ?? 1));
  return one === undefined ? null : amount * one;
}
