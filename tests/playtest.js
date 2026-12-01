const { chromium, devices } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const OUT = path.join(__dirname, 'shots') + '/';
require('fs').mkdirSync(OUT, { recursive: true });

// bot: steps the sim deterministically, steering with simulated key state
const BOT = `(() => {
 const LB = window.LB, K = LB.keys, S = LB.S, k = S.kid;
 let best = k.x, bestC = 1e9;
 const haz = [];
 for (const e of S.ents) {
  const dy = e.y - k.y;
  if (e.t === 'pud' && dy > -e.ry && dy < 75) {
    const full = e.rx > 40 && !e.deep;
    haz.push([e.cx - e.rx - 5, e.cx + e.rx + 5, e.deep ? 60 : (full ? 0 : 6)]);
  }
  if ((e.t === 'bar' || e.t === 'ven') && dy > -6 && dy < 70) haz.push([e.x1 - 7, e.x2 + 7, 60]);
  if (e.t === 'ven' && dy > -14 && dy < 80) haz.push([e.x - 12, e.x + 12, 25]);
  if (e.t === 'deb' && dy > -4 && dy < 50 && e.x2 - e.x1 < 70) haz.push([e.x1 - 6, e.x2 + 6, 8]);
  if ((e.t === 'ped' || e.t === 'sit') && !e.gone) { const rel = e.y + (e.vy || 0) * 0.6 - k.y; if (rel > -12 && rel < 70) { const r = e.umb ? 16 : 13; haz.push([e.x - r, e.x + r, 30]); } }
  if (e.t === 'dog' && dy > -24 && dy < 80) { haz.push([Math.min(e.x, e.dx || e.x) - 22, Math.max(e.x, e.dx || e.x) + 22, 30]); }
  if (e.t === 'can' && e.st === 1 && dy > -10 && dy < 50) haz.push([e.x - 14, e.x + 40, 30]);
  if (e.t === 'bus' && (e.st === 1 || e.st === 2) && !(e.spl > 0.55) && e.P - k.y > -25 && e.P - k.y < 90) haz.push([88, 160, 40]);
  if ((e.t === 'tent' || e.t === 'plt') && e.y2 - k.y > -6 && e.y1 - k.y < 70) haz.push([e.x1 - 8, e.x2 + 8, 60]);
  if (e.t === 'junk' && e.y2 - k.y > -6 && e.y1 - k.y < 60) haz.push([e.x1 - 7, e.x2 + 7, 30]);
  if (e.t === 'res' && dy > -10 && dy < 60) haz.push([e.x - 12, e.x + 12, 30]);
  if (e.t === 'jump' && e.st >= 1 && e.st < 3 && dy > -14 && dy < 90) haz.push([0, e.maxx + 14, 45]);
  if (e.t === 'jump' && e.st === 0 && dy < 160 && dy > 0) haz.push([0, e.maxx + 14, 10]);
 }
 for (let x = 62; x <= 144; x += 2) {
  let c = Math.abs(x - k.x) * 0.05;
  for (const [a, b, w] of haz) if (x > a && x < b) c += w;
  if (c < bestC) { bestC = c; best = x; }
 }
 K.ArrowLeft = best < k.x - 2; K.ArrowRight = best > k.x + 2;
 // hop shallow puddles / debris directly ahead
 for (const e of S.ents) {
  const dy = (e.y - (e.ry||0)) - k.y;
  if (e.t === 'pud' && !e.deep && dy > 0 && dy < 6 && Math.abs(k.x - e.cx) < e.rx) LB.hop = true;
  if (e.t === 'deb' && e.y - k.y > 2 && e.y - k.y < 12 && k.x > e.x1 - 3 && k.x < e.x2 + 3) LB.hop = true;
  if (e.t === 'box' && e.st === 1 && Math.abs(e.y - k.y) < 10 && Math.abs(e.x - k.x) < 16) LB.hop = true;
  if (e.t === 'can' && e.st === 1 && e.y - k.y > 0 && e.y - k.y < 10 && Math.abs(e.x - k.x) < 14) LB.hop = true;
 }
 // pace: hurry normally, slow for rolling cans ahead in our column
 let slow = false;
 for (const e of S.ents) if (e.t === 'can' && e.st === 1 && e.y - k.y > 0 && e.y - k.y < 50 && e.x < k.x + 6) slow = true;
 K.ArrowDown = slow; K.ArrowUp = !slow;
 const w = S.wave, lead = w.on ? k.y - w.F : 999;
 K.ShiftLeft = !slow && ((lead < 75 && k.stam > 5) || (k.stam > 92 && k.y > 1200));
 const ph = S.sig.on ? ((S.sig.t % 11.5) < 4 ? 'D' : (S.sig.t % 11.5) < 9.5 ? 'W' : 'F') : 'D';
 if (k.y > 2950 && k.y < 2990 && ph !== 'W') { K.ArrowUp = false; K.ShiftLeft = false; }
})()`;

