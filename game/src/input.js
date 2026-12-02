// input.js — mouse and keyboard: hit-testing against the targets render.js
// rebuilds each frame, and turning clicks into garden actions.

const MouseState = { x: 0, y: 0, inside: false };

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

function hitAt(list, x, y) {
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function bedAt(x, y) {
  const hit = hitAt(HIT.beds, x, y);
  return hit ? hit.id : -1;
}

function useToolOnBed(state, bedId) {
  const bed = state.beds[bedId];
  if (!bed) return;
  if (state.tool === 'water') return waterAction(state, bed);
  if (state.tool === 'shovel') return shovelAction(state, bed);
  if (state.tool === 'compost') return compostAction(state, bed);
  if (state.tool === 'cover') return coverAction(state, bed);
  if (state.tool === 'hive') return hiveAction(state, bed);
  if (state.tool === 'scarecrow') return scarecrowAction(state, bed);
  if (state.tool === 'spray') return sprayAction(state, bed);
  return handAction(state, bed);
}

function waterAction(state, bed) {
  if (state.barrel < 10) { setToast(state, 'The rain barrel is empty! Wait for rain.'); SoundBox.error(); return; }
  if (bed.soil.moisture >= 95) { setToast(state, 'That bed is already soaked.'); return; }
  state.barrel -= 10;
  waterBed(bed.soil, 45);
  SoundBox.water();
  setToast(state, 'Splish! Bed watered. Moisture now ' + Math.round(bed.soil.moisture) + '%.');
}

function shovelAction(state, bed) {
  if (!bed.cropId) { setToast(state, 'Nothing to dig up here.'); return; }
  bed.cropId = null; bed.grown = 0; bed.aphids = false; bed.beeBoost = false;
  SoundBox.click();
  setToast(state, 'Bed cleared.');
}

function compostAction(state, bed) {
  if (state.coins < toolPrice('compost')) { setToast(state, 'Not enough coins for compost.'); SoundBox.error(); return; }
  if (bed.soil.fertility >= 95) { setToast(state, 'This soil is already rich.'); return; }
  state.coins -= toolPrice('compost');
  compostBed(bed.soil, 35);
  SoundBox.plant();
  setToast(state, 'Compost worked in. Fertility now ' + Math.round(bed.soil.fertility) + '%.');
}

function coverAction(state, bed) {
  if (!bed.covered && state.coins < toolPrice('cover')) { setToast(state, 'Not enough coins for a row cover.'); SoundBox.error(); return; }
  if (!bed.covered) state.coins -= toolPrice('cover');
  bed.covered = !bed.covered;
  SoundBox.click();
  setToast(state, bed.covered ? 'Row cover on — this bed is safe from storms and crows.' : 'Row cover removed.');
}

function hiveAction(state, bed) {
  if (bed.hive) { setToast(state, 'A beehive already hums here.'); return; }
  if (state.coins < toolPrice('hive')) { setToast(state, 'Not enough coins for a beehive.'); SoundBox.error(); return; }
  state.coins -= toolPrice('hive');
  bed.hive = true;
  SoundBox.coin();
  setToast(state, 'Beehive placed! Neighbouring beds get +1 yield at harvest.');
}

function scarecrowAction(state, bed) {
  if (bed.scarecrow) { setToast(state, 'A scarecrow already stands here.'); return; }
  if (state.coins < toolPrice('scarecrow')) { setToast(state, 'Not enough coins for a scarecrow.'); SoundBox.error(); return; }
  state.coins -= toolPrice('scarecrow');
  bed.scarecrow = true;
  SoundBox.click();
  setToast(state, 'Scarecrow up! Crows will keep away from this bed.');
}

function sprayAction(state, bed) {
  if (!bed.aphids) { setToast(state, 'No aphids on this bed.'); return; }
  if (state.coins < toolPrice('spray')) { setToast(state, 'Not enough coins for natural spray.'); SoundBox.error(); return; }
  state.coins -= toolPrice('spray');
  bed.aphids = false; bed.sprayed = true;
  SoundBox.plant();
  setToast(state, 'Sprayed! The aphids are gone and the plant can grow again.');
}

function handAction(state, bed) {
  if (state.selectedSeed) return plantAction(state, bed);
  if (!bed.cropId) { setToast(state, 'Empty bed — pick a seed from the shop first.'); return; }
  const crop = cropById(bed.cropId);
  if (!isReady(crop, bed.grown)) {
    setToast(state, crop.name + ' is ' + stageName(growthStage(crop, bed.grown)) + ' — ' + (crop.days - bed.grown) + ' day(s) to go. Keep it watered!');
    return;
  }
  harvestAction(state, bed, crop);
}

function plantAction(state, bed) {
  const crop = cropById(state.selectedSeed);
  if (!crop) return;
  if (bed.cropId) { setToast(state, 'That bed is already planted.'); SoundBox.error(); return; }
  if (state.coins < crop.seed) { setToast(state, 'Not enough coins for ' + crop.name + ' seeds.'); SoundBox.error(); return; }
  state.coins -= crop.seed;
  bed.cropId = crop.id;
  bed.grown = 0;
  bed.aphids = false; bed.beeBoost = false; bed.sprayed = false;
  state.seasonsPlanted.add(seasonOfDay(state.day));
  SoundBox.plant();
  setToast(state, crop.name + ' planted! Ready in ' + crop.days + ' days if watered.');
}

function harvestAction(state, bed, crop) {
  let yieldCount = 1;
  if (bed.beeBoost) yieldCount++;
  if (bed.soil.fertility >= 70) yieldCount++;
  if (bed.hive) yieldCount++;
  const neighbours = neighbourBeds(state, bed.id);
  if (neighbours.some((b) => b.hive)) yieldCount++;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + yieldCount;
  state.totalHarvested += yieldCount;
  state.harvestedToday += yieldCount;
  bed.cropId = null; bed.grown = 0; bed.beeBoost = false;
  SoundBox.harvest();
  setToast(state, 'Harvested ' + yieldCount + '× ' + crop.name + '! It is in your basket.');
}

function neighbourBeds(state, bedId) {
  const bed = state.beds[bedId];
  if (!bed || bed.greenhouse) return [];
  const col = bedId % 5, row = Math.floor(bedId / 5);
  const out = [];
  for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const c = col + dc, r = row + dr;
    if (c >= 0 && c < 5 && r >= 0 && r < 3) out.push(state.beds[r * 5 + c]);
  }
  return out;
}

