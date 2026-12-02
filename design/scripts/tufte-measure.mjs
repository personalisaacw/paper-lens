// Tufte CSS measurements: computed styles (light + dark), note alignment, chars per line, hover, breakpoint sweep.
// Usage (repo root): CHROME_PATH=... node design/scripts/tufte-measure.mjs  -> design/research-data/tufte/measure.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, open } from './capture-refs.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const URL = 'https://edwardtufte.github.io/tufte-css/';
const out = {};
const browser = await launch();

const STYLE = (sels) => {
  const P = ['fontFamily','fontSize','lineHeight','fontWeight','fontStyle','letterSpacing','fontVariant','textTransform','color','backgroundColor','width','maxWidth','padding','margin','borderTop','borderLeft','borderRadius','boxShadow','textDecorationLine','textDecorationThickness','textUnderlineOffset','textDecorationColor','float','display','cursor'];
  const pick = (el, pseudo) => { const cs = getComputedStyle(el, pseudo); const o = {}; for (const p of P) o[p] = cs[p]; if (pseudo) { o.content = cs.content; o.top = cs.top; o.left = cs.left; o.verticalAlign = cs.verticalAlign; } const r = el.getBoundingClientRect(); o.rect = [r.x, r.y, r.width, r.height].map(Math.round); return o; };
  const res = {};
  for (const [name, sel, pseudo] of sels) { const el = document.querySelector(sel); res[name] = el ? pick(el, pseudo) : null; }
  return res;
};
const SELS = [
  ['html', 'html'], ['body', 'body'], ['article', 'article'], ['h1', 'h1'], ['subtitle', 'p.subtitle'], ['h2', 'h2'], ['h3', 'h3'],
  ['bodyP', 'section > p'], ['link', 'section > p a'], ['sidenote', 'span.sidenote'], ['sidenoteBefore', 'span.sidenote', '::before'],
  ['sidenoteNumber', 'label.sidenote-number'], ['sidenoteNumberAfter', 'label.sidenote-number', '::after'],
  ['marginnote', 'span.marginnote'], ['marginToggleLabel', 'label.margin-toggle:not(.sidenote-number)'],
  ['newthought', 'span.newthought'], ['epigraph', 'div.epigraph'], ['epigraphQuote', 'div.epigraph > blockquote'], ['epigraphP', 'div.epigraph > blockquote > p'], ['epigraphFooter', 'div.epigraph > blockquote > footer'],
  ['figure', 'figure:not(.fullwidth)'], ['figcaption', 'figure:not(.fullwidth) figcaption'], ['figureFull', 'figure.fullwidth'], ['figureFullImg', 'figure.fullwidth img'], ['figureFullCaption', 'figure.fullwidth figcaption'],
  ['marginFigureImg', 'span.marginnote img'], ['hr', 'hr'], ['code', 'p code'], ['preCode', 'pre > code'], ['table', 'table'], ['blockquote', 'blockquote:not(div.epigraph > blockquote)'], ['ul', 'section > ul'],
];

