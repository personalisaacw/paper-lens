// Distill close-ups: byline block (measured) and citation / footnote hover previews; phone tap behaviour.
// Run from repo root: CHROME_PATH=... node design/scripts/extra-distill.mjs
import fs from 'node:fs';
import { launch, open } from './capture-refs.mjs';
const OUT = new URL('../screenshots/refs/extra/', import.meta.url).pathname;
const DATA = new URL('../research-data/extra/', import.meta.url).pathname;
const URL_ = 'https://distill.pub/2017/momentum/';
const wait = ms => new Promise(r => setTimeout(r, ms));
const b = await launch();
const res = {};

const measureByline = () => {
  const P = ['fontFamily', 'fontSize', 'lineHeight', 'fontWeight', 'color', 'textTransform', 'letterSpacing', 'display', 'gridTemplateColumns', 'gap', 'borderTop', 'borderBottom', 'padding', 'margin'];
  const cs = el => { if (!el) return null; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); const o = { tag: el.tagName, cls: String(el.className).slice(0, 60), text: (el.innerText || '').trim().slice(0, 60), rect: { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) } }; for (const k of P) o[k] = s[k]; return o; };
  const bl = document.querySelector('d-byline, .d-byline, dt-byline, .byline');
  if (!bl) return { found: false };
  const root = bl.shadowRoot || bl;
  const q = s => [...root.querySelectorAll(s)];
  return {
    found: true,
    byline: cs(bl),
    inner: cs(root.querySelector('.byline, .byline.grid') || bl.firstElementChild),
    headings: q('h3').slice(0, 4).map(cs),
    authorLinks: q('.author, .name, a').slice(0, 3).map(cs),
    affiliations: q('.affiliation, .affiliations p').slice(0, 3).map(cs),
    paras: q('p').slice(0, 6).map(cs),
    title: cs(document.querySelector('d-title h1, h1')),
    titleSub: cs(document.querySelector('d-title p, h2')),
  };
};

// desktop
{
  const p = await open(b, URL_, 'desktop');
  await wait(1500);
  res.desktop = await p.evaluate(measureByline);
  const y = res.desktop.byline ? res.desktop.byline.rect.y : 0;
  await p.evaluate(y => scrollTo(0, y), Math.max(0, y - 260));
  await wait(600);
  await p.screenshot({ path: OUT + 'distill-byline-desktop.png' });

  // citation hover
  for (const [kind, sel] of [['citation', 'dt-cite, d-cite'], ['footnote', 'dt-fn, d-footnote']]) {
    const els = await p.$$(sel);
    let el = null;
    for (const e of els) { const bb = await e.boundingBox(); if (bb && bb.width > 0) { el = e; break; } }
    res['count_' + kind] = els.length;
    if (!el) continue;
    await el.evaluate(e => e.scrollIntoView({ block: 'center' }));
    await wait(500);
    await el.hover();
    await wait(1500);
    await p.screenshot({ path: OUT + `distill-${kind}-hover-desktop.png` });
    res[kind + 'Hover'] = await el.evaluate(e => {
      const r = e.getBoundingClientRect();
      const root = e.shadowRoot;
      const hb = root && root.querySelector('d-hover-box, .hover-box, #hover-box');
      const marker = root && root.querySelector('span, a, sup');
      const pick = x => { if (!x) return null; const s = getComputedStyle(x); const rr = x.getBoundingClientRect(); return { tag: x.tagName, rect: { x: Math.round(rr.x), y: Math.round(rr.y), w: Math.round(rr.width), h: Math.round(rr.height) }, fontFamily: s.fontFamily, fontSize: s.fontSize, lineHeight: s.lineHeight, color: s.color, bg: s.backgroundColor, border: s.borderTop, radius: s.borderRadius, shadow: s.boxShadow, padding: s.padding, display: s.display, visibility: s.visibility }; };
      // the hover box may also live in the light DOM (d-hover-box elements)
      const ref = e.querySelector('[data-hover-ref]');
      const box = ref && document.getElementById(ref.dataset.hoverRef);
      const boxInner = box && box.firstElementChild;
      const markerEl = e.querySelector('.citation-number, sup, span');
      return { marker: pick(markerEl || marker), markerRect: { w: Math.round(r.width), h: Math.round(r.height) }, text: e.innerText, shadowBox: pick(hb), box: pick(box), boxInner: pick(boxInner), boxText: box ? box.innerText.trim().slice(0, 160) : null };
    });
    await p.mouse.move(5, 5); await wait(600);
  }
  await p.close();
}

// phone-portrait: byline layout, and tapping a citation
{
  const p = await open(b, URL_, 'phone-portrait');
  await wait(1500);
  res.phone = await p.evaluate(measureByline);
  const y = res.phone.byline ? res.phone.byline.rect.y : 0;
  await p.evaluate(y => scrollTo(0, y), Math.max(0, y - 200));
  await wait(600);
  await p.screenshot({ path: OUT + 'distill-byline-phone.png' });
  res.phoneLayout = await p.evaluate(() => ({ innerWidth, docWidth: document.documentElement.scrollWidth, viewportMeta: (document.querySelector('meta[name=viewport]') || {}).content }));
  const els = await p.$$('dt-cite, d-cite');
  let el = null;
  for (const e of els) { const bb = await e.boundingBox(); if (bb && bb.width > 0) { el = e; break; } }
  if (el) {
    await el.evaluate(e => e.scrollIntoView({ block: 'center' }));
    await wait(500);
    await p.screenshot({ path: OUT + 'distill-citation-phone-before.png' });
    const before = p.url();
    await el.tap();
    await wait(1800);
    await p.screenshot({ path: OUT + 'distill-citation-phone-after.png' });
    res.phoneTap = await p.evaluate((u) => {
      const boxes = [...document.querySelectorAll('[id^="dt-cite-hover-box"], d-hover-box')].filter(x => x.getBoundingClientRect().height > 10 && getComputedStyle(x).display !== 'none' && getComputedStyle(x).visibility !== 'hidden');
      const b0 = boxes[0]; const r = b0 && b0.getBoundingClientRect();
      return { urlChanged: location.href !== u, url: location.href, visibleBoxes: boxes.length, box: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null };
    }, before);
    res.phoneCiteRect = await el.evaluate(e => { const r = e.getBoundingClientRect(); return { w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; });
  }
  await p.close();
}

fs.writeFileSync(DATA + 'distill-closeups.json', JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
await b.close();
