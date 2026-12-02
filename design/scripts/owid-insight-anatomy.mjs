// Measures the parts of a single OWID Data Insight at desktop and phone-portrait,
// writes JSON to design/research-data/owid/insight-anatomy-<vp>.json and close-up screenshots.
import { launch, open } from './capture-refs.mjs';
import fs from 'node:fs';
const PAGE = 'https://ourworldindata.org/data-insights/europe-is-older-but-latin-america-is-aging-faster';
const OUT = new URL('../research-data/owid/', import.meta.url).pathname;
const SHOTS = new URL('../screenshots/refs/owid/', import.meta.url).pathname;
const PARTS = {
  page: 'body',
  breadcrumb: '.latest-breadcrumb',
  card: '.standalone-post-body',
  dateline: '.standalone-post-body__dateline',
  datelineIcon: '.standalone-post-body__dateline svg',
  headline: '.standalone-post-body h1',
  byline: '.standalone-post-body__authors',
  bylineLink: 'a.avatar-byline__author',
  bylineAvatar: '.avatar-byline__author img',
  blocks: '.standalone-post-body__blocks',
  figure: '.standalone-post-body figure.article-block__image',
  figureFrame: '.standalone-post-body .image--has-outline',
  figureImg: '.standalone-post-body figure img',
  download: '.article-block__image-download-button',
  bodyP: '.standalone-post-body p.article-block__text',
  inlineLink: '.standalone-post-body p.article-block__text a.span-link',
  cta: '.standalone-post-body .article-block__cta',
  ctaLink: '.standalone-post-body .article-block__cta a',
  footer: '.standalone-post-body__footer',
  relatedLabel: '.related-topics p',
  relatedPill: '.related-topics li a',
  copyLink: '.copy-link-button',
  carouselHeading: '.latest-carousel-section h2',
  carouselSeeAll: '.latest-carousel-section__see-all',
  carouselCard: '.latest-carousel__card',
  carouselDateline: '.latest-carousel__card-dateline',
  carouselTitle: '.latest-carousel__card-title',
};
const PROPS = ['fontFamily','fontSize','lineHeight','fontWeight','letterSpacing','textTransform','color','backgroundColor','maxWidth','width','padding','margin','borderTop','borderBottom','borderLeft','borderRight','borderRadius','boxShadow','outline','textDecoration','textDecorationColor','textUnderlineOffset','display','position','top','gap','transition','cursor'];
const b = await launch();
for (const vp of ['desktop', 'phone-portrait']) {
  const p = await open(b, PAGE, vp);
  const data = await p.evaluate((PARTS, PROPS) => {
    const res = { vw: innerWidth, parts: {}, gaps: [] };
    for (const [k, s] of Object.entries(PARTS)) {
      const el = document.querySelector(s); if (!el) { res.parts[k] = null; continue; }
      const cs = getComputedStyle(el); const o = { sel: s, count: document.querySelectorAll(s).length };
      for (const pr of PROPS) o[pr] = cs[pr];
      const r = el.getBoundingClientRect(); o.rect = { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
      o.text = (el.innerText || '').trim().slice(0, 120);
      if (el.tagName === 'IMG') { o.src = el.currentSrc; o.natural = [el.naturalWidth, el.naturalHeight]; o.alt = el.alt; }
      res.parts[k] = o;
    }
    // vertical sequence inside card
    const seq = ['dateline','headline','byline','figure','bodyP','cta','footer'];
    const kids = [...document.querySelector('.standalone-post-body__blocks').children];
    const order = [document.querySelector('.standalone-post-body__dateline'), document.querySelector('.standalone-post-body h1'), document.querySelector('.standalone-post-body__authors'), ...kids, document.querySelector('.standalone-post-body__footer')].filter(Boolean);
    let prev = null;
    for (const el of order) { const r = el.getBoundingClientRect(); const name = el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0];
      res.gaps.push({ name, top: Math.round(r.top + scrollY), h: Math.round(r.height), gapAbove: prev ? Math.round(r.top - prev.bottom) : null, text: (el.innerText||'').trim().slice(0,50) }); prev = r; }
    // card padding relative to page
    const card = document.querySelector('.standalone-post-body').getBoundingClientRect();
    const h1 = document.querySelector('.standalone-post-body h1').getBoundingClientRect();
    res.cardInset = { left: Math.round(h1.left - card.left), right: Math.round(card.right - h1.right) };
    // chars per line approx for body paragraph
    const pEl = document.querySelector('.standalone-post-body p.article-block__text'); const cs = getComputedStyle(pEl);
    const c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const avg = c.measureText('the quick brown fox jumps over the lazy dog and keeps running far away').width / 70;
    res.charsPerLine = Math.round(pEl.getBoundingClientRect().width / avg);
    // sticky / fixed elements
    res.stickyFixed = [...document.querySelectorAll('*')].filter(e => ['sticky','fixed'].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 0).map(e => ({ tag: e.tagName, cls: String(e.className).slice(0,80), pos: getComputedStyle(e).position, rect: (r => [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)])(e.getBoundingClientRect()), text: (e.innerText||'').trim().slice(0,40) }));
    res.bodyClass = document.body.className;
    res.media = []; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.type === 4) res.media.push(r.conditionText); } catch (e) {} }
    res.media = [...new Set(res.media)];
    return res;
  }, PARTS, PROPS);
  // hover states
  data.hover = {};
  for (const k of ['ctaLink','inlineLink','relatedPill','copyLink','bylineLink','carouselCard','download']) {
    const s = PARTS[k]; const el = await p.$(s); if (!el) continue;
    const before = await p.$eval(s, (e) => { const c = getComputedStyle(e); return { color: c.color, bg: c.backgroundColor, td: c.textDecorationLine, tdc: c.textDecorationColor, sh: c.boxShadow, bc: c.borderTopColor, op: c.opacity }; });
    try { await el.scrollIntoView(); await el.hover(); await new Promise(r => setTimeout(r, 400)); } catch (e) { data.hover[k] = 'not hoverable: ' + e.message; continue; }
    const after = await p.$eval(s, (e) => { const c = getComputedStyle(e); return { color: c.color, bg: c.backgroundColor, td: c.textDecorationLine, tdc: c.textDecorationColor, sh: c.boxShadow, bc: c.borderTopColor, op: c.opacity }; });
    data.hover[k] = { before, after };
    if (k === 'carouselCard') { const bx = await el.boundingBox(); await p.screenshot({ path: `${SHOTS}insight-latest-carousel-hover-${vp}.png`, clip: { x: 0, y: Math.max(0, bx.y - 20), width: p.viewport().width, height: Math.min(bx.height + 40, 500) } }); }
  }
  await p.mouse.move(1, 1);
  fs.writeFileSync(`${OUT}insight-anatomy-${vp}.json`, JSON.stringify(data, null, 1));
  // close-ups
  await p.evaluate(() => scrollTo(0, 0)); await new Promise(r => setTimeout(r, 300));
  const clipOf = async (s, pad = 0, maxH) => { const e = await p.$(s); const bx = await e.boundingBox(); const sy = await p.evaluate(() => scrollY); return { x: Math.max(0, bx.x - pad), y: bx.y + sy - pad, width: Math.min(bx.width + pad * 2, p.viewport().width), height: maxH ? Math.min(maxH, bx.height + pad * 2) : bx.height + pad * 2 }; };
  const shot = async (name, s, pad, maxH) => { try { const clip = await clipOf(s, pad, maxH); await p.screenshot({ path: `${SHOTS}${name}-${vp}.png`, clip, captureBeyondViewport: true }); } catch (e) { console.warn(name, e.message); } };
  await shot('insight-card', '.standalone-post-body', vp === 'desktop' ? 24 : 0);
  await shot('insight-head', '.standalone-post-body', 0, vp === 'desktop' ? 130 : 160);
  await shot('insight-chart', '.standalone-post-body figure.article-block__image', vp === 'desktop' ? 12 : 4);
  await shot('insight-cta', '.standalone-post-body__blocks .article-block__cta', vp === 'desktop' ? 12 : 4);
  await shot('insight-related-footer', '.standalone-post-body__footer', 12);
  await shot('insight-latest-carousel', '.latest-carousel-section', 0);
  await p.close();
  console.log('done', vp);
}
await b.close();