function basketValue(state) {
  const season = seasonOfDay(state.day);
  let total = 0;
  for (const [id, n] of Object.entries(state.harvest)) {
    total += sellPrice(cropById(id), state.day, state.seed, season) * n;
  }
  return total;
}

function sellAllHarvest(state) {
  const value = basketValue(state);
  if (value <= 0) { setToast(state, 'Basket is empty — nothing to sell.'); return; }
  state.coins += value;
  state.soldToday += value;
  state.harvest = {};
  SoundBox.coin();
  setToast(state, 'Sold the whole basket for $' + value + ' at the night stall!');
}

function handleButton(state, id) {
  if (id === 'start') { state.screen = 'play'; SoundBox.ensure(); SoundBox.startAmbient(); SoundBox.plant(); return; }
  if (id === 'mute') { const m = SoundBox.toggleMute(); setToast(state, m ? 'Sound muted.' : 'Sound on.'); return; }
  if (id === 'endday') { endDay(state); return; }
  if (id === 'continue') { continueAfterReport(state); return; }
  if (id === 'restart') { resetGame(state); return; }
  if (id === 'sellall') { sellAllHarvest(state); return; }
}

function handleCanvasClick(state, x, y) {
  SoundBox.ensure();
  if (state.screen === 'title' || state.screen === 'report' || state.screen === 'festival') {
    const btn = hitAt(HIT.buttons, x, y);
    if (btn) handleButton(state, btn.id);
    return;
  }
  const btn = hitAt(HIT.buttons, x, y);
  if (btn) { handleButton(state, btn.id); return; }
  const tab = hitAt(HIT.tabs, x, y);
  if (tab) { state.tab = tab.id; SoundBox.click(); return; }
  const tool = hitAt(HIT.tools, x, y);
  if (tool) { state.tool = tool.id; state.selectedSeed = null; SoundBox.click(); return; }
  const seed = hitAt(HIT.seeds, x, y);
  if (seed) {
    state.selectedSeed = seed.id;
    state.tool = 'hand';
    SoundBox.click();
    setToast(state, cropById(seed.id).name + ' seeds in hand — click a bed to plant.');
    return;
  }
  const order = hitAt(HIT.orders, x, y);
  if (order) {
    const ord = state.orders.find((o) => o.id === order.id);
    const paid = deliverOrder(ord, state.harvest);
    if (paid) {
      state.coins += paid.coins; state.reputation += paid.rep;
      SoundBox.coin();
      setToast(state, ord.name + ' is delighted! +' + paid.coins + ' coins, +' + paid.rep + ' reputation.');
    } else {
      SoundBox.error();
      setToast(state, 'Not enough ' + cropById(ord.crop).name + ' yet — need ' + ord.qty + '.');
    }
    return;
  }
  const bedId = bedAt(x, y);
  if (bedId >= 0) useToolOnBed(state, bedId);
}

function bindInput(canvas, state) {
  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(canvas, e);
    MouseState.x = p.x; MouseState.y = p.y; MouseState.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { MouseState.inside = false; });
  canvas.addEventListener('click', (e) => {
    const p = canvasPoint(canvas, e);
    MouseState.x = p.x; MouseState.y = p.y;
    handleCanvasClick(state, p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') { SoundBox.toggleMute(); }
    if (e.key === '1') state.tool = 'hand';
    if (e.key === '2') state.tool = 'water';
    if (e.key === '3') state.tool = 'shovel';
    if (e.key === 'Enter' && state.screen === 'play') endDay(state);
  });
}
