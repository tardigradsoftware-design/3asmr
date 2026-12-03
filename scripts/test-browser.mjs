// Real-browser smoke test: console errors, every mode renders, mobile sheet, export.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { createRequire } from 'node:module';

// Extract the bundled AL2023 shared libraries (we are not on AWS Lambda,
// so the package skips this step) and point the loader at them.
const require = createRequire(import.meta.url);
const lambdafs = require('@sparticuz/chromium/build/lambdafs.js').default;
const chromiumBin = path.join(path.dirname(require.resolve('@sparticuz/chromium/package.json')), 'bin');
await lambdafs.inflate(path.join(chromiumBin, 'al2023.tar.br'));
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib' + (process.env.LD_LIBRARY_PATH ? ':' + process.env.LD_LIBRARY_PATH : '');
process.env.FONTCONFIG_PATH = '/tmp/fonts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(dist, p);
  if (!file.startsWith(dist) || !fs.existsSync(file)) {
    res.writeHead(404); res.end('nf'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(4179, '127.0.0.1', r));

const errors = [];
let failures = 0;
const fail = (m) => { failures++; console.error('  ✗ ' + m); };
const ok = (m) => console.log('  ✓ ' + m);

const browser = await puppeteer.launch({
  args: ['--no-sandbox', '--no-zygote', '--single-process', '--disable-gpu',
    '--disable-dev-shm-usage', '--disable-setuid-sandbox', '--disable-crash-reporter',
    '--disable-breakpad', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
  executablePath: await chromium.executablePath(),
  headless: true,
  timeout: 60000,
  defaultViewport: { width: 1280, height: 860 },
});

try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

  // Preset: short export-friendly settings.
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('3asmr:settings:v1', JSON.stringify({
      mode: 'cpress', seed: 42871, duration: 8, resolution: 540, fps: 30,
    }));
    localStorage.setItem('3asmr:welcomed', '1');
  });
  await page.goto('http://127.0.0.1:4179/?debug=1', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForSelector('.mode-card');
  await new Promise((r) => setTimeout(r, 1200));
  ok('page loaded, mode cards present');

  const pixelCheck = () => page.evaluate(() => {
    const c = document.getElementById('view');
    const g = c.getContext('2d');
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 400) { if (d[i] + d[i + 1] + d[i + 2] > 60) lit++; }
    return lit;
  });

  // Iterate every mode via the UI.
  const modes = await page.$$eval('.mode-card', (els) => els.map((e) => e.querySelector('.mode-name').textContent));
  for (const name of modes) {
    await page.evaluate((n) => {
      const card = [...document.querySelectorAll('.mode-card')].find((c) => c.querySelector('.mode-name').textContent === n);
      card.click();
    }, name);
    await new Promise((r) => setTimeout(r, 1400));
    const lit = await pixelCheck();
    const st = await page.evaluate(() => {
      const s = window.__3asmr.sim;
      return { mode: s.settings.mode, balls: s.balls.length, t: +s.t.toFixed(2), finished: s.finished };
    });
    if (lit < 50) fail(`${name}: canvas appears empty (lit=${lit})`);
    else ok(`${name}: renders (lit=${lit}, balls=${st.balls}, t=${st.t}s)`);
  }

  // Accordion behaviour.
  const accState = await page.evaluate(() => {
    const heads = [...document.querySelectorAll('.acc-head')];
    const target = heads.find((h) => h.textContent.includes('Efektler'));
    target.click();
    const open = target.getAttribute('aria-expanded');
    const others = heads.filter((h) => h !== target && h.getAttribute('aria-expanded') === 'true').length;
    return { open, others };
  });
  if (accState.open === 'true' && accState.others === 0) ok('accordion: single-open works');
  else fail('accordion: ' + JSON.stringify(accState));

  // Slider interaction.
  await page.evaluate(() => {
    const heads = [...document.querySelectorAll('.acc-head')];
    heads.find((h) => h.textContent.includes('Toplar')).click();
  });
  await new Promise((r) => setTimeout(r, 350));
  const sliderWorks = await page.evaluate(() => {
    const r = document.querySelector('input.range');
    if (!r) return false;
    const before = window.__3asmr.settings.ballRadius;
    r.value = String(Number(r.max));
    r.dispatchEvent(new Event('input', { bubbles: true }));
    return window.__3asmr.settings.ballRadius !== before;
  });
  if (sliderWorks) ok('slider updates settings live');
  else fail('slider did not update settings');

  // Mobile layout + bottom sheet.
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await new Promise((r) => setTimeout(r, 500));
  await page.click('#btnSettings');
  await new Promise((r) => setTimeout(r, 450));
  const sheetOpen = await page.evaluate(() => document.body.classList.contains('sheet-open'));
  const panelVisible = await page.evaluate(() => {
    const p = document.getElementById('panel').getBoundingClientRect();
    return p.top < window.innerHeight && p.bottom > 0 && p.height > 100;
  });
  if (sheetOpen && panelVisible) ok('mobile: bottom sheet opens & visible');
  else fail(`mobile sheet: open=${sheetOpen} visible=${panelVisible}`);
  await page.screenshot({ path: path.join(root, 'test-artifacts', 'mobile.png') });
  // Tap the visible top strip of the backdrop (its centre is under the sheet).
  await page.mouse.click(195, 60);
  await new Promise((r) => setTimeout(r, 450));
  const sheetClosed = await page.evaluate(() => !document.body.classList.contains('sheet-open'));
  if (sheetClosed) ok('mobile: backdrop closes sheet');
  else fail('mobile: backdrop did not close sheet');

  // Export (WebCodecs) on desktop viewport.
  await page.setViewport({ width: 1280, height: 860 });
  await page.evaluate(() => {
    const card = [...document.querySelectorAll('.mode-card')].find((c) => c.querySelector('.mode-name').textContent === 'Çift Pres');
    card.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await page.click('#btnExport');
  await new Promise((r) => setTimeout(r, 300));
  await page.click('#exStart');
  await page.waitForFunction(() => !document.getElementById('exResult').hidden, { timeout: 120000 });
  const ex = await page.evaluate(async () => {
    const v = document.getElementById('exVideo');
    if (!Number.isFinite(v.duration) || v.duration === 0) {
      await new Promise((res) => {
        v.addEventListener('loadedmetadata', res, { once: true });
        setTimeout(res, 8000);
        v.load();
      });
    }
    return { src: v.src.slice(0, 5), size: document.getElementById('exSize').textContent, dur: v.duration, w: v.videoWidth, h: v.videoHeight };
  });
  if (ex.src === 'blob:' && ex.size && parseFloat(ex.size) > 0.05 && ex.dur > 3 && ex.w === 540 && ex.h === 960) {
    ok(`export produced video (${ex.size}, ${Number(ex.dur).toFixed(1)}s, ${ex.w}x${ex.h})`);
  } else fail('export result invalid: ' + JSON.stringify(ex));
  await page.screenshot({ path: path.join(root, 'test-artifacts', 'export.png') });

  // Console error report (ignore benign favicon/audio-autoplay noise).
  const realErrors = errors.filter((e) => !/favicon|AudioContext was not allowed|autoplay/i.test(e));
  if (realErrors.length === 0) ok('zero console/page errors');
  else { fail(`${realErrors.length} console errors`); realErrors.slice(0, 8).forEach((e) => console.error('    ' + e)); }
} catch (e) {
  fail('TEST CRASH: ' + e.message);
} finally {
  await browser.close();
  server.close();
}
console.log(failures === 0 ? '\nBROWSER TEST PASS ✓' : `\nBROWSER TEST: ${failures} FAILURE(S) ✗`);
process.exit(failures === 0 ? 0 : 1);
