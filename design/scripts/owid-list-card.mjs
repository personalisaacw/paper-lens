// Measures the list-page Data Insight card ("Expanded" view and "Compact" view) at desktop and phone-portrait.
import { launch, open } from './capture-refs.mjs';
import fs from 'node:fs';
const PAGE = 'https://ourworldindata.org/data-insights';
const OUT = new globalThis.URL('../research-data/owid/', import.meta.url).pathname;
const SHOTS = new globalThis.URL('../screenshots/refs/owid/', import.meta.url).pathname;
const PARTS = {
  pageBg: '.latest-page', header: '.latest-page-header', article: 'article.latest-data-insight-expanded', meta: '.latest-hit-metadata', metaType: '.latest-hit-metadata__left', metaTag: '.latest-hit-metadata__area-tag', metaDate: '.latest-hit-metadata__dateline',
  card: '.latest-data-insight-expanded__card', title: '.latest-data-insight-expanded__title', byline: '.latest-data-insight-expanded__authors', image: '.latest-data-insight-expanded__image', imageImg: '.latest-data-insight-expanded__image img',
  blocks: '.latest-data-insight-expanded__blocks', p: '.latest-data-insight-expanded__blocks p.article-block__text', cta: '.latest-data-insight-expanded__blocks .article-block__cta a', copy: '.latest-data-insight-expanded__copy-link', pill: '.latest-topic-facets__topic-pill', viewToggle: '.latest-view-toggle',
};
const PROPS = ['fontFamily','fontSize','lineHeight','fontWeight','letterSpacing','textTransform','color','backgroundColor','padding','margin','borderTop','borderBottom','borderRadius','boxShadow','outline','gap','display','gridTemplateColumns'];
const measure = (p) => p.evaluate((PARTS, PROPS) => { const out = { parts: {} };
  for (const [k, s] of Object.entries(PARTS)) { const el = document.querySelector(s); if (!el) { out.parts[k] = null; continue; } const cs = getComputedStyle(el); const o = {}; for (const pr of PROPS) o[pr] = cs[pr]; const r = el.getBoundingClientRect(); o.rect = [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; o.text = (el.innerText||'').trim().slice(0,70); out.parts[k] = o; }
  const art = document.querySelector('article.latest-data-insight-expanded, article[class*="latest-data-insight"]');
  const seq = art ? [...art.querySelectorAll(':scope > *, :scope > * > *')] : [];
  let prev = null; out.seq = [];
  for (const el of seq) { const r = el.getBoundingClientRect(); if (!r.height) continue; out.seq.push({ el: el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0], top: Math.round(r.top + scrollY), h: Math.round(r.height), x: Math.round(r.x), w: Math.round(r.width) }); }
  const arts = [...document.querySelectorAll('article[class*="latest-data-insight"]')].slice(0, 3).map(a => { const r = a.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height), a.className.split(' ')[0]]; });
  out.articles = arts; return out; }, PARTS, PROPS);
const b = await launch();
for (const vp of ['desktop', 'phone-portrait']) {
  const p = await open(b, PAGE, vp);
  const data = { url: p.url(), expanded: await measure(p) };
  const art = await p.$('article.latest-data-insight-expanded');
  const bx = await art.boundingBox();
  await p.screenshot({ path: `${SHOTS}list-card-expanded-${vp}.png`, clip: { x: 0, y: bx.y - 16, width: p.viewport().width, height: Math.min(bx.height + 32, 1800) }, captureBeyondViewport: true });
  // switch to compact view
  const switched = await p.evaluate(() => { const l = [...document.querySelectorAll('.latest-view-toggle__option')].find(l => /compact/i.test(l.innerText)); if (l) { l.click(); return true; } return false; });
  await new Promise(r => setTimeout(r, 1500));
  data.compactSwitched = switched;
  data.compact = await p.evaluate(() => { const a = [...document.querySelectorAll('article')].slice(0, 4); return a.map(e => { const r = e.getBoundingClientRect(); const t = e.querySelector('h2,h3'); const cs = t ? getComputedStyle(t) : null; const img = e.querySelector('img'); const ir = img ? img.getBoundingClientRect() : null; return { cls: e.className.slice(0, 90), rect: [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)], title: t && t.innerText.slice(0, 60), titleFont: cs && `${cs.fontSize}/${cs.lineHeight} w${cs.fontWeight}`, img: ir && [Math.round(ir.width), Math.round(ir.height)], bg: getComputedStyle(e).backgroundColor, text: e.innerText.slice(0, 160) }; }); });
  const first = await p.$('main article');
  if (first) { const fb = await first.boundingBox(); await p.screenshot({ path: `${SHOTS}list-compact-${vp}.png`, clip: { x: 0, y: Math.max(0, fb.y - 60), width: p.viewport().width, height: Math.min(900, p.viewport().height * 1.2) }, captureBeyondViewport: true }); }
  fs.writeFileSync(`${OUT}list-card-${vp}.json`, JSON.stringify(data, null, 1));
  await p.close();
}
await b.close();
