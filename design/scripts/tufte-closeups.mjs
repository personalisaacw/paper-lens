// Tufte CSS close-up screenshots (desktop + phone) and phone-portrait note behaviour.
// Usage (repo root): CHROME_PATH=... node design/scripts/tufte-closeups.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, open } from './capture-refs.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = path.join(ROOT, 'design/screenshots/refs/tufte');
const URL = 'https://edwardtufte.github.io/tufte-css/';
const wait = ms => new Promise(r => setTimeout(r, ms));
const out = {};
const browser = await launch();

// clip around a union of elements, padded, in document coords
async function clipShot(page, sels, file, { pad = 60, fullWidth = false } = {}) {
  const box = await page.evaluate((sels, pad, fullWidth) => {
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    for (const s of sels) { const el = document.querySelector(s); if (!el) continue; const r = el.getBoundingClientRect(); if (!r.width) continue; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top + scrollY); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom + scrollY); }
    if (fullWidth) { x1 = 0; x2 = innerWidth; }
    return { x: Math.max(0, x1 - pad), y: Math.max(0, y1 - pad), width: Math.min(innerWidth, x2 + pad) - Math.max(0, x1 - pad), height: y2 - y1 + 2 * pad };
  }, sels, pad, fullWidth);
  await page.screenshot({ path: path.join(DIR, file), clip: box, captureBeyondViewport: true });
  return box;
}

// ---------- desktop close-ups (light) ----------
{
  const page = await open(browser, URL, 'desktop');
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); await wait(300);
  const P = 'section:nth-of-type(2) > p:nth-of-type(1)';
  out.desktopShots = {
    'sidenote-desktop.png': await clipShot(page, ['#sn-proprietary-monotype-bembo + span.sidenote', 'label[for="sn-proprietary-monotype-bembo"]'], 'sidenote-desktop.png', { fullWidth: true }),
    'marginnote-desktop.png': await clipShot(page, ['#mn-demo + span.marginnote', 'label[for="mn-demo"]'], 'marginnote-desktop.png', { fullWidth: true }),
    'newthought-desktop.png': await clipShot(page, ['span.newthought', '#sn-in-his-later-books + span.sidenote'], 'newthought-desktop.png', { fullWidth: true }),
    'epigraph-desktop.png': await clipShot(page, ['div.epigraph'], 'epigraph-desktop.png', { pad: 30 }),
    'headings-desktop.png': await clipShot(page, ['h1', 'p.subtitle'], 'headings-desktop.png', { pad: 30 }),
    'h2-desktop.png': await clipShot(page, ['h2#epigraphs'], 'h2-desktop.png', { pad: 30, fullWidth: true }),
    'figure-fullwidth-desktop.png': await clipShot(page, ['figure.fullwidth'], 'figure-fullwidth-desktop.png', { fullWidth: true }),
    'figure-margin-desktop.png': await clipShot(page, ['#mn-figure-1 + span.marginnote', 'label[for="mn-figure-1"]'], 'figure-margin-desktop.png', { fullWidth: true }),
    'figure-main-desktop.png': await clipShot(page, ['figure:not(.fullwidth)', '#mn-exports-imports + span.marginnote'], 'figure-main-desktop.png', { fullWidth: true }),
  };
  // h3 if present
  out.desktopShots['h3-desktop.png'] = await clipShot(page, ['h3'], 'h3-desktop.png', { pad: 30, fullWidth: true });
  // baseline alignment: compare first-line baseline of note vs reference line baseline
  out.baseline = await page.evaluate(() => {
    const res = [];
    for (const id of ['sn-proprietary-monotype-bembo', 'sn-extensive-use-of-sidenotes', 'mn-demo', 'mn-exports-imports']) {
      const inp = document.getElementById(id); const note = inp.nextElementSibling; const lab = document.querySelector(`label[for="${id}"]`);
      // baseline of a text char right before label, and first text char of note
      const charBox = (node, fromEnd) => { const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT); let n, last = null, first = null; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; if (!first) first = n; last = n; } const t = fromEnd ? last : first; if (!t) return null; const r = document.createRange(); const i = fromEnd ? t.length - 2 : t.textContent.search(/\S/); r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); return { top: b.top + scrollY, bottom: b.bottom + scrollY, text: t.textContent[i] }; };
      // the reference line: the paragraph text immediately before the label
      const para = lab.closest('p') || lab.parentElement; const r = document.createRange(); r.setStart(para, 0); r.setEndBefore(lab); const rects = [...r.getClientRects()]; const refLine = rects[rects.length - 1];
      const nc = charBox(note, false);
      res.push({ id, refLineTop: refLine && Math.round(refLine.top + scrollY), refLineBottom: refLine && Math.round(refLine.bottom + scrollY), noteTop: Math.round(note.getBoundingClientRect().top + scrollY), noteFirstCharTop: nc && Math.round(nc.top), noteFirstCharBottom: nc && Math.round(nc.bottom) });
    }
    return res;
  });
  // keyboard focus on desktop: tab through and collect focused elements
  const foc = [];
  await page.evaluate(() => window.scrollTo(0, 0));
  for (let i = 0; i < 30; i++) { await page.keyboard.press('Tab'); foc.push(await page.evaluate(() => { const a = document.activeElement; return a.tagName + (a.className ? '.' + a.className : '') + (a.htmlFor ? '[for=' + a.htmlFor + ']' : ''); })); }
  out.desktopTabOrder = foc;
  await page.close();
}

