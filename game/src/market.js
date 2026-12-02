// market.js — the night-market stall: seed prices, daily harvest prices
// that drift a little each day, and the season bonus.

const SEASON_BONUS_MULT = 1.5;

// A small daily drift so prices feel alive: -20%..+20% by day and crop.
function priceDrift(cropId, day, seed) {
  const rand = makeSeededRandom(seed * 77 + day * 13 + cropId.length * 5);
  return 0.8 + rand() * 0.4;
}

function seedPrice(crop) {
  return crop.seed;
}

// What one harvested unit sells for today.
function sellPrice(crop, day, seed, season) {
  let price = crop.price * priceDrift(crop.id, day, seed);
  if (crop.bonus === season) price *= SEASON_BONUS_MULT;
  return Math.max(1, Math.round(price));
}

// Today's full price board, for the Market tab.
function todaysPrices(day, seed, season) {
  return CROP_LIST.map((crop) => ({
    id: crop.id,
    name: crop.name,
    price: sellPrice(crop, day, seed, season),
    bonus: crop.bonus === season,
  }));
}

function toolPrice(toolId) {
  const prices = {
    compost: 4, cover: 6, hive: 15, scarecrow: 12, spray: 5, shovel: 0, water: 0,
  };
  return prices[toolId] || 0;
}
