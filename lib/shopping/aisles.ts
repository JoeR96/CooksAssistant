// Ingredients are free text, so the aisle is a best guess from the words. The first match wins,
// which is why "chicken stock" and "black pepper" are caught as cupboard items before meat and veg.
const AISLES: [string, RegExp][] = [
  ["Frozen", /\bfrozen\b/i],
  ["Dairy and eggs", /\bcheese$|\b(cheddar|stilton|comte|fleur des alpes)\b/i],
  ["Cupboard", /\b(stock|sauce|biscuits|spread|chutney|marinade|rub|spray|wine|gum|sweetener|gochujang|sriracha|kimchi|sumac|five-spice|italian herbs|evaporated milk|protein shake|tagliatelle|oil|vinegar|paste|puree|powder|noodles?|orzo|pasta|spaghetti|penne|macaroni|rice|oats?|quinoa|couscous|lentils?|chickpeas?|(?<!green )beans|flour|cornflour|sugar|honey|syrup|jam|salt|(black|white|ground|cracked) pepper|peppercorns?|(pepper|chill?i) flakes|bicarbonate of soda|cardamom|garam masala|passata|cumin|oregano|paprika|cinnamon|turmeric|ground \w+|cloves$|bay lea(f|ves)|dried|tinned|canned|tins?|chipotle|mirin|furikake|seeds?|vanilla|mayo|mayonnaise|ketchup|mustard|(peanut|almond) butter|(almond|coconut|oat|soya?) milk|almonds?|nuts?|walnuts?|cashews?|pecans?|chocolate|cocoa|yeast|baking|breadcrumbs|protein powder|tagliatelle|linguine|gochujang|sriracha|sumac|sweetener|cooking spray|xanthan gum|five-spice|olives|capers|tahini|hummus)\b/i],
  ["Bakery", /\b(bread|bagels?|tortillas?|wraps?|buns?|rolls?|baguettes?|pittas?|naans?|sourdough|toast)\b/i],
  ["Fruit and veg", /\b(beansprouts|beetroot|brussels sprouts|cauliflower|jalapenos?|chives|pak choi|parsnips?|pineapples?|raspberr(y|ies)|swedes?|sweetcorn|green beans|garlic|butternut|lettuce|spring onions?|onions?|shallots?|carrots?|(red|green|yellow|bell|sweet) peppers?|peppers|potato(es)?|tomato(es)?|broccoli|tenderstem|spinach|kale|cabbage|courgettes?|aubergines?|mushrooms?|cucumbers?|celery|leeks?|avocados?|lemons?|limes?|(lemon|lime) juice|ginger|chill?i(es)?|plantains?|parsley|coriander|basil|mint|thyme|rosemary|dill|apples?|bananas?|berr(y|ies)|strawberr(y|ies)|blueberr(y|ies)|oranges?|mango(es)?|corn|peas|asparagus|rocket|salad|herbs?)\b/i],
  ["Meat and fish", /\b(chicken|nduja|beef|brisket|pork|bacon|gammon|ham|sausages?|chorizo|lamb|mince|turkey|duck|steaks?|salmon|cod|tuna|prawns?|fish|fillets?)\b/i],
  ["Dairy and eggs", /\b(milk|buttermilk|yogh?urt|skyr|cheese|cheddar|mozzarella|parmesan|feta|halloumi|butter|cream|creme|eggs?)\b/i],
];

export const OTHER_AISLE = "Everything else";
export const AISLE_ORDER = ["Fruit and veg", "Bakery", "Meat and fish", "Dairy and eggs", "Cupboard", "Frozen", OTHER_AISLE] as const;

export function aisleFor(ingredient: string): string {
  // Preparation notes after a comma or in brackets describe the item, not where to find it.
  const name = ingredient.replace(/\(.*?\)/g, " ").split(",")[0].trim();
  const match = (text: string) => AISLES.find(([, words]) => words.test(text))?.[0];
  return match(name.replace(/\bcloves (of )?garlic\b/i, "garlic")) ?? match(ingredient) ?? OTHER_AISLE;
}