// ---------- phone portrait (390x844, touch) ----------
{
  const page = await open(browser, URL, 'phone-portrait');
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); await wait(300);
  const id = 'sn-proprietary-monotype-bembo';
  const lab = `label[for="${id}"]`;
  out.phone = await page.evaluate((lab) => {
    const q = s => document.querySelector(s); const cs = (el, p) => getComputedStyle(el, p);
    const L = q(lab); const r = L.getBoundingClientRect(); const after = cs(L, '::after');
    const plus = q('label[for="mn-demo"]'); const pr = plus.getBoundingClientRect();
    const p = q('section > p'); const body = document.body;
    return {
      vw: innerWidth, dpr: devicePixelRatio, htmlFont: cs(document.documentElement).fontSize,
      body: { width: cs(body).width, padL: cs(body).paddingLeft, padR: cs(body).paddingRight }, pWidth: p.getBoundingClientRect().width, pFont: cs(p).fontSize, pLH: cs(p).lineHeight,
      numberLabel: { rect: [r.x, r.y, r.width, r.height].map(v => +v.toFixed(1)), cursor: cs(L).cursor, display: cs(L).display, maxHeight: cs(L).maxHeight, afterFont: after.fontSize, afterColor: after.color, afterTop: after.top, tabIndex: L.tabIndex, role: L.getAttribute('role'), ariaExpanded: L.getAttribute('aria-expanded') },
      plusLabel: { rect: [pr.x, pr.y, pr.width, pr.height].map(v => +v.toFixed(1)), font: cs(plus).fontSize, display: cs(plus).display, cursor: cs(plus).cursor, color: cs(plus).color, tabIndex: plus.tabIndex },
      checkbox: { display: cs(q('input.margin-toggle')).display, tabIndex: q('input.margin-toggle').tabIndex },
      noteDisplayClosed: cs(q(`#sn-proprietary-monotype-bembo + .sidenote`)).display,
    };
  }, lab);
  // chars per line on phone
  out.phone.cpl = await page.evaluate(() => {
    const p = [...document.querySelectorAll('section > p')].find(p => p.innerText.startsWith('Finally')) || document.querySelector('section > p');
    const lines = new Map(); const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.sidenote,.marginnote,label') ? 2 : 1 }); let n;
    while ((n = w.nextNode())) for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getClientRects()[0]; if (!b) continue; const y = Math.round(b.bottom / 4); lines.set(y, (lines.get(y) || 0) + 1); }
    const c = [...lines.values()]; c.pop(); return c;
  });
  // scroll so the reference paragraph sits near the top, shoot closed
  await page.evaluate((lab) => { const el = document.querySelector(lab).closest('p'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 120); }, lab);
  await wait(300);
  await page.screenshot({ path: path.join(DIR, 'sidenote-phone-portrait-closed.png') });
  // also: what sits under the tap? elementFromPoint at label center vs 10px around
  await page.tap(lab); await wait(400);
  out.phone.afterTap = await page.evaluate((id) => { const n = document.querySelector(`#${id} + .sidenote`); const cs = getComputedStyle(n); const r = n.getBoundingClientRect(); return { checked: document.getElementById(id).checked, display: cs.display, float: cs.float, width: cs.width, margin: cs.margin, left: cs.left, fontSize: cs.fontSize, lineHeight: cs.lineHeight, color: cs.color, bg: cs.backgroundColor, borderLeft: cs.borderLeft, fontStyle: cs.fontStyle, rect: [r.x, r.y, r.width, r.height].map(Math.round), rightEdgeOverflow: Math.round(r.right - innerWidth), docOverflowX: document.documentElement.scrollWidth > innerWidth, beforeContent: getComputedStyle(n, '::before').content }; }, id);
  await page.screenshot({ path: path.join(DIR, 'sidenote-phone-portrait-open.png') });
  // tap again closes
  await page.tap(lab); await wait(300);
  out.phone.afterSecondTap = await page.evaluate((id) => ({ checked: document.getElementById(id).checked, display: getComputedStyle(document.querySelector(`#${id} + .sidenote`)).display }), id);
  // near-miss taps: 8px left/right/above of the number
  const r = out.phone.numberLabel.rect; const box = await page.$eval(lab, el => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  out.phone.nearMiss = {};
  for (const [name, dx, dy] of [['center', box.w / 2, box.h / 2], ['8px right', box.w + 8, box.h / 2], ['8px left', -8, box.h / 2], ['12px above', box.w / 2, -12]]) {
    await page.touchscreen.tap(box.x + dx, box.y + dy); await wait(250);
    const st = await page.evaluate((id) => document.getElementById(id).checked, id);
    out.phone.nearMiss[name] = st; if (st) { await page.tap(lab); await wait(200); }
  }
  // margin note ⊕ closed/open
  await page.evaluate(() => { const el = document.querySelector('label[for="mn-demo"]'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 200); }); await wait(300);
  await page.screenshot({ path: path.join(DIR, 'marginnote-phone-portrait-closed.png') });
  await page.tap('label[for="mn-demo"]'); await wait(400);
  await page.screenshot({ path: path.join(DIR, 'marginnote-phone-portrait-open.png') });
  out.phone.marginOpen = await page.evaluate(() => { const n = document.querySelector('#mn-demo + .marginnote'); const r = n.getBoundingClientRect(); return { display: getComputedStyle(n).display, rect: [r.x, r.y, r.width, r.height].map(Math.round) }; });
  // margin figure on phone (rhino): closed state
  await page.evaluate(() => { const el = document.querySelector('label[for="mn-figure-1"]'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 200); }); await wait(300);
  await page.screenshot({ path: path.join(DIR, 'figure-margin-phone-portrait-closed.png') });
  // close-up crop of number in closed state, 2x DPR
  const lb = await page.$eval(lab, el => { el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return { x: b.x, y: b.y + scrollY, w: b.width, h: b.height }; }); await wait(200);
  await page.screenshot({ path: path.join(DIR, 'sidenote-number-phone-portrait-zoom.png'), clip: { x: Math.max(0, lb.x - 120), y: lb.y - 40, width: 240, height: lb.h + 80 }, captureBeyondViewport: true });
  // keyboard: Tab through and see if labels or checkboxes ever receive focus
  await page.evaluate(() => window.scrollTo(0, 0));
  const foc = [];
  for (let i = 0; i < 30; i++) { await page.keyboard.press('Tab'); foc.push(await page.evaluate(() => { const a = document.activeElement; return a.tagName + (a.className ? '.' + a.className : ''); })); }
  out.phone.tabOrder = foc;
  out.phone.labelOrCheckboxFocused = foc.some(f => /margin-toggle/.test(f));
  // keyboard Space/Enter on a focused link can't reach label; try focusing label programmatically
  out.phone.labelProgrammaticFocus = await page.evaluate((lab) => { const L = document.querySelector(lab); L.focus(); return document.activeElement === L; }, lab);
  await page.close();
}

