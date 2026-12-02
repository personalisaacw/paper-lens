// Semantic Reader close-ups (signed out): Skimming Assist highlights and a Citation Card.
// Run from repo root: CHROME_PATH=... node design/scripts/extra-semreader.mjs [probe]
import fs from 'node:fs';
import { launch, open } from './capture-refs.mjs';
const OUT = new URL('../screenshots/refs/extra/', import.meta.url).pathname;
const DATA = new URL('../research-data/extra/', import.meta.url).pathname;
const URL_ = 'https://www.semanticscholar.org/reader/204e3073870fae3d05bcbc2f6a8e263d9b72e776';
const wait = ms => new Promise(r => setTimeout(r, ms));
const probe = process.argv[2] === 'probe';
const b = await launch();
const res = {};
const p = await open(b, URL_, 'desktop');
await wait(4000);
// hide (not accept) the cookie banner so it doesn't cover the page
await p.addStyleTag({ content: '.osano-cm-window, .osano-cm-dialog { display: none !important; }' });

const controls = () => [...document.querySelectorAll('button, [role="button"], [role="switch"], input[type="checkbox"], a')]
  .filter(e => e.getBoundingClientRect().width > 0)
  .map(e => ({ tag: e.tagName, text: (e.innerText || '').trim().slice(0, 50), aria: e.getAttribute('aria-label'), cls: String(e.className).slice(0, 80), checked: e.getAttribute('aria-checked') || e.getAttribute('aria-pressed') }))
  .filter(o => o.text || o.aria);
res.controls = await p.evaluate(controls);
if (probe) { console.log(JSON.stringify(res.controls, null, 1)); await b.close(); process.exit(0); }

const clickByText = async (re) => {
  const ok = await p.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const el = [...document.querySelectorAll('button, [role="button"], [role="switch"], label, a')]
      .filter(e => e.getBoundingClientRect().width > 0)
      .find(e => re.test((e.innerText || '') + ' ' + (e.getAttribute('aria-label') || '')));
    if (el) { el.click(); return (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 60); }
    return null;
  }, re.source);
  await wait(2500);
  return ok;
};

