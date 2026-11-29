// Probe: which citation/footnote elements and hover boxes exist on the Distill momentum article.
import { launch, open } from './capture-refs.mjs';
const b = await launch();
const p = await open(b, process.argv[2] || 'https://distill.pub/2017/momentum/', 'desktop');
console.log(await p.evaluate(() => {
  const tags = {};
  for (const e of document.querySelectorAll('*')) { const t = e.tagName.toLowerCase(); if (t.startsWith('dt-') || t.startsWith('d-')) tags[t] = (tags[t] || 0) + 1; }
  const vp = document.querySelector('meta[name=viewport]');
  const cite = document.querySelector('dt-cite, d-cite');
  return { tags, viewportMeta: vp && vp.content, citeHTML: cite && cite.outerHTML.slice(0, 300), fn: (document.querySelector('dt-fn, d-footnote') || {}).outerHTML?.slice(0, 300) };
}));
await b.close();