// --- desktop, light and dark ---
for (const dark of [false, true]) {
  const page = await open(browser, URL, 'desktop', { dark });
  if (!dark) await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  const key = dark ? 'desktopDark' : 'desktopLight';
  out[key] = { styles: await page.evaluate(STYLE, SELS) };
  if (!dark) {
    // chars per line in body paragraphs (sample several long paragraphs)
    out[key].cpl = await page.evaluate(() => {
      const res = [];
      const ps = [...document.querySelectorAll('section > p')].filter(p => p.innerText.length > 400).slice(0, 6);
      for (const p of ps) {
        const lines = new Map();
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.sidenote,.marginnote,label') ? 2 : 1 });
        let n; while ((n = w.nextNode())) { for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getClientRects()[0]; if (!b) continue; const y = Math.round(b.bottom / 4); lines.set(y, (lines.get(y) || 0) + 1); } }
        const counts = [...lines.values()]; counts.pop(); // drop last (short) line
        res.push({ text: p.innerText.slice(0, 40), lines: counts });
      }
      return res;
    });
    // note alignment
    out[key].align = await page.evaluate(() => {
      const res = [];
      for (const n of document.querySelectorAll('span.sidenote, span.marginnote')) {
        const lab = n.previousElementSibling?.previousElementSibling; // label, input, note
        const lr = lab?.getBoundingClientRect(); const nr = n.getBoundingClientRect();
        // the line box containing the label: use a range on the label
        const fs = parseFloat(getComputedStyle(n).fontSize);
        res.push({ kind: n.className, label: lab?.className, labelText: lab?.innerText, labelTop: lr && Math.round(lr.top + scrollY), labelBottom: lr && Math.round(lr.bottom + scrollY), noteTop: Math.round(nr.top + scrollY), noteH: Math.round(nr.height), noteX: Math.round(nr.x), noteW: Math.round(nr.width), noteFont: fs, text: n.innerText.slice(0, 50) });
      }
      return res;
    });
    // hover on a link
    const a = await page.$('section > p a');
    await a.scrollIntoView();
    const before = await page.evaluate(el => { const c = getComputedStyle(el); return { color: c.color, td: c.textDecoration, bg: c.backgroundColor, cursor: c.cursor }; }, a);
    await a.hover(); await new Promise(r => setTimeout(r, 300));
    const after = await page.evaluate(el => { const c = getComputedStyle(el); return { color: c.color, td: c.textDecoration, bg: c.backgroundColor, cursor: c.cursor }; }, a);
    const lab = await page.$('label.sidenote-number');
    const labCursor = await page.evaluate(el => getComputedStyle(el).cursor, lab);
    out[key].hover = { before, after, sidenoteLabelCursorDesktop: labCursor };
    // sticky / fixed elements
    out[key].sticky = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => /sticky|fixed/.test(getComputedStyle(e).position)).map(e => e.tagName + '.' + e.className));
    // hover/focus rules present in stylesheet
    out[key].pseudoRules = await page.evaluate(() => { const r = []; for (const s of document.styleSheets) { try { for (const x of s.cssRules) if (x.selectorText && /:hover|:focus|:active/.test(x.selectorText)) r.push(x.cssText); } catch (e) {} } return r; });
  }
  await page.close();
}

// --- breakpoint sweep (desktop emulation, light) ---
const sweep = [];
const page = await open(browser, URL, 'desktop');
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
const widths = []; for (let w = 1440; w >= 360; w -= 40) widths.push(w); widths.push(761, 760, 1600, 1680, 1800);
for (const w of widths.sort((a, b) => b - a)) {
  await page.setViewport({ width: w, height: 900 });
  await new Promise(r => setTimeout(r, 150));
  sweep.push(await page.evaluate(() => {
    const q = s => document.querySelector(s); const r = el => { const b = el.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.width)]; };
    const p = q('section > p'), sn = q('span.sidenote'), b = document.body;
    const cs = getComputedStyle(b);
    return { vw: innerWidth, bodyW: Math.round(parseFloat(cs.width)), bodyPadL: cs.paddingLeft, bodyPadR: cs.paddingRight, p: r(p), note: getComputedStyle(sn).display === 'none' ? 'hidden' : r(sn), figure: r(q('figure:not(.fullwidth)')), full: r(q('figure.fullwidth')), plusVisible: getComputedStyle(q('label.margin-toggle:not(.sidenote-number)')).display, gap: getComputedStyle(sn).display === 'none' ? null : Math.round(sn.getBoundingClientRect().x - (p.getBoundingClientRect().right)), rightSpace: getComputedStyle(sn).display === 'none' ? null : Math.round(innerWidth - sn.getBoundingClientRect().right), hscroll: document.documentElement.scrollWidth > innerWidth };
  }));
}
out.sweep = sweep;
await page.close();
await browser.close();
const f = path.join(ROOT, 'design/research-data/tufte/measure.json');
fs.writeFileSync(f, JSON.stringify(out, null, 1));
console.log('wrote', f);