// 1) Skimming Assist
res.skimClicked = await clickByText(/skimming/);
await p.screenshot({ path: OUT + 'semreader-skimming-panel-desktop.png' });
res.afterSkim = await p.evaluate(controls);
res.signInPrompt = await p.evaluate(() => /sign in|log in|create.*account/i.test(document.body.innerText.slice(0, 20000)) && [...document.querySelectorAll('[role="dialog"], .modal, [class*="modal"]')].filter(e => e.getBoundingClientRect().height > 50).map(e => e.innerText.slice(0, 200)));
// turn on the highlight toggles if a switch is present
res.toggles = await p.evaluate(() => {
  const sw = [...document.querySelectorAll('[role="switch"], input[type="checkbox"]')].filter(e => e.getBoundingClientRect().width > 0 || e.closest('label'));
  const out = sw.map(e => ({ label: (e.closest('label') || e.parentElement).innerText.trim().slice(0, 60), aria: e.getAttribute('aria-label'), checked: e.checked ?? e.getAttribute('aria-checked') }));
  return out;
});
// switch on "Enable Skimming" (first toggle in the panel)
res.enableClicked = await p.evaluate(() => {
  const panel = document.querySelector('.reader__skimming-panel');
  const sw = panel && [...panel.querySelectorAll('input[type="checkbox"], [role="switch"]')][0];
  if (!sw) return false;
  (sw.closest('label') || sw).click();
  return true;
});
await wait(3000);
res.togglesAfter = await p.evaluate(() => [...document.querySelectorAll('.reader__skimming-panel input[type="checkbox"]')].map(e => ({ aria: e.getAttribute('aria-label'), checked: e.checked })));
// highlight colours inside the PDF pages
const measureHighlights = () => {
  const hl = [...document.querySelectorAll('[class*="highlight" i], [class*="Highlight"], [class*="skim" i]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; });
  const groups = {};
  for (const e of hl) {
    const s = getComputedStyle(e);
    const key = String(e.className).slice(0, 80) + ' | bg ' + s.backgroundColor + ' | border ' + s.borderBottom + ' | op ' + s.opacity;
    groups[key] = (groups[key] || 0) + 1;
  }
  return { count: hl.length, groups: Object.entries(groups).slice(0, 25) };
};
res.highlights = await p.evaluate(measureHighlights);
// on-page highlights (outside the side panel) and margin flags
res.pageHighlights = await p.evaluate(() => {
  const inPanel = e => e.closest('.reader__skimming-panel');
  const hs = [...document.querySelectorAll('[class*="skimming"]')].filter(e => !inPanel(e) && e.getBoundingClientRect().width > 4);
  const groups = {};
  for (const e of hs) { const s = getComputedStyle(e); const k = String(e.className.baseVal ?? e.className).slice(0, 90) + ' | bg ' + s.backgroundColor + ' | color ' + s.color + ' | border ' + s.borderLeft + ' | font ' + s.fontSize + ' ' + s.fontWeight + ' ' + s.textTransform; groups[k] = (groups[k] || 0) + 1; }
  const flag = hs.find(e => /flag/i.test(String(e.className.baseVal ?? e.className)));
  return { count: hs.length, groups: Object.entries(groups).slice(0, 20), flagText: flag ? flag.innerText : null };
});
// scroll so an on-page highlight is in view
await p.evaluate(() => {
  const e = [...document.querySelectorAll('[class*="skimming"]')].find(x => !x.closest('.reader__skimming-panel') && x.getBoundingClientRect().width > 20);
  if (e) e.scrollIntoView({ block: 'center' });
});
await wait(2500);
await p.screenshot({ path: OUT + 'semreader-skimming-highlights-desktop.png' });

// 2) Citation card: click an in-text citation marker on the page
await p.evaluate(() => { window.scrollTo(0, 0); const sc = document.querySelector('.reader__page-list, [class*="scroll"]'); });
res.citeTarget = await p.evaluate(() => {
  const links = [...document.querySelectorAll('a.internalLink')];
  const e = links.find(x => { const r = x.getBoundingClientRect(); return r.width > 2 && r.y > 80 && r.y < innerHeight - 80; }) || links[0];
  if (!e) return { count: 0 };
  e.scrollIntoView({ block: 'center' });
  const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
  return { count: links.length, aria: e.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: +r.width.toFixed(1), h: +r.height.toFixed(1), bg: s.backgroundColor, border: s.borderBottom, outline: s.outline };
});
if (res.citeTarget.count) {
  await wait(1000);
  const t = await p.evaluate(() => { const e = [...document.querySelectorAll('a.internalLink')].find(x => { const r = x.getBoundingClientRect(); return r.width > 2 && r.y > 80 && r.y < innerHeight - 80; }); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (t) { await p.mouse.move(t.x, t.y); await wait(1500); await p.screenshot({ path: OUT + 'semreader-citation-hover-desktop.png' }); await p.mouse.click(t.x, t.y); }
  await wait(3000);
  await p.screenshot({ path: OUT + 'semreader-citation-card-desktop.png' });
  res.card = await p.evaluate(() => {
    const c = [...document.querySelectorAll('[class*="card" i], [class*="popover" i], [role="dialog"], [role="tooltip"]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 150 && r.height > 60; });
    c.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height);
    const bar = document.querySelector('.reader__citation-card__action-bar');
    let e = bar; while (e && e.parentElement && e.getBoundingClientRect().height < 200) e = e.parentElement;
    if (!e) e = c.find(x => /cit|author|\d{4}/i.test(x.innerText));
    if (!e) return null;
    const s = getComputedStyle(e); const r = e.getBoundingClientRect();
    return { cls: String(e.className).slice(0, 100), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, bg: s.backgroundColor, border: s.borderTop, radius: s.borderRadius, shadow: s.boxShadow, font: s.fontFamily, fontSize: s.fontSize, text: e.innerText.trim().slice(0, 300) };
  });
}

fs.writeFileSync(DATA + 'semreader-closeups.json', JSON.stringify(res, null, 1));
console.log(JSON.stringify({ ...res, controls: res.controls.length, afterSkim: res.afterSkim.length }, null, 1));
await b.close();
