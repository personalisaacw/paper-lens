import { launch, open } from './capture-refs.mjs';
const url = process.argv[2], vp = process.argv[3] || 'desktop';
const b = await launch(); const p = await open(b, url, vp);
const out = await p.evaluate(() => {
  const lines = [];
  const walk = (el, d) => { if (d > 14) return; const r = el.getBoundingClientRect(); if (r.height === 0 && el.tagName !== 'BODY') return;
    const cls = typeof el.className === 'string' ? el.className.split(/\s+/).slice(0,4).join('.') : '';
    const txt = el.children.length === 0 ? (el.innerText||'').trim().slice(0,60) : '';
    if (!['SCRIPT','STYLE','PATH','G','SVG','svg'].includes(el.tagName)) lines.push(`${'  '.repeat(d)}${el.tagName.toLowerCase()}${el.id?'#'+el.id:''}${cls?'.'+cls:''} [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] ${txt}`);
    if (el.tagName === 'svg' || el.tagName === 'SVG') return;
    for (const c of el.children) walk(c, d + 1); };
  walk(document.querySelector('main') || document.body, 0); return lines.join('\n'); });
console.log(out); await b.close();
