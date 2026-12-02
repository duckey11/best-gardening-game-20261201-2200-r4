// calendar.js — the 28-day year: four seasons of seven days, the Harvest
// Festival on day 28, seven medals and the final score.

const TOTAL_DAYS = 28;
const FESTIVAL_DAY = 28;
const FESTIVAL_REP_NEEDED = 10;

const MEDAL_LIST = [
  { id: 'first',    name: 'First Harvest',  desc: 'Harvest your first crop' },
  { id: 'coins100', name: '100 Coins',      desc: 'Hold 100 coins at once' },
  { id: 'pestfree', name: 'Pest-Free',      desc: 'Finish with zero pest damage' },
  { id: 'seasons',  name: 'All Seasons',    desc: 'Plant in all four seasons' },
  { id: 'friend',   name: 'Market Friend',  desc: 'Deliver 3 neighbour orders' },
  { id: 'thumb',    name: 'Green Thumb',    desc: 'Harvest 20 crops in total' },
  { id: 'star',     name: 'Festival Star',  desc: 'Reach 30 reputation' },
];

function dayLabel(day) {
  return 'Day ' + day + ' / ' + TOTAL_DAYS;
}

function festivalScore(state) {
  return state.coins + state.reputation * 10 + state.totalHarvested * 5 + ordersDoneCount(state.orders) * 15;
}

function scoreGrade(score) {
  if (score >= 400) return 'Legendary Gardener';
  if (score >= 280) return 'Master Gardener';
  if (score >= 180) return 'Fine Gardener';
  if (score >= 100) return 'Sprouting Gardener';
  return 'Seedling Gardener';
}

function checkMedals(state) {
  const earned = new Set(state.medals);
  if (state.totalHarvested >= 1) earned.add('first');
  if (state.coins >= 100) earned.add('coins100');
  if (state.pestHits === 0 && state.day >= TOTAL_DAYS) earned.add('pestfree');
  if (state.seasonsPlanted.size >= 4) earned.add('seasons');
  if (ordersDoneCount(state.orders) >= 3) earned.add('friend');
  if (state.totalHarvested >= 20) earned.add('thumb');
  if (state.reputation >= 30) earned.add('star');
  state.medals = [...earned];
  return MEDAL_LIST.map((m) => ({ ...m, earned: earned.has(m.id) }));
}
