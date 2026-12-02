// shots.js — deterministic screenshot setups: ?shot=cover|market|storm|title
// with an optional ?seed=, so every screenshot replays exactly.

function parseShotQuery() {
  const params = new URLSearchParams(window.location.search);
  return { shot: params.get('shot') || '', seed: Number(params.get('seed') || 7) };
}

function plantBedForShot(state, bedId, cropId, grown, moisture, fertility) {
  const bed = state.beds[bedId];
  bed.cropId = cropId;
  bed.grown = grown;
  bed.soil.moisture = moisture;
  bed.soil.fertility = fertility;
}

function applyShot(state, shot) {
  if (!shot) return;
  state.screen = 'play';
  if (shot === 'cover') {
    state.day = 9; state.coins = 142; state.reputation = 18; state.barrel = 80;
    state.tab = 'seeds'; state.tool = 'water';
    // Beds at every growth stage, so the cover shows sprout to ready.
    plantBedForShot(state, 0, 'tomato', 0, 70, 60);
    plantBedForShot(state, 1, 'carrot', 1, 55, 45);
    plantBedForShot(state, 2, 'lettuce', 2, 80, 70);
    plantBedForShot(state, 3, 'strawberry', 3, 65, 55);
    plantBedForShot(state, 4, 'sunflower', 4, 50, 80);
    plantBedForShot(state, 5, 'corn', 2, 60, 50);
    plantBedForShot(state, 6, 'chili', 4, 75, 65);
    plantBedForShot(state, 7, 'pumpkin', 3, 40, 40);
    plantBedForShot(state, 8, 'lavender', 5, 70, 75);
    plantBedForShot(state, 9, 'beans', 3, 85, 60);
    plantBedForShot(state, 10, 'mint', 2, 90, 50);
    plantBedForShot(state, 11, 'eggplant', 5, 55, 45);
    plantBedForShot(state, 12, 'melon', 4, 60, 55);
    plantBedForShot(state, 13, 'onion', 4, 70, 60);
    plantBedForShot(state, 14, 'tomato', 3, 65, 70);
    plantBedForShot(state, 15, 'lavender', 3, 80, 80);
    state.beds[3].covered = true;
    state.beds[8].hive = true;
    state.beds[11].scarecrow = true;
    state.harvest = { tomato: 4, carrot: 2, strawberry: 3 };
    state.selectedSeed = 'tomato';
    MouseState.x = 240; MouseState.y = 300; MouseState.inside = true;
    setToast(state, 'Watering can in hand — Summer Day 9, the market glows below.');
  } else if (shot === 'market') {
    state.day = 12; state.coins = 96; state.reputation = 12; state.barrel = 55;
    state.tab = 'orders'; state.tool = 'hand';
    plantBedForShot(state, 0, 'tomato', 3, 70, 60);
    plantBedForShot(state, 1, 'carrot', 3, 60, 50);
    plantBedForShot(state, 2, 'strawberry', 4, 75, 65);
    plantBedForShot(state, 5, 'lavender', 4, 65, 70);
    plantBedForShot(state, 6, 'mint', 2, 80, 55);
    plantBedForShot(state, 15, 'chili', 2, 70, 60);
    state.harvest = { tomato: 3, carrot: 3, mint: 2, strawberry: 2 };
    setToast(state, 'Mei needs 3 tomatoes — you have them! Deliver from the Neighbours tab.');
  } else if (shot === 'storm') {
    state.day = 19; state.coins = 210; state.reputation = 22; state.barrel = 100;
    state.forceWeather = 'Storm';
    state.tab = 'market'; state.tool = 'cover';
    plantBedForShot(state, 0, 'pumpkin', 7, 95, 60);
    plantBedForShot(state, 1, 'corn', 6, 90, 55);
    plantBedForShot(state, 2, 'melon', 6, 85, 50);
    plantBedForShot(state, 3, 'eggplant', 5, 80, 65);
    plantBedForShot(state, 4, 'onion', 4, 75, 60);
    state.beds[0].covered = true;
    state.beds[2].covered = true;
    state.beds[3].scarecrow = true;
    state.pestFlash = { bed: 1, kind: 'crow' };
    state.harvest = { pumpkin: 1, corn: 2 };
    setToast(state, '⛈ Storm over the market! Covered beds are safe — the rest may be lost.');
  } else if (shot === 'title') {
    state.screen = 'title';
  }
}
