// soil.js — one bed's soil: moisture and fertility that carry over between
// days. Watering today still counts tomorrow; compost raises fertility.

function newBedSoil() {
  return { moisture: 35, fertility: 40 };
}

function waterBed(soil, amount) {
  soil.moisture = Math.min(100, soil.moisture + amount);
}

function compostBed(soil, amount) {
  soil.fertility = Math.min(100, soil.fertility + amount);
}

// Overnight drying: soil loses some moisture, more on sunny days.
function dryOutSoil(soil, weather) {
  const loss = weather === 'Sunny' ? 28 : weather === 'Cloudy' ? 18 : weather === 'Rain' ? 0 : 12;
  soil.moisture = Math.max(0, soil.moisture - loss);
  if (weather === 'Rain') soil.moisture = Math.min(100, soil.moisture + 35);
}

// Fertility is slowly eaten by a growing plant.
function feedPlant(soil) {
  soil.fertility = Math.max(0, soil.fertility - 4);
}

function soilMood(soil) {
  if (soil.moisture < 20) return 'Thirsty';
  if (soil.moisture > 85) return 'Soaked';
  if (soil.fertility < 25) return 'Tired soil';
  if (soil.fertility >= 70) return 'Rich soil';
  return 'Healthy';
}

function soilBarColor(value) {
  if (value < 25) return '#d95f43';
  if (value < 55) return '#e8a33d';
  return '#6fbf5a';
}
