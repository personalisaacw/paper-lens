// Screenshots of Paper Lens at the four design viewports, for before/after comparison.
//   node design/capture.mjs <out-dir>            e.g. node design/capture.mjs design/screenshots/after
// Opens artifact/index.html straight from disk (no Claude runtime), so it shows the built-in sample paper.
//
// Needs `puppeteer` or `puppeteer-core`. Point PL_TOOLS at a folder whose node_modules has it, or run
// `cd tests && npm install` first. CHROME_PATH picks the browser (default: /usr/bin/google-chrome).
// Offline sandboxes: if PL_TOOLS/node_modules also has `mathjax@3`, `@fontsource/ibm-plex-sans`,
// `@fontsource/source-serif-4` and `@fontsource/ibm-plex-mono`, CDN requests for MathJax and Google
// Fonts are answered from those local copies so the screenshots match what a real browser shows.
import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE);
const TOOLS = process.env.PL_TOOLS || path.join(ROOT, 'tests');
const req = createRequire(path.join(TOOLS, 'noop.js'));
let puppeteer; try { puppeteer = req('puppeteer'); } catch { puppeteer = req('puppeteer-core'); }
const OUT = path.resolve(process.argv[2] || path.join(HERE, 'screenshots', 'after'));
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: 'phone-portrait', width: 390, height: 844, mobile: true },
  { name: 'phone-landscape', width: 844, height: 390, mobile: true },
  { name: 'tablet-portrait', width: 820, height: 1180, mobile: true },
  { name: 'desktop', width: 1440, height: 900, mobile: false },
];
const NM = path.join(TOOLS, 'node_modules');
const has = p => fs.existsSync(path.join(NM, p));
const FONTS = [
  ['IBM Plex Sans', '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-%W-normal.woff2', [400, 500, 600]],
  ['Source Serif 4', '@fontsource/source-serif-4/files/source-serif-4-latin-%W-normal.woff2', [400, 600, 700]],
  ['IBM Plex Mono', '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-%W-normal.woff2', [400, 500]],
];
function fontCss() {
  return FONTS.filter(([, p]) => has(p.split('/files')[0])).flatMap(([fam, p, ws]) => ws.map(w =>
    `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;font-display:swap;src:url(https://fonts.gstatic.com/local/${p.replace('%W', w)}) format('woff2')}`)).join('\n');
}
async function offline(page) {
  if (!has('mathjax') && !has('@fontsource')) return;
  await page.setRequestInterception(true);
  page.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://fonts.googleapis.com/css2')) return r.respond({ status: 200, contentType: 'text/css', body: fontCss() });
    if (u.startsWith('https://fonts.gstatic.com/local/')) {
      const f = path.join(NM, decodeURIComponent(u.slice('https://fonts.gstatic.com/local/'.length)));
      return fs.existsSync(f) ? r.respond({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } }) : r.respond({ status: 404, body: '' });
    }
    const mj = u.match(/^https:\/\/cdn\.jsdelivr\.net\/npm\/mathjax@3[^/]*\/(.*)$/);
    if (mj && has('mathjax')) {
      const f = path.join(NM, 'mathjax', mj[1]);
      return fs.existsSync(f) ? r.respond({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(f) }) : r.respond({ status: 404, body: '' });
    }
    if (/^https?:/.test(u)) return r.respond({ status: 404, body: '' });
    r.continue();
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome' });
const errors = [];
try {
  for (const scheme of ['light', 'dark']) for (const vp of VIEWPORTS) {
    if (scheme === 'dark' && vp.name !== 'phone-portrait' && vp.name !== 'desktop') continue;
    const p = await browser.newPage();
    p.on('pageerror', e => errors.push(vp.name + ': ' + e.message));
    await offline(p);
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
    await p.setViewport({ width: vp.width, height: vp.height, isMobile: vp.mobile, hasTouch: vp.mobile, deviceScaleFactor: 1 });
    await p.goto(pathToFileURL(path.join(ROOT, 'artifact', 'index.html')).href, { waitUntil: 'networkidle0' });
    await p.evaluate(() => document.fonts.ready); await sleep(1500);
    const tag = scheme === 'dark' ? '-dark' : '';
    await p.screenshot({ path: path.join(OUT, `reader-full-${vp.name}${tag}.png`), fullPage: true });
    if (scheme === 'dark') {
      await p.evaluate(() => { document.querySelector('#paper').scrollIntoView({ block: 'start' }); window.scrollBy(0, -8); });
      await sleep(300); await p.screenshot({ path: path.join(OUT, `reader-top-${vp.name}-dark.png`) });
      await p.evaluate(() => { const t = document.querySelector('#s-the-question .term'); t.scrollIntoView({ block: 'center' }); t.click(); });
      await sleep(700); await p.screenshot({ path: path.join(OUT, `margin-note-${vp.name}-dark.png`) });
      await p.close(); continue;
    }
    // Key regions, scrolled into view at the viewport size
    for (const [name, sel] of [['top', '#paper'], ['protocol', '#s-protocol'], ['results', '#s-results']]) {
      const ok = await p.evaluate(s => { const el = document.querySelector(s); if (!el) return false; el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -8); return true; }, sel);
      if (ok) { await sleep(300); await p.screenshot({ path: path.join(OUT, `reader-${name}-${vp.name}.png`) }); }
    }
    // A sidenote: opened below its line in a narrow column, beside it in a wide one
    const hasSn = await p.evaluate(() => { const s = document.querySelector('#s-protocol .sn') || document.querySelector('#paper .sn'); if (!s) return false; s.scrollIntoView({ block: 'center' }); if (getComputedStyle(s.querySelector('.sn-body')).float !== 'right') s.querySelector('.sn-ref').click(); return true; });
    if (hasSn) { await sleep(300); await p.screenshot({ path: path.join(OUT, `sidenote-${vp.name}.png`) }); await p.evaluate(() => document.querySelectorAll('.sn.open .sn-ref').forEach(r => r.click())); }
    // A term's margin note
    await p.evaluate(() => { const t = document.querySelector('#s-the-question .term') || document.querySelector('#paper .term'); t.scrollIntoView({ block: 'center' }); t.click(); });
    await sleep(700); await p.screenshot({ path: path.join(OUT, `margin-note-${vp.name}.png`) });
    // Trail and Notebook
    await p.evaluate(() => { document.querySelector('#closeSheet').click(); document.querySelector('[data-tab=notebook]').click(); window.scrollTo(0, 0); });
    await sleep(300); await p.screenshot({ path: path.join(OUT, `notebook-${vp.name}.png`) });
    await p.evaluate(() => { document.querySelector('[data-tab=trail]').click(); window.scrollTo(0, 0); });
    await sleep(300); await p.screenshot({ path: path.join(OUT, `trail-${vp.name}.png`) });
    await p.close();
  }
} finally { await browser.close(); }
console.log('saved to', OUT); if (errors.length) { console.log('page errors:\n  ' + errors.join('\n  ')); process.exitCode = 1; }