// ---------- dark-mode desktop sidenote close-up ----------
{
  const page = await open(browser, URL, 'desktop', { dark: true });
  out.darkShot = await clipShot(page, ['#sn-proprietary-monotype-bembo + span.sidenote', 'label[for="sn-proprietary-monotype-bembo"]'], 'sidenote-desktop-dark.png', { fullWidth: true });
  await page.close();
}
// ---------- phone landscape (844x390): notes in margin? ----------
{
  const page = await open(browser, URL, 'phone-landscape');
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); await wait(300);
  out.landscape = await page.evaluate(() => { const n = document.querySelector('span.sidenote'); const p = document.querySelector('section > p'); const r = n.getBoundingClientRect(); const pr = p.getBoundingClientRect(); return { noteDisplay: getComputedStyle(n).display, note: [r.x, r.width].map(Math.round), p: [pr.x, pr.width].map(Math.round), pFont: getComputedStyle(p).fontSize, noteFont: getComputedStyle(n).fontSize }; });
  await clipShot(page, ['#sn-proprietary-monotype-bembo + span.sidenote', 'label[for="sn-proprietary-monotype-bembo"]'], 'sidenote-phone-landscape.png', { fullWidth: true });
  await page.close();
}
await browser.close();
fs.writeFileSync(path.join(ROOT, 'design/research-data/tufte/closeups.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
