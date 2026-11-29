// The "Our latest Data Insights" carousel under a single insight: scroll mechanics, dots, card hover, at desktop and phone-portrait.
// Also checks whether the /poverty key insights auto-advance when left alone.
import { launch, open } from './capture-refs.mjs';
import fs from 'node:fs';
const PAGE = 'https://ourworldindata.org/data-insights/europe-is-older-but-latin-america-is-aging-faster';
const OUT = new globalThis.URL('../research-data/owid/', import.meta.url).pathname;
const SHOTS = new globalThis.URL('../screenshots/refs/owid/', import.meta.url).pathname;
const b = await launch();
const res = {};
for (const vp of ['desktop', 'phone-portrait']) {
  const p = await open(b, PAGE, vp);
  const sec = await p.$('.latest-carousel-section');
  await sec.scrollIntoView(); await new Promise(r => setTimeout(r, 1200));
  const info = () => p.evaluate(() => {
    const ul = document.querySelector('.latest-carousel__card-container'); const cs = getComputedStyle(ul);
    const cards = [...document.querySelectorAll('.latest-carousel__card')];
    const dotsWrap = [...document.querySelectorAll('.latest-carousel-section *')].find(e => e.children.length >= 6 && [...e.children].every(c => c.tagName === 'BUTTON') && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 40);
    const btns = [...document.querySelectorAll('.latest-carousel-section button')].filter(x => x.getBoundingClientRect().width > 0).map(x => ({ cls: String(x.className).slice(0, 80), label: x.getAttribute('aria-label'), rect: (r => [Math.round(r.x), Math.round(r.width), Math.round(r.height)])(x.getBoundingClientRect()) }));
    const body = document.querySelector('.latest-carousel__card-body'); const bcs = getComputedStyle(body);
    const link = document.querySelector('.latest-carousel__card__link'); const lcs = getComputedStyle(link);
    const snapped = document.querySelector('.latest-carousel__card--snapped'); const scs = snapped && getComputedStyle(snapped);
    const authors = document.querySelector('.latest-carousel__card-authors'); const acs = getComputedStyle(authors);
    return { overflowX: cs.overflowX, snapType: cs.scrollSnapType, gap: cs.gap, padding: cs.padding, scrollLeft: ul.scrollLeft, scrollWidth: ul.scrollWidth, clientWidth: ul.clientWidth,
      cardSnapAlign: getComputedStyle(cards[0]).scrollSnapAlign, cards: cards.slice(0, 3).map(c => (r => [Math.round(r.x), Math.round(r.width), Math.round(r.height)])(c.getBoundingClientRect())),
      snappedIdx: cards.findIndex(c => c.classList.contains('latest-carousel__card--snapped')), snappedBg: scs && scs.backgroundColor, linkBg: lcs.backgroundColor, linkPad: lcs.padding, linkShadow: lcs.boxShadow, linkTransition: lcs.transition,
      cardBgs: cards.slice(0, 2).map(c => [getComputedStyle(c).backgroundColor, getComputedStyle(c).opacity, getComputedStyle(c.querySelector('a')).backgroundColor]),
      body: { maxH: bcs.maxHeight, overflow: bcs.overflow, mask: bcs.maskImage || bcs.webkitMaskImage, font: `${getComputedStyle(body.querySelector('p')).fontSize}/${getComputedStyle(body.querySelector('p')).lineHeight}` },
      authors: `${acs.fontSize}/${acs.lineHeight} ${acs.fontStyle} w${acs.fontWeight} ${acs.color}`,
      dots: dotsWrap ? { count: dotsWrap.children.length, cls: String(dotsWrap.className), sizes: [...dotsWrap.children].slice(0, 2).map(d => { const c = getComputedStyle(d); const r = d.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} bg ${c.backgroundColor} rad ${c.borderRadius} label ${d.getAttribute('aria-label')}`; }) } : null,
      buttons: btns };
  });
  const before = await info();
  // hover first card on desktop
  let hover = null;
  if (vp === 'desktop') { const c = await p.$('.latest-carousel__card__link'); const read = () => c.evaluate(e => { const s = getComputedStyle(e); const card = e.closest('li'); const cs = getComputedStyle(card); return { linkBg: s.backgroundColor, linkSh: s.boxShadow, cardSh: cs.boxShadow, cardOp: cs.opacity, title: getComputedStyle(e.querySelector('h3')).textDecorationLine }; }); const a = await read(); await c.hover(); await new Promise(r => setTimeout(r, 500)); hover = { before: a, after: await read() }; await p.mouse.move(1, 1); }
  // step to the next card: click the "next" button if present, else swipe by scrolling the list
  const nextBtn = await p.$('.latest-carousel-section button[aria-label*="ext"], .latest-carousel-section button[class*="next"]');
  let how;
  if (nextBtn && (await nextBtn.boundingBox())) { how = 'next button'; await nextBtn.click(); }
  else { how = 'scrollBy (swipe stand-in)'; await p.evaluate(() => document.querySelector('.latest-carousel__card-container').scrollBy({ left: 300, behavior: 'smooth' })); }
  await new Promise(r => setTimeout(r, 1500));
  const after = await info();
  const bx = await sec.boundingBox(); const sy = await p.evaluate(() => scrollY);
  await p.screenshot({ path: `${SHOTS}insight-latest-carousel-step2-${vp}.png`, clip: { x: 0, y: bx.y + sy, width: p.viewport().width, height: bx.height }, captureBeyondViewport: true });
  res[vp] = { before, hover, how, after };
  await p.close();
}
// auto-advance check on /poverty
const q = await open(b, 'https://ourworldindata.org/poverty', 'desktop');
const sel = () => q.evaluate(() => [...document.querySelectorAll('.article-block__key-insights button.thumb')].findIndex(t => t.getAttribute('aria-selected') === 'true'));
const t0 = await sel(); await q.evaluate(() => document.querySelector('.article-block__key-insights').scrollIntoView()); await new Promise(r => setTimeout(r, 12000));
res.povertyAutoAdvance = { atLoad: t0, after12sInView: await sel(), url: q.url() };
fs.writeFileSync(`${OUT}insight-carousel.json`, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
await b.close();
