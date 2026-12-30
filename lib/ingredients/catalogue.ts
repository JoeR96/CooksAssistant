/**
 * What the app knows about ingredient names before it looks at the user's own catalogue, which is in the
 * `ingredients` table. It names new entries there and spots two names for one thing. Each line is the name shown on the shopping list, then any other names
 * for the same thing. Plurals, capitals and small misspellings match by themselves, so only list names
 * that are really different. Things you would buy separately, such as red onions and onions, get a line each.
 * Something that isn't here still works: it just matches on its own words.
 */
const CATALOGUE = `
Apples
Asparagus: asparagus spears
Aubergines: eggplant
Avocados
Bananas
Basil: basil leaves
Beansprouts: bean sprouts
Beetroot: beet
Blueberries
Broccoli: broccoli florets, head of broccoli
Tenderstem broccoli: tenderstem, broccolini
Brussels sprouts: sprouts, brussel sprouts
Butternut squash
Cabbage
Carrots
Cauliflower: cauliflower florets
Celery: celery sticks, celery stalks, sticks of celery
Cherry tomatoes
Chillies: chilli peppers
Red chillies: red chilli peppers
Green chillies: green chilli peppers
Scotch bonnet chillies: scotch bonnet, scotch bonnet peppers
Jalapenos: jalapeño, jalapeno peppers, jalapeno chillies
Chives
Coriander: cilantro, coriander leaves, fresh coriander
Courgettes: zucchini
Cucumbers
Dill
Garlic: garlic cloves, cloves of garlic, garlic bulb
Ginger: ginger root, root ginger
Green beans: french beans, string beans
Kale
Leeks
Lemons
Lemon juice: juice of lemon
Lettuce
Limes
Lime juice: juice of lime
Mangoes
Mint: mint leaves
Mushrooms: button mushrooms
Chestnut mushrooms: cremini mushrooms
Onions: white onions, brown onions, yellow onions
Red onions
Oranges
Pak choi: bok choy, pak choy
Parsley: parsley leaves, flat leaf parsley, flat-leaf parsley
Parsnips
Peas: garden peas
Peppers: bell peppers, capsicum
Red peppers: red bell peppers
Green peppers: green bell peppers
Yellow peppers: yellow bell peppers
Pineapple
Plantain
Potatoes: white potatoes
New potatoes: baby potatoes
Raspberries
Rocket: arugula
Rosemary: rosemary sprigs, sprigs of rosemary
Shallots
Spinach: spinach leaves, baby spinach
Spring onions: scallions, green onions, salad onions
Strawberries
Swede: rutabaga
Sweet potatoes
Sweetcorn: corn, corn kernels
Thyme: thyme sprigs, sprigs of thyme, thyme leaves
Tomatoes: salad tomatoes, vine tomatoes
Bacon: bacon rashers, streaky bacon
Beef mince: minced beef, ground beef, mince beef, lean beef mince
Topside beef: beef topside
Beef brisket: brisket
Chicken breast: chicken breast fillets
Chicken thighs: chicken thigh fillets
Whole chicken
Chorizo
Cod fillets: cod
Duck breast
Chicken mince: minced chicken, ground chicken
Gammon: honey-cured gammon, select farms british honey-cured gammon
Ham
King prawns
Lamb mince: minced lamb, ground lamb
Nduja: n'duja
Pork belly
Pork mince: minced pork, ground pork
Prawns: shrimp
Salmon fillets: salmon
Sausages
Sirloin steak: sirloin
Steak
Turkey breast steaks: turkey breast
Turkey mince: minced turkey, ground turkey
Butter: salted butter, unsalted butter, m&s remarksable value salted butter
Light butter
Buttermilk
Cheddar: cheddar cheese
Light cheddar
Blue stilton: stilton
Comte: comte cheese, m&s comte cheese
Fleur des Alpes: m&s fleur des alpes
Cheese
Cream cheese
Light cream cheese
Garlic and herb cream cheese
Creme fraiche: crème fraîche
Double cream: heavy cream, heavy whipping cream, thickened cream
Eggs: free range eggs, free-range eggs, whole eggs, egg yolks, egg whites
Feta: feta cheese
Greek yoghurt: greek yogurt
Halloumi: halloumi cheese
Milk: whole milk, semi skimmed milk, semi-skimmed milk, skimmed milk
Mozzarella: mozzarella cheese
Parmesan: parmesan cheese, parmigiano reggiano, parmigiano
Single cream: light cream
Skyr: danone skyr
Soured cream: sour cream
Yoghurt: yogurt, natural yoghurt, plain yoghurt, natural yogurt, plain yogurt
Low-fat yoghurt: low-fat yogurt, fat-free yoghurt
Bagels
Bread: toast
Burger buns
Naan: naan bread
Ciabatta rolls: ciabatta
Sourdough bread: sourdough, m&s collection crafted sourdough bread
Tortilla wraps: tortillas, wraps, flour tortillas
Low-carb wraps
Almond milk
Almonds
Baking powder
Basmati rice
Bay leaves: bay
BBQ sauce: barbecue sauce, barbeque sauce
Reduced-sugar BBQ sauce: low-sugar bbq sauce
Beef stock: beef broth
Beef stock cubes: beef bouillon cubes
Bicarbonate of soda: baking soda, bicarb
Black beans
Black pepper: ground black pepper, cracked black pepper, pepper
Breadcrumbs: bread crumbs, white breadcrumbs
Panko breadcrumbs: panko
Biscoff biscuits: lotus biscoff biscuits, biscoff cookies
Biscoff protein powder
Biscoff spread
Black sesame seeds: black sesame
Buffalo hot sauce: buffalo sauce
Chilli garlic sauce
Chinese five-spice: five spice, chinese five spice, five-spice
Chipotle paste
Chocolate protein shake
Cooking spray: oil spray, spray oil
White wine: dry white wine
Evaporated milk: light evaporated milk
Garlic paste
Ginger paste
Gochujang: gochujang paste
High-protein chocolate milk
Hoisin sauce
Italian herbs: italian seasoning
Kimchi
Monk fruit sweetener
Peri peri marinade: nando's medium peri peri marinade
Peri peri rub: nando's peri peri rub
Peri peri sauce: nando's sauce
Sriracha
Sugar-free syrup
Sumac
Sun-dried tomatoes: sun-dried tomatoes in oil, sundried tomatoes
Tagliatelle
Vanilla protein powder: vanilla ice cream protein powder
Xanthan gum
Fig and honey chutney: sticky hot honey and fig chutney, m&s sticky hot honey and fig chutney
Brown sugar: light brown sugar, soft brown sugar
Butter beans: lima beans
Cardamom
Cashews: cashew nuts
Caster sugar: superfine sugar
Chicken stock: chicken broth
Chicken stock cubes: chicken bouillon cubes
Chickpeas: garbanzo beans
Chilli flakes: red chilli flakes, dried chilli flakes, crushed chilli flakes, red pepper flakes, crushed red pepper
Chilli powder
Chocolate
Dark chocolate
Milk chocolate
Cinnamon: ground cinnamon
Cocoa powder: cocoa, unsweetened cocoa powder
Dark cocoa powder: black cocoa powder, unsweetened dark cocoa powder
Coconut milk
Cornflour: cornstarch, corn starch
Couscous
Cumin: ground cumin
Cumin seeds
Curry powder
Dijon mustard
Dried basil
Dried oregano: oregano
Dried parsley
Dried rosemary
Dried thyme
Egg noodles
Fish sauce
Flour: plain flour, all purpose flour, all-purpose flour
Garam masala
Garlic powder: garlic granules
Ground coriander: coriander powder
Ground ginger: ginger powder
Honey: clear honey, runny honey
Hummus: houmous
Icing sugar: powdered sugar, confectioners sugar
Kidney beans: red kidney beans
Lentils
Red lentils
Long grain rice
Macaroni
Maple syrup
Mayonnaise: mayo
Light mayonnaise: light mayo
Mustard
Noodles
Olive oil
Extra virgin olive oil
Onion powder: onion granules
Orzo: orzo pasta
Paprika: sweet paprika
Smoked paprika
Pasta: dried pasta
Peanut butter
Penne: penne pasta
Porridge oats: oats, rolled oats, oatmeal
Protein powder: whey protein, whey protein powder
Quinoa
Rice: white rice
Rice vinegar: rice wine vinegar
Risotto rice: arborio rice
Salt: table salt, fine salt, kosher salt
Sea salt: sea salt flakes, maldon salt, maldon sea salt, flaky salt, flaky sea salt
Self raising flour: self-raising flour, self rising flour
Sesame oil: toasted sesame oil
Sesame seeds
Soy sauce: soya sauce
Dark soy sauce
Light soy sauce
Spaghetti
Sugar: white sugar, granulated sugar
Sunflower oil
Tinned chopped tomatoes: chopped tomatoes, tinned tomatoes, diced tomatoes
Tinned tuna
Tomato ketchup: ketchup
Reduced-sugar ketchup
Tomato puree: tomato paste, tomato purée
Passata: tomato passata
Turmeric: ground turmeric
Vanilla extract: vanilla essence, vanilla
Vegetable oil: oil, cooking oil
Vegetable stock: vegetable broth
Vegetable stock cubes: vegetable bouillon cubes
Walnuts
White pepper: ground white pepper
Worcestershire sauce: worcester sauce, worcestershire
Yeast: dried yeast
Frozen chips
Frozen peas
Water
`;

export interface CatalogueEntry {
  name: string;
  otherNames: string[];
}

export const CATALOGUE_ENTRIES: CatalogueEntry[] = CATALOGUE.trim().split("\n").map((line) => {
  const [name, others = ""] = line.split(":");
  return { name: name.trim(), otherNames: others.split(",").map((other) => other.trim()).filter(Boolean) };
});
