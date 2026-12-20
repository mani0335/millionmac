// Photos of the foods in the library, shipped with the app so they show on every phone and offline.

const photos: Record<string, number> = {
  "egg": require("../assets/foods/egg.jpg"),
  "chicken-breast": require("../assets/foods/chicken-breast.jpg"),
  "salmon": require("../assets/foods/salmon.jpg"),
  "tofu": require("../assets/foods/tofu.jpg"),
  "milk": require("../assets/foods/milk.jpg"),
  "greek-yogurt": require("../assets/foods/greek-yogurt.jpg"),
  "curd": require("../assets/foods/curd.jpg"),
  "lentils": require("../assets/foods/lentils.jpg"),
  "chickpeas": require("../assets/foods/chickpeas.jpg"),
  "kidney-beans": require("../assets/foods/kidney-beans.jpg"),
  "mung-beans": require("../assets/foods/mung-beans.jpg"),
  "soybeans": require("../assets/foods/soybeans.jpg"),
  "peanut-butter": require("../assets/foods/peanut-butter.jpg"),
  "oats": require("../assets/foods/oats.jpg"),
  "white-rice": require("../assets/foods/white-rice.jpg"),
  "brown-rice": require("../assets/foods/brown-rice.jpg"),
  "chapati": require("../assets/foods/chapati.jpg"),
  "whole-wheat-bread": require("../assets/foods/whole-wheat-bread.jpg"),
  "sweet-potato": require("../assets/foods/sweet-potato.jpg"),
  "potato": require("../assets/foods/potato.jpg"),
  "banana": require("../assets/foods/banana.jpg"),
  "apple": require("../assets/foods/apple.jpg"),
  "orange": require("../assets/foods/orange.jpg"),
  "mango": require("../assets/foods/mango.jpg"),
  "almonds": require("../assets/foods/almonds.jpg"),
  "walnuts": require("../assets/foods/walnuts.jpg"),
  "peanuts": require("../assets/foods/peanuts.jpg"),
  "pumpkin-seeds": require("../assets/foods/pumpkin-seeds.jpg"),
  "olive-oil": require("../assets/foods/olive-oil.jpg"),
  "ghee": require("../assets/foods/ghee.jpg"),
  "spinach": require("../assets/foods/spinach.jpg"),
  "broccoli": require("../assets/foods/broccoli.jpg"),
  "carrot": require("../assets/foods/carrot.jpg"),
  "cucumber": require("../assets/foods/cucumber.jpg"),
  "beetroot": require("../assets/foods/beetroot.jpg"),
  "tomato": require("../assets/foods/tomato.jpg"),
};

/** The photo for a food, or undefined for a food this version of the app has no photo of. */
export function foodPhoto(slug: string): number | undefined {
  return photos[slug];
}
