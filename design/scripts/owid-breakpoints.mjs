// Resizes the single Data Insight page from 1440 down to 360 in 40px steps (plus the widths on either side of
// each @media bound found in its CSS) and records layout facts at each width. Prints only widths where something changes.
// Also checks which key insight is selected when /poverty is opened with no ?insight= parameter.
import { launch } from './capture-refs.mjs';
import fs from 'node:fs';
const PAGE = 'https://ourworldindata.org/data-insights/europe-is-older-but-latin-america-is-aging-faster';
const OUT = new globalThis.URL('../research-data/owid/', import.meta.url).pathname;
const b = await launch();
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 900 });
await p.goto(PAGE, { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise(r => setTimeout(r, 2000));
await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(b => /reject optional/i.test(b.innerText || '')); if (x) x.click(); });
const facts = () => p.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const r = (s) => { const e = q(s); if (!e) return 'none'; const b = e.getBoundingClientRect(); if (!b.width) return 'hidden'; return `${Math.round(b.x)},${Math.round(b.width)}x${Math.round(b.height)}`; };
  const cs = (s, k) => { const e = q(s); return e ? getComputedStyle(e)[k] : 'none'; };
  return {
    navLinks: cs('nav.site-primary-links', 'display'), search: r('.SiteSearchNavigation'), breadcrumb: r('.latest-breadcrumb'),
    card: r('.standalone-post-body'), cardPad: cs('.standalone-post-body', 'padding'), pageBg: cs('.standalone-post-page', 'backgroundColor') + ' / body ' + cs('body', 'backgroundColor'),
    h1: cs('.standalone-post-body h1', 'fontSize') + '/' + cs('.standalone-post-body h1', 'lineHeight'),
    p: cs('.standalone-post-body p.article-block__text', 'fontSize') + '/' + cs('.standalone-post-body p.article-block__text', 'lineHeight'),
    figure: r('.standalone-post-body figure.article-block__image'), figMb: cs('.standalone-post-body figure.article-block__image', 'marginBottom'),
    download: r('.article-block__image-download-button') + ' op' + cs('.article-block__image-download-button', 'opacity'),
    footer: cs('.standalone-post-body__footer', 'flexDirection') + ' ' + cs('.standalone-post-body__footer', 'display'), copy: r('.copy-link-button'),
    carouselCard: r('.latest-carousel__card'), carouselImg: r('.latest-carousel__card-left'), dots: r('[class*="latest-carousel__dots"], [class*="carousel__dot"], [class*="pagination"]'),
    seeAll: r('.latest-carousel-section__see-all'), carouselH2: cs('.latest-carousel-section h2', 'fontSize'),
    floatButtons: [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().width > 20 && e.getBoundingClientRect().height > 20).length,
  };
});
const media = await p.evaluate(() => { const s = new Set(); for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.type === 4) s.add(r.conditionText); } catch (e) {} } return [...s]; });
const bounds = new Set();
for (const m of media) for (const [, kind, n] of m.matchAll(/(max|min)-width:\s*(\d+)px/g)) { const v = +n; if (v >= 360 && v <= 1440) { bounds.add(kind === 'max' ? v : v - 1); bounds.add(kind === 'max' ? v + 1 : v); } }
const widths = [...new Set([...Array.from({ length: 28 }, (_, i) => 1440 - i * 40), 360, ...bounds])].filter(w => w >= 360 && w <= 1440).sort((a, b) => b - a);
const rows = [];
for (const w of widths) { await p.setViewport({ width: w, height: 900 }); await new Promise(r => setTimeout(r, 350)); rows.push({ w, ...(await facts()) }); }
// widths where a layout fact other than plain proportional resizing changed
const changes = []; const keys = Object.keys(rows[0]).filter(k => k !== 'w');
const shape = (v) => String(v).replace(/\d+,(\d+)x/g, 'Wx').replace(/x\d+/g, 'xH'); // ignore pure size changes for rect fields
for (let i = 1; i < rows.length; i++) { const d = []; for (const k of keys) if (shape(rows[i][k]) !== shape(rows[i - 1][k]) || (['h1', 'p', 'cardPad', 'figMb', 'carouselH2', 'navLinks', 'footer'].includes(k) && rows[i][k] !== rows[i - 1][k])) d.push(`${k}: ${rows[i - 1][k]} -> ${rows[i][k]}`); if (d.length) changes.push({ from: rows[i - 1].w, to: rows[i].w, d }); }
// default key insight on /poverty
const q = await b.newPage(); await q.setViewport({ width: 1440, height: 900 });
await q.goto('https://ourworldindata.org/poverty', { waitUntil: 'networkidle2', timeout: 60000 }); await new Promise(r => setTimeout(r, 2000));
const pov = await q.evaluate(() => ({ url: location.href, selected: [...document.querySelectorAll('.article-block__key-insights button.thumb')].map(t => t.getAttribute('aria-selected') + ' ' + t.innerText.slice(0, 40)) }));
fs.writeFileSync(`${OUT}insight-breakpoints.json`, JSON.stringify({ widths, media, rows, changes, povertyDefault: pov }, null, 1));
console.log(JSON.stringify(changes, null, 1)); console.log(JSON.stringify(pov));
await b.close();
