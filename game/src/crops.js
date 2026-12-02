// crops.js — the fourteen plants of Lantern Roof Garden: their identity,
// growth schedule, price, season bonus and the five visible growth stages.

const CROP_STAGES = ['Sprout', 'Young', 'Teen', 'Flowering', 'Ready'];

const CROP_LIST = [
  { id: 'tomato',     name: 'Tomato',     days: 3, price: 6,  seed: 3, leaf: '#3f9e4d', fruit: '#e8442e', shape: 'fruit',  bonus: 'Summer' },
  { id: 'chili',      name: 'Chili',      days: 4, price: 8,  seed: 3, leaf: '#2f8f3e', fruit: '#d9261c', shape: 'fruit',  bonus: 'Winter' },
  { id: 'carrot',     name: 'Carrot',     days: 3, price: 5,  seed: 2, leaf: '#4caf50', fruit: '#f07f13', shape: 'root',   bonus: 'Spring' },
  { id: 'lettuce',    name: 'Lettuce',    days: 2, price: 4,  seed: 2, leaf: '#7cc24a', fruit: '#a8d94e', shape: 'leaf',   bonus: 'Spring' },
  { id: 'pumpkin',    name: 'Pumpkin',    days: 7, price: 14, seed: 5, leaf: '#3e8e41', fruit: '#f08c0a', shape: 'vine',   bonus: 'Autumn' },
  { id: 'corn',       name: 'Corn',       days: 6, price: 11, seed: 4, leaf: '#57a83c', fruit: '#f2c531', shape: 'tall',   bonus: 'Summer' },
  { id: 'strawberry', name: 'Strawberry', days: 4, price: 9,  seed: 4, leaf: '#2e8b47', fruit: '#e8355f', shape: 'fruit',  bonus: 'Spring' },
  { id: 'sunflower',  name: 'Sunflower',  days: 5, price: 10, seed: 4, leaf: '#4a9e3f', fruit: '#f7c948', shape: 'tall',   bonus: 'Summer' },
  { id: 'lavender',   name: 'Lavender',   days: 6, price: 12, seed: 4, leaf: '#5a7d5a', fruit: '#9b7ede', shape: 'flower', bonus: 'Winter' },
  { id: 'mint',       name: 'Mint',       days: 2, price: 4,  seed: 2, leaf: '#3fae6a', fruit: '#7ddba3', shape: 'herb',   bonus: 'Winter' },
  { id: 'onion',      name: 'Onion',      days: 4, price: 6,  seed: 2, leaf: '#6fae4e', fruit: '#e8dcc8', shape: 'root',   bonus: 'Autumn' },
  { id: 'beans',      name: 'Beans',      days: 3, price: 7,  seed: 3, leaf: '#3f9e4d', fruit: '#7bc043', shape: 'vine',   bonus: 'Summer' },
  { id: 'eggplant',   name: 'Eggplant',   days: 5, price: 9,  seed: 3, leaf: '#4c8a3f', fruit: '#6a3fa0', shape: 'fruit',  bonus: 'Autumn' },
  { id: 'melon',      name: 'Melon',      days: 8, price: 16, seed: 5, leaf: '#3e8e41', fruit: '#8fce62', shape: 'vine',   bonus: 'Summer' },
];

function cropById(id) {
  return CROP_LIST.find((c) => c.id === id) || null;
}

// Growth stage 0..4 from days already grown; stage 4 means ready to harvest.
function growthStage(crop, grownDays) {
  if (!crop) return 0;
  const ratio = Math.min(1, grownDays / crop.days);
  return Math.min(4, Math.floor(ratio * 5));
}

function stageName(stage) {
  return CROP_STAGES[stage] || 'Sprout';
}

function isReady(crop, grownDays) {
  return crop && grownDays >= crop.days;
}

// The three crops whose harvest price is boosted this season.
function seasonBonusCrops(season) {
  return CROP_LIST.filter((c) => c.bonus === season).map((c) => c.id);
}
