// weather.js — seasons, daily weather and the 3-day forecast.
// All randomness comes from a seeded generator, so a given seed replays
// the same 28 days every time.

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const WEATHER_KINDS = ['Sunny', 'Cloudy', 'Rain', 'Storm'];

function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / 7) % 4];
}

function seasonDayNumber(day) {
  return ((day - 1) % 7) + 1;
}

// Mulberry32: a small seeded generator; the whole game replays from one seed.
function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Weather for a day, weighted by season: winter is wetter, summer sunnier.
function weatherForDay(day, seed) {
  const rand = makeSeededRandom(seed * 1000 + day * 37 + 11);
  const roll = rand();
  const season = seasonOfDay(day);
  if (season === 'Summer') {
    if (roll < 0.55) return 'Sunny';
    if (roll < 0.78) return 'Cloudy';
    if (roll < 0.93) return 'Rain';
    return 'Storm';
  }
  if (season === 'Winter') {
    if (roll < 0.30) return 'Sunny';
    if (roll < 0.55) return 'Cloudy';
    if (roll < 0.85) return 'Rain';
    return 'Storm';
  }
  if (roll < 0.45) return 'Sunny';
  if (roll < 0.70) return 'Cloudy';
  if (roll < 0.92) return 'Rain';
  return 'Storm';
}

function forecastFor(day, seed, count) {
  const out = [];
  for (let i = 1; i <= count; i++) out.push(weatherForDay(day + i, seed));
  return out;
}

function weatherIcon(weather) {
  if (weather === 'Sunny') return '☀';
  if (weather === 'Cloudy') return '☁';
  if (weather === 'Rain') return '☂';
  return '⛈';
}

// Today's weather for a live state: a screenshot may force one kind.
function weatherToday(state) {
  if (state && state.forceWeather) return state.forceWeather;
  return weatherForDay(state.day, state.seed);
}
