// game.js — game state, the day loop and the boot sequence. One state object
// holds the whole garden; endDay advances it and writes the daily report.

function newBed(id, greenhouse) {
  return {
    id, greenhouse: !!greenhouse,
    cropId: null, grown: 0,
    soil: newBedSoil(),
    covered: false, scarecrow: false, hive: false,
    aphids: false, sprayed: false, beeBoost: false,
  };
}

function newGame(seed) {
  const beds = [];
  for (let i = 0; i < 15; i++) beds.push(newBed(i, false));
  beds.push(newBed(15, true));
  return {
    seed: seed || 7,
    day: 1,
    coins: 30,
    reputation: 0,
    barrel: 50,
    beds,
    harvest: {},
    orders: newNeighborOrders(),
    tool: 'water',
    selectedSeed: null,
    tab: 'seeds',
    screen: 'title',
    toast: 'Welcome to the roof garden!',
    totalHarvested: 0,
    harvestedToday: 0,
    soldToday: 0,
    pestHits: 0,
    seasonsPlanted: new Set(),
    medals: [],
    report: null,
    pestFlash: null,
    forceWeather: null,
  };
}

function resetGame(state) {
  const fresh = newGame(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.screen = 'play';
  setToast(state, 'A new season begins. Grandma would be proud.');
}

function setToast(state, text) {
  state.toast = text;
}

// Grow one bed overnight: watered plants grow, thirsty ones stall,
// aphids halve the growth, rich soil is eaten a little.
function growBedOvernight(bed, weather) {
  if (!bed.cropId) return 0;
  const crop = cropById(bed.cropId);
  if (bed.soil.moisture > 20) {
    if (!bed.aphids) bed.grown += 1; // aphids stall growth entirely
    feedPlant(bed.soil);
  }
  dryOutSoil(bed.soil, weather);
  return bed.soil.moisture > 0 ? 1 : 0;
}

function endDay(state) {
  if (state.screen !== 'play') return;
  const weather = weatherToday(state);
  let grew = 0;
  for (const bed of state.beds) grew += growBedOvernight(bed, weather);
  if (weather === 'Rain') state.barrel = Math.min(100, state.barrel + 30);
  if (weather === 'Storm') {
    const hurt = stormDamage(state);
    if (hurt > 0) setToast(state, 'The storm battered ' + hurt + ' bed(s)!');
  }
  const event = rollDailyEvent(state);
  state.report = {
    day: state.day,
    grew,
    harvestedToday: state.harvestedToday,
    soldToday: state.soldToday,
    event,
  };
  state.harvestedToday = 0;
  state.soldToday = 0;
  state.pestFlash = null;
  // Missed deadlines: an order past its day without delivery is lost.
  for (const order of state.orders) {
    if (!order.done && state.day > order.deadline) order.missed = true;
  }
  state.screen = 'report';
  SoundBox.coin();
}

function continueAfterReport(state) {
  if (state.day >= TOTAL_DAYS) {
    state.screen = 'festival';
    checkMedals(state);
    return;
  }
  state.day++;
  state.screen = 'play';
  state.forceWeather = null;
  setToast(state, 'Day ' + state.day + ' — ' + seasonOfDay(state.day) + '. ' + weatherToday(state) + ' today.');
}

// Boot: wire the canvas, the loop and the deterministic shot mode.
function bootGame() {
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');
  const query = parseShotQuery();
  const state = newGame(query.seed);
  window.__gameState = state;
  window.__gameReady = true;
  applyShot(state, query.shot);
  bindInput(canvas, state);
  let tick = 0;
  function frame() {
    tick++;
    renderFrame(ctx, state, MouseState, tick);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', bootGame);
