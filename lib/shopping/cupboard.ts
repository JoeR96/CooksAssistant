// Things most kitchens already have, such as spices, oils and sauces in jars. A best guess
// from the words, used to mark new catalogue entries as pantry items. The user's own marks count after that.
const CUPBOARD = new RegExp(String.raw`\b(${[
  "salt", "(black|white) pepper", "(?<!in )oil", "cooking spray", "vinegar", "stock( cubes?)?",
  "sugar(?! snap)(?!-)", "honey(?!-)", "syrup", "sweetener", "flour(?! tortilla)", "cornflour", "baking powder", "bicarbonate of soda", "yeast", "xanthan gum", "vanilla extract", "cocoa powder",
  "(soy|hoisin|fish|oyster|worcestershire|hot|peri peri|bbq|chilli garlic) sauce", "sriracha", "gochujang", "ketchup", "mayonnaise", "mustard", "(tomato|garlic|ginger|chipotle|curry) (puree|paste)",
  "(garlic|onion|chilli|curry) powder", "chilli flakes", "cumin( seeds)?", "(?<!sweet )paprika", "turmeric", "cinnamon", "cardamom", "garam masala", "sumac", "(chinese )?five-spice", "ground (ginger|coriander)",
  "dried (basil|oregano|parsley|rosemary|thyme|mixed herbs)", "(italian|mixed) herbs", "bay leaves", "sesame seeds", "rub",
].join("|")})$`, "i");

export const isCupboard = (name: string) => CUPBOARD.test(name.trim());
