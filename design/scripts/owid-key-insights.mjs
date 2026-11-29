// Studies the "Key Insights" block on https://ourworldindata.org/poverty at desktop and phone-portrait:
// measures the thumb strip and slide, clicks the next insight, records what changes, screenshots both states.
import { launch, open } from './capture-refs.mjs';
import fs from 'node:fs';
const PAGE = 'https://ourworldindata.org/poverty';
const OUT = new globalThis.URL('../research-data/owid/', import.meta.url).pathname;
const SHOTS = new globalThis.URL('../screenshots/refs/owid/', import.meta.url).pathname;
const PROPS = ['fontFamily','fontSize','lineHeight','fontWeight','letterSpacing','textTransform','color','backgroundColor','padding','margin','borderTop','borderBottom','borderLeft','borderRadius','boxShadow','outline','width','height','overflow','maxHeight','display','transition','cursor','maskImage','webkitMaskImage'];
const state = (p) => p.evaluate((PROPS) => {
  const st = (el) => { if (!el) return null; const cs = getComputedStyle(el); const o = {}; for (const k of PROPS) o[k] = cs[k]; const r = el.getBoundingClientRect(); o.rect = [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; o.cls = String(el.className).slice(0, 120); o.attrs = [...el.attributes].filter(a => /aria|role|data-|tabindex/.test(a.name)).map(a => `${a.name}=${a.value}`).join(' '); o.text = (el.innerText || '').trim().slice(0, 90); return o; };
  const blk = document.querySelector('.article-block__key-insights');
  const thumbs = [...blk.querySelectorAll('button.thumb')];
  const slides = [...blk.querySelectorAll('.slide')];
  const vis = slides.filter(s => s.getBoundingClientRect().height > 0);
  const active = vis[0];
  const sc = blk.querySelector('.react-horizontal-scrolling-menu--scroll-container');
  return {
    url: location.href, scrollY: Math.round(scrollY),
    block: st(blk), heading: st(blk.querySelector('h1, h2')), thumbsWrap: st(blk.querySelector('.thumbs')),
    thumbs: thumbs.map(st), thumbInner: thumbs.slice(0, 2).map(t => [...t.querySelectorAll('*')].slice(0, 4).map(st)),
    slidesCount: slides.length, visibleSlides: vis.length, slideAttrs: slides.map(s => [...s.attributes].map(a => `${a.name}=${a.value}`).join(' ')),
    active: st(active), title: st(active && active.querySelector('.key-insights-title')), content: st(active && active.querySelector('.content')),
    contentCol: st(active && active.querySelector('.article-block__key-insights-content-column')), asset: st(active && active.querySelector('.key-insight__asset-container')),
    p: st(active && active.querySelector('p.article-block__text')),
    arrows: [...blk.querySelectorAll('[class*="arrow"] button, button[class*="arrow"]')].map(st),
    readMore: [...(active ? active.querySelectorAll('button, a') : [])].filter(e => /more|expand|read/i.test(e.innerText)).map(st),
    scrollContainer: sc && { scrollLeft: sc.scrollLeft, scrollWidth: sc.scrollWidth, clientWidth: sc.clientWidth, snap: getComputedStyle(sc).scrollSnapType, ox: getComputedStyle(sc).overflowX },
  };
}, PROPS);
const b = await launch();
const result = {};
for (const vp of ['desktop', 'phone-portrait']) {
  const p = await open(b, PAGE, vp);
  const blk = await p.$('.article-block__key-insights');
  // decline cookies if the banner is still up, then let the lazy chart load
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /reject optional/i.test(b.innerText || '')); if (b) b.click(); });
  await p.evaluate(async () => { const a = document.querySelector('.article-block__key-insights .key-insight__asset-container'); a.scrollIntoView(); await new Promise(r => setTimeout(r, 3000)); });
  await blk.scrollIntoView(); await new Promise(r => setTimeout(r, 1500));
  // record sticky/fixed elements, then hide them only for the clipped screenshots (they would otherwise be painted mid-clip)
  const sticky = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 0).map(e => ({ cls: String(e.className).slice(0, 80), pos: getComputedStyle(e).position, top: getComputedStyle(e).top, h: Math.round(e.getBoundingClientRect().height), text: (e.innerText || '').trim().slice(0, 60).replace(/\n/g, ' | ') })));
  const hideSticky = () => p.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (['sticky', 'fixed'].includes(getComputedStyle(e).position)) e.dataset.plHidden = e.style.visibility = 'hidden'; });
  await hideSticky();
  const s1 = await state(p);
  const bx = await blk.boundingBox();
  const sy = await p.evaluate(() => scrollY);
  const clipH = (h) => Math.min(h, vp === 'desktop' ? 1000 : 1700);
  await p.screenshot({ path: `${SHOTS}poverty-keyinsights-1-${vp}.png`, clip: { x: 0, y: bx.y + sy - 16, width: p.viewport().width, height: clipH(bx.height + 32) }, captureBeyondViewport: true });
  const idx = await p.evaluate(() => { const t = [...document.querySelectorAll('.article-block__key-insights button.thumb')]; return t.findIndex(x => /selected|active/.test(x.className) || x.getAttribute('aria-selected') === 'true'); });
  const thumbs = await p.$$('.article-block__key-insights button.thumb');
  const next = (idx >= 0 ? idx : 0) + 1;
  if (vp === 'desktop') await thumbs[next].click(); else await thumbs[next].tap();
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(async () => { const a = document.querySelector('.article-block__key-insights .slide[data-active="true"] .key-insight__asset-container'); if (a) a.scrollIntoView(); await new Promise(r => setTimeout(r, 3000)); });
  const s2 = await state(p);
  const bx2 = await blk.boundingBox(); const sy2 = await p.evaluate(() => scrollY);
  await p.screenshot({ path: `${SHOTS}poverty-keyinsights-2-${vp}.png`, clip: { x: 0, y: bx2.y + sy2 - 16, width: p.viewport().width, height: clipH(bx2.height + 32) }, captureBeyondViewport: true });
  const tw = await p.$('.article-block__key-insights .thumbs'); const tb = await tw.boundingBox();
  await p.screenshot({ path: `${SHOTS}poverty-keyinsights-thumbs-${vp}.png`, clip: { x: 0, y: tb.y + sy2 - 8, width: p.viewport().width, height: tb.height + 16 }, captureBeyondViewport: true });
  let hover = null;
  if (vp === 'desktop') {
    const h = thumbs[next + 1];
    const read = () => h.evaluate(e => { const c = getComputedStyle(e); return { bg: c.backgroundColor, color: c.color, b: c.borderTop, sh: c.boxShadow }; });
    const before = await read(); await h.hover(); await new Promise(r => setTimeout(r, 400)); hover = { before, after: await read() };
  }
  const kb = await p.evaluate(() => { const t = document.querySelector('.article-block__key-insights button.thumb'); t.focus(); const cs = getComputedStyle(t); return { focusOutline: cs.outline, focusShadow: cs.boxShadow }; });
  result[vp] = { sticky, activeIdxBefore: idx, clicked: next, before: s1, after: s2, hover, keyboardFocus: kb };
  await p.close();
}
fs.writeFileSync(`${OUT}poverty-keyinsights.json`, JSON.stringify(result, null, 1));
await b.close();
