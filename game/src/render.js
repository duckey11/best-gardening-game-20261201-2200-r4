// render.js — draws the whole roof garden on one canvas: dusk sky, beds,
// plants at five growth stages, HUD, market panel, overlays and cursor.

const VIEW_W = 1280;
const VIEW_H = 720;
const BED_X0 = 32, BED_Y0 = 96, BED_W = 128, BED_H = 108, BED_GAP = 12;
const PANEL_X = 736, PANEL_W = 520;
const GREENHOUSE_Y = 456, GREENHOUSE_H = 44;
const TOOLS_Y = 512, TOOLS_H = 56;

// Hit targets rebuilt every frame for input.js: { buttons, beds, seeds,
// tools, tabs, orders, harvest } each a list of {id,x,y,w,h}.
const HIT = { buttons: [], beds: [], seeds: [], tools: [], tabs: [], orders: [], harvest: [] };

function clearHits() {
  for (const k of Object.keys(HIT)) HIT[k].length = 0;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bedRect(bed) {
  if (bed.greenhouse) return { x: BED_X0, y: GREENHOUSE_Y, w: BED_W * 5 + BED_GAP * 4, h: GREENHOUSE_H };
  const col = bed.id % 5, row = Math.floor(bed.id / 5);
  return {
    x: BED_X0 + col * (BED_W + BED_GAP),
    y: BED_Y0 + row * (BED_H + BED_GAP),
    w: BED_W, h: BED_H,
  };
}

function drawSky(ctx, weather, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (weather === 'Storm') { sky.addColorStop(0, '#2b2340'); sky.addColorStop(1, '#4a2f4d'); }
  else if (weather === 'Rain') { sky.addColorStop(0, '#3d3460'); sky.addColorStop(1, '#6b4a63'); }
  else { sky.addColorStop(0, '#4b2e63'); sky.addColorStop(0.55, '#8a4a5e'); sky.addColorStop(1, '#c97e4a'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Lantern dots strung across the dusk sky.
  for (let i = 0; i < 14; i++) {
    const x = 30 + i * 90, y = 18 + Math.sin(i * 1.7) * 8 + 6;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,215,106,0.25)';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Distant market rooftops.
  ctx.fillStyle = 'rgba(40,22,48,0.55)';
  for (let i = 0; i < 9; i++) {
    const x = i * 150 - 20, w = 120, h = 34 + (i % 3) * 10;
    ctx.fillRect(x, 56 - h + 22, w, h);
    ctx.beginPath(); ctx.moveTo(x - 6, 78 - h); ctx.lineTo(x + w / 2, 62 - h); ctx.lineTo(x + w + 6, 78 - h); ctx.closePath(); ctx.fill();
  }
  if (weather === 'Rain' || weather === 'Storm') drawRain(ctx, tick, weather === 'Storm');
}

function drawRain(ctx, tick, heavy) {
  ctx.strokeStyle = 'rgba(180,200,255,0.5)';
  ctx.lineWidth = 1;
  const n = heavy ? 90 : 45;
  for (let i = 0; i < n; i++) {
    const x = (i * 137 + tick * 7) % (VIEW_W + 40) - 20;
    const y = (i * 89 + tick * 12) % (VIEW_H + 40) - 20;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke();
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(30,16,40,0.85)';
  ctx.fillRect(0, 44, VIEW_W, 52);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🏮 Lantern Roof Garden', 32, 70);
  const season = seasonOfDay(state.day);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(dayLabel(state.day) + '  ·  ' + season + ' ' + seasonDayNumber(state.day) + '/7', 330, 70);
  ctx.font = '15px Georgia, serif';
  const weather = weatherToday(state);
  ctx.fillText(weatherIcon(weather) + ' ' + weather + '  ·  Forecast: ' +
    forecastFor(state.day, state.seed, 3).map(weatherIcon).join(' '), 560, 70);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('◉ ' + state.coins + ' coins', 830, 70);
  ctx.fillStyle = '#ff9db1';
  ctx.fillText('★ ' + state.reputation + ' rep', 950, 70);
  ctx.fillStyle = '#7ec8f2';
  ctx.fillText('💧 ' + state.barrel + '/100', 1050, 70);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(SoundBox.muted ? '🔇 Muted' : '🔊 Sound', 1150, 70);
  HIT.buttons.push({ id: 'mute', x: 1140, y: 50, w: 110, h: 40 });
}

function drawSeasonStrip(ctx, state) {
  ctx.fillStyle = 'rgba(30,16,40,0.7)';
  ctx.fillRect(0, 0, VIEW_W, 44);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const seasonColors = { Spring: '#7cc24a', Summer: '#f2a93b', Autumn: '#e07b39', Winter: '#7ec8f2' };
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = 32 + (d - 1) * 40;
    const season = seasonOfDay(d);
    ctx.fillStyle = d === state.day ? '#ffd76a' : seasonColors[season];
    if (d === state.day) { ctx.fillRect(x - 2, 6, 36, 32); ctx.fillStyle = '#2b1a33'; }
    else { ctx.globalAlpha = 0.55; ctx.fillRect(x, 8, 32, 28); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; }
    ctx.font = (d === state.day ? 'bold ' : '') + '13px Georgia, serif';
    ctx.fillText(String(d), x + 10, 22);
  }
  ctx.textAlign = 'left';
}

function drawBed(ctx, state, bed) {
  const r = bedRect(bed);
  HIT.beds.push({ id: bed.id, x: r.x, y: r.y, w: r.w, h: r.h });
  const soil = bed.soil;
  const base = bed.greenhouse ? '#6b4a2f' : '#5a3a26';
  ctx.fillStyle = bed.greenhouse ? '#7a5a35' : base;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Moisture darkens the soil.
  ctx.fillStyle = 'rgba(20,10,5,' + (soil.moisture / 220) + ')';
  roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 6); ctx.fill();
  ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
  if (bed.greenhouse) {
    ctx.fillStyle = 'rgba(180,220,255,0.35)';
    ctx.fillRect(r.x + 4, r.y + 2, r.w - 8, 14);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('🏠 Greenhouse — safe in Winter storms', r.x + 10, r.y + 9);
  }
  // Soil bars.
  const barY = r.y + r.h - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(r.x + 6, barY, 52, 5);
  ctx.fillStyle = soilBarColor(soil.moisture);
  ctx.fillRect(r.x + 6, barY, 52 * soil.moisture / 100, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(r.x + 62, barY, 52, 5);
  ctx.fillStyle = soilBarColor(soil.fertility);
  ctx.fillRect(r.x + 62, barY, 52 * soil.fertility / 100, 5);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '9px Georgia, serif';
  ctx.fillText('💧', r.x + 6, barY - 8);
  ctx.fillText('🌱', r.x + 62, barY - 8);
  if (bed.covered) {
    ctx.fillStyle = 'rgba(240,240,220,0.35)';
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 30, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('⛺ covered', r.x + 8, r.y + 32);
  }
  if (bed.scarecrow) { ctx.font = '20px serif'; ctx.fillText('🧍', r.x + r.w - 28, r.y + 22); }
  if (bed.hive) { ctx.font = '18px serif'; ctx.fillText('🐝', r.x + r.w - 28, r.y + 44); }
  if (bed.aphids) { ctx.font = '16px serif'; ctx.fillText('🦟 aphids!', r.x + 8, r.y + 30); }
  if (state.pestFlash && state.pestFlash.bed === bed.id) {
    ctx.fillStyle = '#ff5a4a'; ctx.font = 'bold 20px serif';
    ctx.fillText(state.pestFlash.kind === 'crow' ? '🐦‍⬛!' : '🦟!', r.x + r.w / 2 - 10, r.y + 34);
  }
  if (bed.cropId) {
    const crop = cropById(bed.cropId);
    const stage = growthStage(crop, bed.grown);
    if (bed.greenhouse) {
      drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 4, 0.45);
      ctx.fillStyle = '#fff'; ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(crop.name + ' · ' + stageName(stage), r.x + r.w - 10, r.y + 26);
      ctx.textAlign = 'left';
    } else {
      drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 34, 1);
      if (stage === 4) {
        ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('READY!', r.x + r.w / 2, r.y + 14);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#fff'; ctx.font = '11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(crop.name + ' · ' + stageName(stage), r.x + r.w / 2, r.y + 14);
        ctx.textAlign = 'left';
      }
    }
  } else {
    ctx.fillStyle = 'rgba(232,220,200,0.55)';
    ctx.font = '12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(bed.greenhouse ? 'Greenhouse bed — plant here' : 'Empty bed', r.x + r.w / 2, r.y + r.h / 2);
    ctx.textAlign = 'left';
  }
}

// One plant, drawn differently at each of the five stages and per shape.
function drawPlant(ctx, crop, stage, cx, baseY, scale) {
  const s = scale * (0.45 + stage * 0.22);
  const h = 52 * s;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.strokeStyle = crop.leaf; ctx.fillStyle = crop.leaf; ctx.lineWidth = 3 * s;
  if (crop.shape === 'tall') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.95); ctx.stroke();
    for (let i = 0; i < 3 + Math.min(stage, 2); i++) {
      const y = -h * (0.25 + i * 0.2);
      ctx.beginPath(); ctx.ellipse(-10 * s, y, 14 * s, 4 * s, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10 * s, y, 14 * s, 4 * s, 0.6, 0, Math.PI * 2); ctx.fill();
    }
    if (stage >= 3) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -h * 1.0, 10 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 10 * s, -h * 1.0 + Math.sin(a) * 10 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.shape === 'root') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(i * 6 * s, -h * 0.7, i * 10 * s, -h * (0.8 + Math.abs(i) * -0.08)); ctx.stroke();
    }
    if (stage === 4) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(0, -2, 10 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'leaf') {
    for (let i = 0; i < 3 + stage; i++) {
      ctx.beginPath(); ctx.ellipse((i - 2) * 7 * s, -h * 0.35, 11 * s, 8 * s, (i - 2) * 0.35, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'flower') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    for (let i = 0; i < 2 + stage; i++) {
      const y = -h * (0.4 + i * 0.2);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(-8 * s, y, 4 * s, 9 * s, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8 * s, y, 4 * s, 9 * s, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.shape === 'herb') {
    for (let i = 0; i < 4 + stage; i++) {
      ctx.beginPath(); ctx.ellipse((i - 3) * 6 * s, -h * 0.4, 7 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // fruit / vine: bushy leaves, then coloured fruit at stage 3-4.
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.7); ctx.stroke();
    for (let i = 0; i < 3 + stage; i++) {
      const a = i * 1.9;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 14 * s, -h * 0.5 + Math.sin(a) * 6 * s, 12 * s, 7 * s, a, 0, Math.PI * 2); ctx.fill();
    }
    if (stage >= 3) {
      ctx.fillStyle = crop.fruit;
      const n = stage === 4 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const a = i * 1.7 + 0.5;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 15 * s, -h * 0.55 + Math.sin(a) * 8 * s, (crop.id === 'pumpkin' || crop.id === 'melon' ? 10 : 6) * s, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (stage <= 1) {
    // Sprout: two fresh leaves low on the stem.
    ctx.fillStyle = '#8fd45e';
    ctx.beginPath(); ctx.ellipse(-6 * s, -h * 0.25, 7 * s, 3.5 * s, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 * s, -h * 0.25, 7 * s, 3.5 * s, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawTools(ctx, state) {
  ctx.fillStyle = 'rgba(30,16,40,0.8)';
  roundRect(ctx, BED_X0, TOOLS_Y, BED_W * 5 + BED_GAP * 4, TOOLS_H, 8); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('TOOLS', BED_X0 + 10, TOOLS_Y + 14);
  const tools = [
    { id: 'hand', icon: '✋', label: 'Harvest' },
    { id: 'water', icon: '🚿', label: 'Water can' },
    { id: 'shovel', icon: '⛏', label: 'Shovel' },
    { id: 'compost', icon: '🌿', label: 'Compost $4' },
    { id: 'cover', icon: '⛺', label: 'Row cover $6' },
    { id: 'hive', icon: '🐝', label: 'Beehive $15' },
    { id: 'scarecrow', icon: '🧍', label: 'Scarecrow $12' },
    { id: 'spray', icon: '🧴', label: 'Spray $5' },
  ];
  tools.forEach((t, i) => {
    const x = BED_X0 + 70 + i * 80, y = TOOLS_Y + 6, w = 74, h = 44;
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#ffd76a' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = active ? '#2b1a33' : '#fff';
    ctx.font = '18px serif'; ctx.textAlign = 'center';
    ctx.fillText(t.icon, x + w / 2, y + 16);
    ctx.font = '10px Georgia, serif';
    ctx.fillText(t.label, x + w / 2, y + 36);
    ctx.textAlign = 'left';
    HIT.tools.push({ id: t.id, x, y, w, h });
  });
  ctx.fillStyle = '#e8dcc8'; ctx.font = '12px Georgia, serif';
  const sel = state.selectedSeed ? cropById(state.selectedSeed) : null;
  ctx.fillText(sel ? 'Seed in hand: ' + sel.name + ' ($' + sel.seed + ') — click a bed to plant' : 'Pick a seed on the right, then click a bed to plant it', BED_X0 + 10, TOOLS_Y + TOOLS_H - 2);
}

function drawMarketBox(ctx, state) {
  const x = BED_X0, y = 612, w = BED_W * 5 + BED_GAP * 4, h = 88;
  ctx.fillStyle = 'rgba(30,16,40,0.8)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const season = seasonOfDay(state.day);
  const bonus = seasonBonusCrops(season);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText("Tonight's market — " + season + ' bonus crops pay ×1.5:', x + 10, y + 16);
  ctx.fillStyle = '#fff'; ctx.font = '13px Georgia, serif';
  ctx.fillText(bonus.map((id) => cropById(id).name + ' $' + sellPrice(cropById(id), state.day, state.seed, season)).join('   ·   '), x + 10, y + 38);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '12px Georgia, serif';
  const weather = weatherToday(state);
  const tip = weather === 'Rain' ? 'Rain waters the beds and fills the barrel for free.'
    : weather === 'Storm' ? 'Storm tonight! Cover ripe beds or they may be lost.'
    : weather === 'Sunny' ? 'Sunny day: soil dries fast, water early.'
    : 'Cloudy and calm — a good day to plant.';
  ctx.fillText('Grandma says: ' + tip, x + 10, y + 60);
  ctx.fillText('Festival in ' + (FESTIVAL_DAY - state.day) + ' days — need ' + FESTIVAL_REP_NEEDED + ' rep to open it (you have ' + state.reputation + ').', x + 10, y + 78);
}

function drawRightPanel(ctx, state) {
  const x = PANEL_X, y = BED_Y0;
  ctx.fillStyle = 'rgba(30,16,40,0.85)';
  roundRect(ctx, x, y, PANEL_W, 604, 10); ctx.fill();
  const tabs = [
    { id: 'seeds', label: '🌱 Seed Shop' },
    { id: 'orders', label: '🧺 Neighbours' },
    { id: 'market', label: '💰 Prices' },
  ];
  tabs.forEach((t, i) => {
    const tx = x + 10 + i * 168, ty = y + 8, tw = 160, th = 30;
    ctx.fillStyle = state.tab === t.id ? '#ffd76a' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, tx, ty, tw, th, 6); ctx.fill();
    ctx.fillStyle = state.tab === t.id ? '#2b1a33' : '#fff';
    ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t.label, tx + tw / 2, ty + 15);
    ctx.textAlign = 'left';
    HIT.tabs.push({ id: t.id, x: tx, y: ty, w: tw, h: th });
  });
  if (state.tab === 'seeds') drawSeedShop(ctx, state, x, y + 48);
  else if (state.tab === 'orders') drawOrders(ctx, state, x, y + 48);
  else drawPriceBoard(ctx, state, x, y + 48);
  drawHarvestBasket(ctx, state, x, 556);
  // End Day button.
  const bx = x + 10, by = 648, bw = PANEL_W - 20, bh = 48;
  ctx.fillStyle = state.screen === 'play' ? '#e8a33d' : '#888';
  roundRect(ctx, bx, by, bw, bh, 8); ctx.fill();
  ctx.fillStyle = '#2b1a33'; ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.day >= FESTIVAL_DAY ? '🎉 End Day — Festival!' : '🌙 End Day →', bx + bw / 2, by + 24);
  ctx.textAlign = 'left';
  HIT.buttons.push({ id: 'endday', x: bx, y: by, w: bw, h: bh });
}

function drawSeedShop(ctx, state, x, y) {
  const season = seasonOfDay(state.day);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '12px Georgia, serif';
  ctx.fillText('Click a seed, then click a bed. Seeds cost coins.', x + 10, y + 8);
  CROP_LIST.forEach((crop, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const sx = x + 10 + col * 256, sy = y + 22 + row * 56, w = 246, h = 50;
    const sel = state.selectedSeed === crop.id;
    ctx.fillStyle = sel ? '#ffd76a' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, sx, sy, w, h, 6); ctx.fill();
    drawPlant(ctx, crop, 4, sx + 26, sy + 44, 0.45);
    ctx.fillStyle = sel ? '#2b1a33' : '#fff';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(crop.name + (crop.bonus === season ? ' ★bonus' : ''), sx + 48, sy + 16);
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = sel ? '#2b1a33' : '#e8dcc8';
    ctx.fillText('seed $' + crop.seed + ' · ' + crop.days + 'd · sells $' + sellPrice(crop, state.day, state.seed, season), sx + 48, sy + 34);
    HIT.seeds.push({ id: crop.id, x: sx, y: sy, w, h });
  });
}

function drawOrders(ctx, state, x, y) {
  ctx.fillStyle = '#e8dcc8'; ctx.font = '12px Georgia, serif';
  ctx.fillText('Deliver harvest to earn coins + reputation.', x + 10, y + 8);
  state.orders.forEach((order, i) => {
    const oy = y + 22 + i * 74, w = PANEL_W - 20, h = 66;
    ctx.fillStyle = order.done ? 'rgba(111,191,90,0.25)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x + 10, oy, w, h, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(order.name + ' — ' + order.stall, x + 22, oy + 16);
    ctx.font = '12px Georgia, serif'; ctx.fillStyle = '#e8dcc8';
    ctx.fillText(order.story, x + 22, oy + 33);
    const crop = cropById(order.crop);
    ctx.fillText('Wants: ' + order.qty + '× ' + crop.name + '  ·  pays $' + order.coins + ' + ' + order.rep + '★  ·  by Day ' + order.deadline, x + 22, oy + 50);
    if (!order.done) {
      const can = orderCanDeliver(order, state.harvest);
      const bx = x + PANEL_W - 110, by = oy + 10, bw = 88, bh = 28;
      ctx.fillStyle = can ? '#6fbf5a' : '#666';
      roundRect(ctx, bx, by, bw, bh, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(can ? 'Deliver ✓' : 'Have ' + (state.harvest[order.crop] || 0) + '/' + order.qty, bx + bw / 2, by + 14);
      ctx.textAlign = 'left';
      HIT.orders.push({ id: order.id, x: bx, y: by, w: bw, h: bh });
    } else {
      ctx.fillStyle = '#8fd45e'; ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText('✓ Delivered', x + PANEL_W - 110, oy + 24);
    }
  });
}

function drawPriceBoard(ctx, state, x, y) {
  const season = seasonOfDay(state.day);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '12px Georgia, serif';
  ctx.fillText("Today's stall prices — ★ = season bonus ×1.5", x + 10, y + 8);
  todaysPrices(state.day, state.seed, season).forEach((p, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const sx = x + 10 + col * 256, sy = y + 22 + row * 56, w = 246, h = 50;
    ctx.fillStyle = p.bonus ? 'rgba(255,215,106,0.2)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, sx, sy, w, h, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText((p.bonus ? '★ ' : '') + p.name, sx + 12, sy + 16);
    ctx.font = '12px Georgia, serif'; ctx.fillStyle = '#ffd76a';
    ctx.fillText('$' + p.price + ' each', sx + 12, sy + 34);
    ctx.fillStyle = '#e8dcc8';
    ctx.fillText('have ' + (state.harvest[p.id] || 0), sx + 160, sy + 34);
  });
}

function drawHarvestBasket(ctx, state, x, y) {
  ctx.fillStyle = 'rgba(255,215,106,0.15)';
  roundRect(ctx, x + 10, y, PANEL_W - 20, 80, 8); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('🧺 Harvest basket', x + 20, y + 16);
  const items = Object.entries(state.harvest).filter(([, n]) => n > 0);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#fff';
  if (items.length === 0) {
    ctx.fillText('Empty — harvest a ripe crop to fill it.', x + 20, y + 40);
  } else {
    ctx.fillText(items.map(([id, n]) => cropById(id).name + ' ×' + n).join('   '), x + 20, y + 40);
    const bx = x + PANEL_W - 130, by = y + 44, bw = 110, bh = 28;
    ctx.fillStyle = '#6fbf5a';
    roundRect(ctx, bx, by, bw, bh, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Sell all $' + basketValue(state), bx + bw / 2, by + 14);
    ctx.textAlign = 'left';
    HIT.buttons.push({ id: 'sellall', x: bx, y: by, w: bw, h: bh });
  }
  ctx.fillStyle = '#e8dcc8'; ctx.font = '11px Georgia, serif';
  ctx.fillText('Sell the whole basket with the green button, or deliver orders to neighbours.', x + 20, y + 68);
}

function drawToast(ctx, state) {
  if (!state.toast) return;
  ctx.fillStyle = 'rgba(20,10,25,0.9)';
  const w = Math.min(680, 20 + state.toast.length * 7.5);
  roundRect(ctx, BED_X0, 572, w, 34, 8); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(state.toast, BED_X0 + 12, 589);
}

function drawCursor(ctx, state, mouse) {
  if (!mouse.inside || state.screen !== 'play') return;
  ctx.save();
  ctx.translate(mouse.x, mouse.y);
  if (state.tool === 'water') {
    ctx.fillStyle = '#7ec8f2';
    ctx.fillRect(-14, -10, 26, 18);
    ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(26, 4); ctx.lineTo(12, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7ec8f2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-16, -6, 7, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = 'rgba(126,200,242,0.9)';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(28 + i * 4, 10 + i * 5, 2, 0, Math.PI * 2); ctx.fill(); }
  } else if (state.tool === 'shovel') {
    ctx.fillStyle = '#c9a06a'; ctx.fillRect(-2, -16, 4, 22);
    ctx.fillStyle = '#b8c4cc'; ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(6, 6); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill();
  } else if (state.tool === 'hand') {
    ctx.fillStyle = '#fff'; ctx.font = '20px serif'; ctx.fillText('✋', -10, 8);
  } else {
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(state.tool, 0, 0);
  }
  ctx.restore();
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(24,12,34,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('🏮 Lantern Roof Garden', VIEW_W / 2, 150);
  ctx.fillStyle = '#fff'; ctx.font = '22px Georgia, serif';
  ctx.fillText('Grandma left you her rooftop above the night market.', VIEW_W / 2, 215);
  ctx.fillText('Grow vegetables and flowers, sell them at the stall below,', VIEW_W / 2, 248);
  ctx.fillText('and throw the Harvest Festival on Day 28.', VIEW_W / 2, 281);
  ctx.fillStyle = '#e8dcc8'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Pick a seed → click a bed to plant · Water with the can · Harvest when READY', VIEW_W / 2, 340);
  ctx.fillText('Sell the harvest, finish neighbour orders, mind storms and crows', VIEW_W / 2, 368);
  ctx.fillText('Rain fills your barrel for free · 15 beds + 1 greenhouse · 14 crops · 4 seasons', VIEW_W / 2, 396);
  const bx = VIEW_W / 2 - 130, by = 450, bw = 260, bh = 64;
  ctx.fillStyle = '#e8a33d';
  roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.fillStyle = '#2b1a33'; ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('▶  Start Gardening', VIEW_W / 2, by + 32);
  ctx.textAlign = 'left';
  HIT.buttons.push({ id: 'start', x: bx, y: by, w: bw, h: bh });
  ctx.fillStyle = '#e8dcc8'; ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Mouse to play · M to mute · A tiny original game, drawn and sounded in code', VIEW_W / 2, 560);
  ctx.textAlign = 'left';
}

function drawReport(ctx, state) {
  ctx.fillStyle = 'rgba(24,12,34,0.9)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const r = state.report;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('Day ' + r.day + ' Report', VIEW_W / 2, 130);
  ctx.fillStyle = '#fff'; ctx.font = '19px Georgia, serif';
  const lines = [
    '🌱 Grew: ' + r.grew + ' crops watered and growing',
    '🧺 Harvested: ' + r.harvestedToday + ' crops  ·  💰 Sold: $' + r.soldToday,
    '🌦 ' + r.event,
    '☀ Tomorrow: ' + weatherForDay(r.day + 1, state.seed) + ' — ' + seasonOfDay(Math.min(r.day + 1, TOTAL_DAYS)),
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 200 + i * 40));
  const bx = VIEW_W / 2 - 130, by = 400, bw = 260, bh = 60;
  ctx.fillStyle = '#e8a33d';
  roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.fillStyle = '#2b1a33'; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(r.day >= TOTAL_DAYS ? '🎉 To the Festival!' : '▶  Start Day ' + (r.day + 1), VIEW_W / 2, by + 30);
  ctx.textAlign = 'left';
  HIT.buttons.push({ id: 'continue', x: bx, y: by, w: bw, h: bh });
}

function drawFestival(ctx, state) {
  ctx.fillStyle = 'rgba(24,12,34,0.92)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('🎉 Harvest Festival! 🎉', VIEW_W / 2, 100);
  const score = festivalScore(state);
  ctx.fillStyle = '#fff'; ctx.font = '24px Georgia, serif';
  ctx.fillText(scoreGrade(score) + ' — Final score: ' + score, VIEW_W / 2, 160);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Coins ' + state.coins + '  ·  Reputation ' + state.reputation + '  ·  Harvested ' + state.totalHarvested + ' crops  ·  Orders ' + ordersDoneCount(state.orders) + '/5', VIEW_W / 2, 196);
  const medals = checkMedals(state);
  ctx.font = 'bold 18px Georgia, serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('Medals — ' + medals.filter((m) => m.earned).length + ' of 7', VIEW_W / 2, 240);
  medals.forEach((m, i) => {
    const x = 240 + (i % 4) * 220, y = 280 + Math.floor(i / 4) * 70;
    ctx.fillStyle = m.earned ? '#ffd76a' : 'rgba(255,255,255,0.15)';
    ctx.font = '30px serif';
    ctx.fillText(m.earned ? '🏅' : '○', x, y);
    ctx.fillStyle = m.earned ? '#fff' : '#999';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(m.name, x, y + 30);
  });
  const bx = VIEW_W / 2 - 130, by = 480, bw = 260, bh = 60;
  ctx.fillStyle = '#e8a33d';
  roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
  ctx.fillStyle = '#2b1a33'; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('↻  Play Again', VIEW_W / 2, by + 30);
  ctx.textAlign = 'left';
  HIT.buttons.push({ id: 'restart', x: bx, y: by, w: bw, h: bh });
  ctx.fillStyle = '#e8dcc8'; ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Thank you for tending Grandma\'s roof garden.', VIEW_W / 2, 580);
  ctx.textAlign = 'left';
}

// The frame: called every animation frame from game.js.
function renderFrame(ctx, state, mouse, tick) {
  clearHits();
  const weather = weatherToday(state);
  drawSky(ctx, weather, tick);
  drawSeasonStrip(ctx, state);
  drawTopBar(ctx, state);
  for (const bed of state.beds) drawBed(ctx, state, bed);
  drawTools(ctx, state);
  drawMarketBox(ctx, state);
  drawRightPanel(ctx, state);
  drawToast(ctx, state);
  drawCursor(ctx, state, mouse);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  else if (state.screen === 'report') drawReport(ctx, state);
  else if (state.screen === 'festival') drawFestival(ctx, state);
}