async function simRun(page, label) {
  await page.evaluate(() => { window.LB.start(); });
  const res = await page.evaluate((BOT) => {
    const f = new Function(BOT);
    const LB = window.LB; let t = 0;
    while (LB.state === 'play' && t < 200) { f(); LB.update(1/60); t += 1/60; }
    const S = LB.S;
    return { state: LB.state, realSec: t.toFixed(1), y: S.kid.y.toFixed(0), wet: S.kid.wet, hits: S.hits, dodges: S.dodges, restarts: S.restarts, res: S.res };
  }, BOT);
  console.log(label, JSON.stringify(res));
  return res;
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  // ---------- desktop keyboard ----------
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctxD.newPage();
  page.on('pageerror', e => errs.push('pageerror ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await page.goto(URL);
  await page.waitForTimeout(800);
  await page.screenshot({ path: OUT + 'd_title.png' });
  await page.click('#startBtn');
  await page.waitForTimeout(300);
  console.log('after click state', await page.evaluate(() => LB.state));
  // real keyboard play for a few seconds
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(400); await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT + 'd_play1.png' });
  await page.keyboard.press('Space'); await page.waitForTimeout(150);
  await page.screenshot({ path: OUT + 'd_hop.png' });
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('KeyP'); await page.waitForTimeout(200);
  console.log('pause state', await page.evaluate(() => LB.state));
  await page.screenshot({ path: OUT + 'd_pause.png' });
  await page.keyboard.press('KeyP'); await page.waitForTimeout(100);
  console.log('resume state', await page.evaluate(() => LB.state));
  await page.keyboard.press('KeyM'); console.log('muted', await page.evaluate(() => localStorage.getItem('latebell96_muted')));
  await page.keyboard.press('KeyM');

  // snapshots at key locations via sim teleport
  for (const [y, name] of [[700, 'hopzone'], [1250, 'tents'], [1700, 'bus'], [2290, 'paloma'], [2975, 'cross'], [3560, 'plaza'], [3790, 'hotel'], [4690, 'school']]) {
    await page.evaluate((y) => { LB.start(); const S = LB.S; S.kid.y = y; S.t = (y / 56); for (let i = 0; i < 40; i++) LB.update(1/60); }, y);
    await page.waitForTimeout(60);
    await page.screenshot({ path: OUT + 'd_' + name + '.png', clip: await page.locator('#stage').boundingBox() });
  }
  // full bot runs
  const r1 = await simRun(page, 'bot run 1');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: OUT + 'd_results.png' });
  console.log('again btn', await page.locator('#againBtn').count(), 'best', await page.evaluate(() => localStorage.getItem('latebell96_best')));
  // idle run (no input at all) to see a lazy-walk time
  await page.evaluate(() => { LB.start(); for (const k in LB.keys) LB.keys[k] = false; let t = 0; while (LB.state === 'play' && t < 300) { LB.update(1/60); t += 1/60; } window._idle = { t, res: LB.S.res, y: LB.S.kid.y }; });
  console.log('idle run', JSON.stringify(await page.evaluate(() => window._idle)));
  // Enter restarts from results
  await page.waitForTimeout(2500);
  await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  console.log('after Enter', await page.evaluate(() => [LB.state, LB.S.kid.y]));
  await page.keyboard.press('KeyR'); await page.waitForTimeout(100);
  console.log('after R', await page.evaluate(() => [LB.state, LB.S.kid.y.toFixed(0)]));

  // ---------- phone portrait touch ----------
  const ctxM = await browser.newContext({ ...devices['iPhone 13'] });
  const mp = await ctxM.newPage();
  mp.on('pageerror', e => errs.push('m pageerror ' + e.message));
  await mp.goto(URL); await mp.waitForTimeout(700);
  await mp.screenshot({ path: OUT + 'm_title.png' });
  await mp.tap('#startBtn'); await mp.waitForTimeout(300);
  console.log('mobile state', await mp.evaluate(() => [LB.state, document.body.className]));
  // drive stick with touch via CDP-less pointer emulation: dispatch pointer events
  const sb = await mp.locator('#stick').boundingBox();
  const x0 = sb.x + sb.width / 2, y0 = sb.y + sb.height / 2;
  await mp.evaluate(({ x0, y0 }) => {
    const el = document.getElementById('stick');
    const ev = (t, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }));
    ev('pointerdown', x0, y0); ev('pointermove', x0 + 40, y0 - 30); window._ev = ev;
  }, { x0, y0 });
  await mp.waitForTimeout(600);
  const stickState = await mp.evaluate(() => [LB.stick.x.toFixed(2), LB.stick.y.toFixed(2), LB.S.kid.x.toFixed(1), LB.S.kid.sp.toFixed(1)]);
  console.log('stick', stickState);
  await mp.evaluate(() => { const el = document.getElementById('hopB'); el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 8, bubbles: true, pointerType: 'touch' })); });
  await mp.waitForTimeout(80); console.log('hop via touch', await mp.evaluate(() => LB.S.kid.hop > 0 || LB.S.kid.hopCD > 0));
  await mp.evaluate(() => { document.getElementById('spB').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, bubbles: true, pointerType: 'touch' })); });
  await mp.waitForTimeout(400);
  console.log('sprint via touch', await mp.evaluate(() => [LB.S.kid.sprint, LB.S.kid.stam.toFixed(0)]));
  await mp.evaluate(() => { document.getElementById('spB').dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, bubbles: true, pointerType: 'touch' })); window._ev('pointerup', 0, 0); });
  await mp.screenshot({ path: OUT + 'm_play.png' });
  await mp.evaluate(() => { const S = LB.S; S.kid.y = 1390; for (let i = 0; i < 50; i++) LB.update(1/60); });
  await mp.waitForTimeout(60);
  await mp.screenshot({ path: OUT + 'm_bus.png' });
  const mr = await simRun(mp, 'mobile bot run');
  await mp.waitForTimeout(2600);
  await mp.screenshot({ path: OUT + 'm_results.png' });
  await mp.tap('#againBtn'); await mp.waitForTimeout(200);
  console.log('mobile retry', await mp.evaluate(() => [LB.state, LB.S.kid.y.toFixed(0)]));
  // landscape phone
  const ctxL = await browser.newContext({ ...devices['iPhone 13 landscape'] });
  const lp = await ctxL.newPage(); await lp.goto(URL); await lp.waitForTimeout(500); await lp.tap('#startBtn'); await lp.waitForTimeout(800);
  await lp.screenshot({ path: OUT + 'l_play.png' });
  console.log('ERRORS', errs);
  await browser.close();
})();
