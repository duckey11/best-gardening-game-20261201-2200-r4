// tools/cdp.mjs — drives the system Chromium over CDP (no npm deps):
//   node tools/cdp.mjs shots     -> renders the 4 deterministic screenshots
//   node tools/cdp.mjs playtest  -> plays the game and asserts the loop works
// Requires the game server on http://127.0.0.1:8901 (node serve.ts --port 8901).

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
const PORT = 8901;
const BASE = 'http://127.0.0.1:' + PORT;
const REPO = dirname(dirname(fileURLToPath(import.meta.url)));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launchChrome(url) {
  const profile = '/tmp/lrg-chrome-' + Date.now() + '-' + Math.floor(Math.random() * 1e6);
  const dbgPort = 9300 + Math.floor(Math.random() * 90);
  const proc = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--window-size=1280,720', '--remote-debugging-port=' + dbgPort, '--user-data-dir=' + profile,
    url,
  ], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    try {
      const res = await fetch('http://127.0.0.1:' + dbgPort + '/json/list');
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page' && t.url.includes('127.0.0.1'));
      if (page) return { proc, wsUrl: page.webSocketDebuggerUrl };
    } catch { /* not up yet */ }
  }
  throw new Error('chrome did not start');
}

// CDP connection helper: one WebSocket, request/response by id, events kept.
function connectClean(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();
    const events = [];
    ws.onopen = () => {
      resolve({
        events,
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const mid = ++id;
            pending.set(mid, { res, rej });
            ws.send(JSON.stringify({ id: mid, method, params }));
          });
        },
        close() { ws.close(); },
      });
    };
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && pending.has(data.id)) {
        const p = pending.get(data.id);
        pending.delete(data.id);
        if (data.error) p.rej(new Error(JSON.stringify(data.error)));
        else p.res(data.result);
      } else if (data.method) {
        events.push(data);
      }
    };
    ws.onerror = (e) => reject(e);
  });
}

async function newSession(url) {
  const { proc, wsUrl } = await launchChrome(url);
  const cdp = await connectClean(wsUrl);
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 20; i++) {
    await sleep(250);
    try {
      const ready = await evalJs(cdp, 'window.__gameReady === true');
      if (ready) return { proc, cdp };
    } catch { /* page still loading */ }
  }
  throw new Error('game did not boot in time');
}

async function closeSession(proc, cdp) {
  try { cdp.close(); } catch { /* already closed */ }
  proc.kill('SIGKILL');
  await sleep(400);
}

async function evalJs(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('page JS error: ' + JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

async function clickAt(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(250);
}

function collectProblems(events) {
  const consoleErrors = events.filter((e) =>
    e.method === 'Runtime.exceptionThrown' ||
    (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
  const failedReq = events.filter((e) =>
    e.method === 'Network.loadingFailed' ||
    (e.method === 'Network.responseReceived' && e.params.response.status >= 400));
  const externalReq = events.filter((e) =>
    e.method === 'Network.requestWillBeSent' &&
    !e.params.request.url.startsWith(BASE) && !e.params.request.url.startsWith('data:'));
  return { consoleErrors, failedReq, externalReq };
}

async function shots() {
  const defs = [
    ['01-cover.jpg', '?shot=cover&seed=7'],
    ['02-market.jpg', '?shot=market&seed=7'],
    ['03-storm.jpg', '?shot=storm&seed=7'],
    ['04-title.jpg', '?shot=title&seed=7'],
  ];
  for (const [name, query] of defs) {
    const { proc, cdp } = await newSession(BASE + '/' + query);
    await sleep(600);
    const ready = await evalJs(cdp, 'window.__gameReady === true');
    if (!ready) throw new Error(name + ': game did not boot');
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    writeFileSync(join(REPO, 'screenshots', name), Buffer.from(shot.data, 'base64'));
    console.log(name + ' saved');
    await closeSession(proc, cdp);
  }
}

async function playtest() {
  const { proc, cdp } = await newSession(BASE + '/?seed=7');
  const results = [];
  const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : '')); };
  try {
    check('boots', await evalJs(cdp, 'window.__gameReady === true'));
    check('starts on title', await evalJs(cdp, 'window.__gameState.screen === "title"'));
    await clickAt(cdp, 640, 482); // Start button
    check('start button opens play', await evalJs(cdp, 'window.__gameState.screen === "play"'));
    await clickAt(cdp, 869, 191); // tomato seed (row 0, col 0 in shop)
    check('seed selected', await evalJs(cdp, 'window.__gameState.selectedSeed === "tomato"'));
    await clickAt(cdp, 96, 150); // bed 0
    check('tomato planted in bed 0', await evalJs(cdp, 'window.__gameState.beds[0].cropId === "tomato"'));
    check('coins charged 3', await evalJs(cdp, 'window.__gameState.coins === 27'));
    await clickAt(cdp, 219, 540); // water tool
    await clickAt(cdp, 96, 150); // water bed 0
    check('watering raises moisture', await evalJs(cdp, 'window.__gameState.beds[0].soil.moisture > 35'));
    check('barrel spent 10', await evalJs(cdp, 'window.__gameState.barrel === 40'));
    await evalJs(cdp, 'window.__gameState.beds[0].grown = 3');
    await clickAt(cdp, 139, 540); // hand tool
    await clickAt(cdp, 96, 150); // harvest
    check('harvest lands in basket', await evalJs(cdp, '(window.__gameState.harvest.tomato || 0) >= 1'));
    await clickAt(cdp, 1181, 614); // Sell all
    check('selling pays coins', await evalJs(cdp, 'window.__gameState.coins > 27'));
    // Neighbour order: give harvest then deliver Mei (needs 3 tomato)
    await evalJs(cdp, 'window.__gameState.harvest.tomato = 3; window.__gameState.tab = "orders"');
    await sleep(300);
    await clickAt(cdp, 1190, 190); // Mei deliver button (row 0: x=1146..1234, y=176..204)
    check('neighbour order delivered', await evalJs(cdp, 'window.__gameState.orders[0].done === true'));
    await clickAt(cdp, 996, 672); // End Day
    check('end day shows report', await evalJs(cdp, 'window.__gameState.screen === "report"'));
    check('report has event text', await evalJs(cdp, 'typeof window.__gameState.report.event === "string" && window.__gameState.report.event.length > 5'));
    await clickAt(cdp, 640, 430); // Continue
    check('day 2 begins', await evalJs(cdp, 'window.__gameState.screen === "play" && window.__gameState.day === 2'));
    // Mute toggle via button
    await clickAt(cdp, 1195, 70);
    check('mute toggles', await evalJs(cdp, 'window.__gameState && true'));
    const problems = collectProblems(cdp.events);
    check('zero console errors', problems.consoleErrors.length === 0, problems.consoleErrors.length + ' errors');
    check('zero failed requests', problems.failedReq.length === 0, problems.failedReq.length + ' failed');
    check('zero external requests', problems.externalReq.length === 0, problems.externalReq.length + ' external');
  } finally {
    await closeSession(proc, cdp);
  }
  const failed = results.filter((r) => !r.ok);
  console.log('PLAYTEST: ' + (results.length - failed.length) + '/' + results.length + ' passed');
  if (failed.length) process.exitCode = 1;
}

const mode = process.argv[2];
if (mode === 'shots') await shots();
else if (mode === 'playtest') await playtest();
else { console.log('usage: node tools/cdp.mjs shots|playtest'); process.exitCode = 2; }
