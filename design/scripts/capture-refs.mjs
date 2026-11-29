// Visual research capture: screenshots + computed styles + media queries for reference sites.
// Usage (from repo root):  CHROME_PATH="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" \
//   node design/scripts/capture-refs.mjs [site ...]        sites: tufte owid alphaxiv extra (default: all)
// Output: design/screenshots/refs/<site>/<page>-<viewport>.png  (viewport shot)
//         design/screenshots/refs/<site>/<page>-<viewport>-full.jpg (full page JPEG, height capped at 6000px)
//         design/research-data/<site>/<page>-<viewport>.json (computed styles, media queries)
// Puppeteer comes from tests/node_modules (cd tests && npm install).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(ROOT, 'tests', 'package.json'));
const puppeteer = require('puppeteer');

export const VIEWPORTS = {
  'phone-portrait': { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  'phone-landscape': { width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  'tablet-portrait': { width: 820, height: 1180, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  'desktop': { width: 1440, height: 900, deviceScaleFactor: 1 },
};
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const DESKTOP_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const COMMON = ['body', 'h1', 'h2', 'h3', 'p', 'a', 'button', 'nav', 'header', 'footer', 'main', 'article', 'figure', 'figcaption', 'blockquote', 'code', 'input'];
export const SITES = {
  tufte: { pages: { home: 'https://edwardtufte.github.io/tufte-css/' },
    selectors: ['article', 'section', 'p', 'span.sidenote', 'span.marginnote', 'label.margin-toggle', 'label.sidenote-number', 'input.margin-toggle', 'span.newthought', 'p.subtitle', 'div.epigraph', 'figure', 'figure.fullwidth', 'figcaption', 'table', 'pre.code', 'a:link'] },
  owid: { pages: {
      insights: 'https://ourworldindata.org/data-insights',
      insight: 'https://ourworldindata.org/data-insights/europe-is-older-but-latin-america-is-aging-faster',
      launch: 'https://ourworldindata.org/launching-data-insights',
      twocol: 'https://ourworldindata.org/redesigning-from-one-to-two-columns',
      poverty: 'https://ourworldindata.org/poverty' },
    selectors: ['[class*="data-insight"]', '[class*="DataInsight"]', '[class*="key-insights"]', '[class*="KeyInsights"]', '[class*="insight"] h1', '[class*="insight"] h2', '[class*="insight"] img', '[class*="insight"] figure', '[class*="source"]', '[class*="byline"]', '[class*="tab"]', '[role="tab"]', 'article', 'img', 'figure'] },
  alphaxiv: { pages: {
      feed: 'https://www.alphaxiv.org',
      abs: 'https://www.alphaxiv.org/abs/2411.01281',
      overview: 'https://www.alphaxiv.org/overview/2411.01281' },
    selectors: ['aside', '[role="tablist"]', '[role="tab"]', 'button', 'a', 'input', 'h1', 'h2', 'h3', 'p', 'article', 'nav', 'header', 'img', 'figure', 'mjx-container', '.katex', 'pre', 'code', '[class*="card"]', '[class*="Card"]', '[class*="badge"]', '[class*="tag"]', '[class*="border"]', '[class*="rounded"]'] },
  extra: { pages: {
      gwern: 'https://gwern.net/design',
      distill: 'https://distill.pub/2017/momentum/',
      semreader: 'https://www.semanticscholar.org/reader/204e3073870fae3d05bcbc2f6a8e263d9b72e776' },
    selectors: ['.sidenote', '#sidenote-column-left', '#sidenote-column-right', 'd-title', 'd-byline', 'd-article', 'd-cite', 'd-footnote', 'dt-byline', '.byline', 'p', 'h1', 'h2'] },
};
const PROPS = ['fontFamily', 'fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'textTransform', 'fontVariant', 'fontFeatureSettings', 'color', 'backgroundColor', 'maxWidth', 'width', 'height', 'padding', 'margin', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius', 'boxShadow', 'display', 'position', 'float', 'gap', 'gridTemplateColumns', 'textDecoration', 'transition'];

async function extract(page, selectors) {
  return page.evaluate((selectors, PROPS) => {
    const pick = (el) => { const cs = getComputedStyle(el); const o = {}; for (const p of PROPS) o[p] = cs[p]; const r = el.getBoundingClientRect(); o.rect = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; o.text = (el.innerText || '').trim().slice(0, 80); o.cls = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).slice(0, 160); return o; };
    const out = { url: location.href, title: document.title, vw: innerWidth, vh: innerHeight, docH: document.documentElement.scrollHeight, styles: {}, media: [], sheets: [], fonts: [], rootVars: {} };
    for (const s of selectors) { let els = []; try { els = [...document.querySelectorAll(s)]; } catch (e) { continue; } const vis = els.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); if (!els.length) continue; out.styles[s] = { count: els.length, visible: vis.length, samples: (vis.length ? vis : els).slice(0, 3).map(pick) }; }
    const seen = new Set();
    const walk = (rules, sheet) => { for (const r of rules) { if (r.media && r.conditionText !== undefined && r.type === 4) { const k = r.conditionText; if (!seen.has(k)) { seen.add(k); out.media.push(k); } } if (r.cssRules && r.type !== 1) { try { walk(r.cssRules, sheet); } catch (e) {} } if (r.type === 1 && r.selectorText === ':root') { for (const p of r.style) if (p.startsWith('--')) out.rootVars[p] = r.style.getPropertyValue(p).trim(); } } };
    for (const sh of document.styleSheets) { try { walk(sh.cssRules, sh); out.sheets.push({ href: sh.href, ok: true }); } catch (e) { out.sheets.push({ href: sh.href, ok: false }); } }
    document.fonts.forEach(f => { if (f.status === 'loaded') out.fonts.push(`${f.family} ${f.weight} ${f.style}`); });
    out.fonts = [...new Set(out.fonts)];
    out.darkPref = matchMedia('(prefers-color-scheme: dark)').matches;
    return out;
  }, selectors, PROPS);
}

export async function launch() {
  return puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
}
export async function open(browser, url, vpName, { dark = false } = {}) {
  const vp = VIEWPORTS[vpName];
  const page = await browser.newPage();
  await page.setUserAgent(vp.isMobile ? MOBILE_UA : DESKTOP_UA);
  await page.setViewport(vp);
  if (dark) await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  try { await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 }); } catch (e) { console.warn('  slow load', url, e.message); }
  await new Promise(r => setTimeout(r, 2500));
  // dismiss cookie banners (decline optional cookies) so they don't cover the page
  const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /reject optional|reject all|decline|only necessary|necessary only/i.test(b.innerText || '')); if (b) { b.click(); return true; } return false; });
  if (hit) await new Promise(r => setTimeout(r, 800));
  return page;
}
export async function shoot(page, file, { full = true, maxH = 6000 } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  if (full) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    const w = page.viewport().width;
    await page.screenshot({ path: file.replace(/\.png$/, '-full.jpg'), type: 'jpeg', quality: 60, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(h, maxH) } });
  }
}

async function main() {
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SITES);
  const browser = await launch();
  for (const site of want) {
    const cfg = SITES[site];
    for (const [name, url] of Object.entries(cfg.pages)) {
      for (const vp of Object.keys(VIEWPORTS)) {
        console.log(site, name, vp);
        const page = await open(browser, url, vp);
        try {
          await shoot(page, path.join(ROOT, 'design/screenshots/refs', site, `${name}-${vp}.png`));
          const data = await extract(page, [...new Set([...COMMON, ...cfg.selectors])]);
          const dir = path.join(ROOT, 'design/research-data', site); fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, `${name}-${vp}.json`), JSON.stringify(data, null, 1));
        } catch (e) { console.warn('  failed', e.message); }
        await page.close();
      }
    }
  }
  await browser.close();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
