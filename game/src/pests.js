// pests.js — crows, aphids and bees: the daily roll of garden trouble and
// help, and the tools that stop them.

function plantedBeds(beds) {
  return beds.filter((b) => b.cropId);
}

// One daily event, rolled from the seeded generator: returns a report line.
function rollDailyEvent(state) {
  const rand = makeSeededRandom(state.seed * 911 + state.day * 53 + 5);
  const roll = rand();
  const planted = plantedBeds(state.beds);
  if (planted.length === 0) return 'A quiet night. The empty beds wait for seeds.';
  if (roll < 0.16) return crowAttack(state, planted, rand);
  if (roll < 0.30) return aphidAttack(state, planted, rand);
  if (roll < 0.44) return beeVisit(state, planted, rand);
  if (roll < 0.52) return 'A stray cat naps on the warm roof tiles. No harm done.';
  return 'A calm night over the market. Lanterns sway, nothing stirs.';
}

function crowAttack(state, planted, rand) {
  const ready = planted.filter((b) => isReady(cropById(b.cropId), b.grown));
  const target = ready.length > 0
    ? ready[Math.floor(rand() * ready.length)]
    : planted[Math.floor(rand() * planted.length)];
  if (target.scarecrow || target.covered) {
    return 'A crow circled the roof but the scarecrow / row cover kept it away.';
  }
  state.pestFlash = { bed: target.id, kind: 'crow' };
  if (target.cropId && isReady(cropById(target.cropId), target.grown)) {
    target.cropId = null; target.grown = 0;
    state.pestHits++;
    return 'A crow stole a ripe crop! Click crows to chase them, or set a scarecrow.';
  }
  target.grown = Math.max(0, target.grown - 1);
  state.pestHits++;
  return 'A crow pecked a young plant and set it back a day.';
}

function aphidAttack(state, planted, rand) {
  const target = planted[Math.floor(rand() * planted.length)];
  if (target.sprayed) return 'Aphids tried a sprayed bed and gave up.';
  target.aphids = true;
  state.pestFlash = { bed: target.id, kind: 'aphids' };
  state.pestHits++;
  return 'Aphids found a bed! Growth there is slowed. Spray it with the natural spray.';
}

function beeVisit(state, planted, rand) {
  const target = planted[Math.floor(rand() * planted.length)];
  target.beeBoost = true;
  return 'Bees visited a bed! Its harvest will be bigger (+1 yield).';
}

// A storm hurts uncovered ripe plants; covered beds and the greenhouse are safe.
function stormDamage(state) {
  let hurt = 0;
  for (const bed of state.beds) {
    if (!bed.cropId || bed.covered || bed.greenhouse) continue;
    if (isReady(cropById(bed.cropId), bed.grown)) {
      bed.cropId = null; bed.grown = 0; hurt++;
    } else {
      bed.grown = Math.max(0, bed.grown - 1); hurt++;
    }
  }
  state.pestHits += hurt;
  return hurt;
}
