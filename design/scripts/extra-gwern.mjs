// Gwern close-ups: desktop sidenotes (measured) and phone-portrait footnote tap.
// Run from repo root: CHROME_PATH=... node design/scripts/extra-gwern.mjs
import fs from 'node:fs';
import { launch, open } from './capture-refs.mjs';
const OUT = new URL('../screenshots/refs/extra/', import.meta.url).pathname;
const DATA = new URL('../research-data/extra/', import.meta.url).pathname;
const URL_ = 'https://gwern.net/design';
const wait = ms => new Promise(r => setTimeout(r, ms));
const b = await launch();
async function light(p) { await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); await p.reload({ waitUntil: 'networkidle2' }).catch(() => {}); await wait(2000); }
const res = {};

// desktop: 1440 (the standard capture width; sidenotes hidden below 1761px) and 1920 (sidenotes shown)
for (const W of [1440, 1920]) {
  const key = 'desktop' + W;
  const p = await open(b, URL_, 'desktop');
  await p.setViewport({ width: W, height: W === 1920 ? 1080 : 900, deviceScaleFactor: 1 });
  await light(p);
  res[key] = await p.evaluate(() => {
    const cs = (el, props) => {
      if (!el) return null;
      const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      const o = { rect: { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) } };
      for (const k of props) o[k] = s[k];
      return o;
    };
    const P = ['fontFamily', 'fontSize', 'lineHeight', 'color', 'textAlign', 'hyphens', 'padding', 'borderTop', 'borderLeft', 'backgroundColor'];
    const sn = [...document.querySelectorAll('.sidenote')].filter(e => e.getBoundingClientRect().width > 0);
    return {
      sidenoteCount: sn.length,
      leftCol: cs(document.querySelector('#sidenote-column-left'), P),
      rightCol: cs(document.querySelector('#sidenote-column-right'), P),
      sidenotes: sn.slice(0, 4).map(e => ({ ...cs(e, P), cls: String(e.className), text: e.innerText.slice(0, 80) })),
      sidenoteInner: cs(document.querySelector('.sidenote .sidenote-inner-wrapper'), P),
      sidenoteNum: cs(document.querySelector('.sidenote .sidenote-self-link, .sidenote .sidenote-number'), P),
      bodyP: cs([...document.querySelectorAll('#markdownBody p')].find(e => e.innerText.length > 200), P),
      markdownBody: cs(document.querySelector('#markdownBody'), ['maxWidth', 'width']),
      marker: cs(document.querySelector('a.footnote-ref'), ['fontSize', 'verticalAlign', 'padding', 'color', 'lineHeight']),
    };
  });
  const y = res[key].sidenotes[0] ? res[key].sidenotes[0].rect.y : res[key].marker.rect.y;
  await p.evaluate(y => scrollTo(0, y), Math.max(0, y - 250));
  await wait(800);
  await p.screenshot({ path: OUT + `gwern-sidenote-desktop-${W}.png` });
  const m = (await p.$$('a.footnote-ref'))[0];
  if (m) {
    await m.hover(); await wait(2000);
    await p.screenshot({ path: OUT + `gwern-footnote-hover-desktop-${W}.png` });
    res[key].hoverPopup = await p.evaluate(() => {
      const c = [...document.querySelectorAll('.popup, [class*="popup"]')].filter(e => e.getBoundingClientRect().height > 40);
      c.sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height);
      const x = c[0]; if (!x) return null;
      const s = getComputedStyle(x); const r = x.getBoundingClientRect();
      return { cls: String(x.className).slice(0, 100), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, fontSize: s.fontSize, bg: s.backgroundColor, border: s.borderTop, shadow: s.boxShadow };
    });
  }
  await p.close();
}

// phone-portrait
{
  const p = await open(b, URL_, 'phone-portrait');
  await light(p);
  res.phoneMarker = await p.evaluate(() => {
    const ms = [...document.querySelectorAll('a.footnote-ref')];
    const m = ms.find(e => e.getBoundingClientRect().width > 0);
    if (!m) return { count: ms.length };
    m.scrollIntoView({ block: 'center' });
    const r = m.getBoundingClientRect(); const s = getComputedStyle(m);
    return {
      count: ms.length,
      sidenotesVisible: [...document.querySelectorAll('.sidenote')].filter(e => e.getBoundingClientRect().width > 0).length,
      href: m.getAttribute('href'), text: m.innerText,
      rect: { w: +r.width.toFixed(1), h: +r.height.toFixed(1) },
      fontSize: s.fontSize, padding: s.padding, margin: s.margin,
    };
  });
  await wait(800);
  await p.screenshot({ path: OUT + 'gwern-footnote-phone-before.png' });
  const urlBefore = p.url();
  let target = null;
  for (const e of await p.$$('a.footnote-ref')) if (await e.boundingBox()) { target = e; break; }
  if (target) {
    await target.tap();
    await wait(2500);
    await p.screenshot({ path: OUT + 'gwern-footnote-phone-after.png' });
    res.phoneAfter = await p.evaluate(u => {
      const pop = [...document.querySelectorAll('.popin, .popup, [class*="popin"], [class*="popup"], [class*="pop-frame"]')].filter(e => e.getBoundingClientRect().height > 20 && /Footnote/.test(e.innerText));
      pop.sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height);
      const x = pop[0]; let st = null; const titleEl = x && [...x.querySelectorAll('*')].find(e => /^Footnote #/.test(e.innerText.trim()) && e.children.length === 0);
      const tr = titleEl && titleEl.getBoundingClientRect();
      if (x) {
        const s = getComputedStyle(x); const r = x.getBoundingClientRect();
        st = { tag: x.tagName, cls: String(x.className).slice(0, 100), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, fontSize: s.fontSize, bg: s.backgroundColor, border: s.borderTop, shadow: s.boxShadow, position: s.position, titleText: titleEl && titleEl.innerText, titleH: tr && Math.round(tr.height) };
      }
      return { urlChanged: location.href !== u, url: location.href, scrollY: Math.round(scrollY), popCount: pop.length, pop: st };
    }, urlBefore);
  }
  await p.close();
}

fs.writeFileSync(DATA + 'gwern-closeups.json', JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
await b.close();
