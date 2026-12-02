// Reader UI checks on the artifact itself, opened from disk with the built-in sample paper.
// No server, no Claude: covers rendering, navigation, margin notes, sidenotes, findings,
// selection, Trail and Notebook at a phone, a phone held sideways and a desktop size.
//   cd tests && npm install && node ui-test.mjs        (CHROME_PATH to use an installed Chrome)
import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE);
let puppeteer; try { puppeteer = (await import('puppeteer')).default; } catch { puppeteer = (await import('puppeteer-core')).default; }
const URL = pathToFileURL(path.join(ROOT, 'artifact', 'index.html')).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const ok = (name, cond, got) => { console.log((cond ? '  ok    ' : '  FAIL  ') + name + (cond ? '' : '  (got: ' + got + ')')); if (!cond) failed++; };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'], executablePath: process.env.CHROME_PATH || undefined });
try {
  for (const vp of [{ n: 'phone', w: 390, h: 844, m: true }, { n: 'phone sideways', w: 844, h: 390, m: true }, { n: 'desktop', w: 1440, h: 900, m: false }]) {
    console.log(`\n${vp.n} (${vp.w}×${vp.h})`);
    const p = await browser.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.setViewport({ width: vp.w, height: vp.h, isMobile: vp.m, hasTouch: vp.m });
    // the reader checks run with the reading effects off; the effects have their own checks below
    await p.evaluateOnNewDocument(() => { try { localStorage.setItem('pl:fx', 'false'); } catch (e) {} });
    await p.goto(URL, { waitUntil: 'load' }); await sleep(800);
    const q = (fn, ...a) => p.evaluate(fn, ...a);

    // Paper header and sections
    ok('sample paper title renders', /Attention Is All You Need/.test(await q(() => document.querySelector('#paper h2.title')?.textContent)));
    ok('arXiv id and source links in the header', await q(() => /arXiv:1706\.03762/.test(document.querySelector('.kicker')?.textContent) && !!document.querySelector('.kicker a[href*="arxiv.org/abs"]')));
    const secs = await q(() => [...document.querySelectorAll('#paper details.sec')].map(d => d.id));
    for (const s of ['s-the-question', 's-background', 's-protocol', 's-design-rationale', 's-key-equations', 's-figures-and-tables', 's-results', 's-conclusion', 's-limits', 's-glossary', 's-ask'])
      ok('section ' + s.slice(2) + ' present', secs.includes(s), secs.join(','));
    ok('TL;DR shown', !!(await q(() => document.querySelector('#paper .tldr')?.textContent)));
    ok('equation cards render', (await q(() => document.querySelectorAll('#s-key-equations .card').length)) === 3);
    ok('figure and table cards render', (await q(() => document.querySelectorAll('#s-figures-and-tables .card').length)) === 3);
    ok('re-typed tables render', (await q(() => document.querySelectorAll('table.data').length)) === 2);

    // Contents bar
    ok('contents bar lists the sections', (await q(() => document.querySelectorAll('#toc .tocrow button').length)) >= 10);
    await q(() => document.querySelector('#toc button[data-for="s-results"]').click());
    let inView = false; for (let i = 0; i < 30 && !inView; i++) { await sleep(150); inView = await q(() => { const r = document.querySelector('#s-results').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; }); }
    ok('contents button scrolls to its section', inView);
    await q(() => document.querySelector('#toc .all').click()); await sleep(100);
    ok('Collapse all folds every section', await q(() => [...document.querySelectorAll('#paper details.sec')].every(d => !d.open)));
    await q(() => document.querySelector('#toc .all').click()); await sleep(100);
    ok('Expand all opens them again', await q(() => [...document.querySelectorAll('#paper details.sec')].every(d => d.open)));

    // Findings (Results as takeaway cards)
    const nf = await q(() => document.querySelectorAll('#s-results .finding').length);
    ok('each result is a finding card', nf === 5, nf);
    ok('finding cards are numbered "n of 5"', /1 of 5/.test(await q(() => document.querySelector('#s-results .finding .fk')?.textContent || '')));
    ok('terms are still tappable inside findings', (await q(() => document.querySelectorAll('#s-results .finding .term').length)) > 0);

    // Sidenotes: first use of a term gets a gloss
    const ns = await q(() => document.querySelectorAll('#paper .sn').length);
    ok('glossary terms get a sidenote at first use', ns >= 8, ns);
    const dupes = await q(() => { const seen = {}; let d = 0; document.querySelectorAll('#paper .sn').forEach(s => { const k = s.dataset.term; if (seen[k]) d++; seen[k] = 1; }); return d; });
    ok('each term is glossed only once', dupes === 0, dupes);
    if (ns) {
    const mode = await q(() => { const s = document.querySelector('#paper .sn'); const b = s.querySelector('.sn-body'); return getComputedStyle(b).float === 'right' ? 'margin' : 'inline'; });
    ok('sidenotes sit in the margin when there is room, inline otherwise', vp.n === 'phone' ? mode === 'inline' : mode === 'margin', mode);
    if (mode === 'inline') {
      const st = await q(() => { const s = document.querySelector('#paper .sn'); s.scrollIntoView({ block: 'center' }); const t = s.querySelector('.sn-ref'); const b = s.querySelector('.sn-body'); const before = getComputedStyle(b).display; t.click(); const after = getComputedStyle(b).display; const exp = t.getAttribute('aria-expanded'); const r = t.getBoundingClientRect(); t.click(); return { before, after, exp, closed: getComputedStyle(b).display, w: r.width, h: r.height }; });
      ok('inline sidenote starts closed', st.before === 'none', st.before);
      ok('tapping the marker opens it below the line', st.after === 'block' && st.exp === 'true', JSON.stringify(st));
      ok('tapping again closes it', st.closed === 'none', st.closed);
      const hit = await q(() => { const t = document.querySelector('#paper .sn .sn-ref'); const cs = getComputedStyle(t, '::after'); return { w: parseFloat(cs.width), h: parseFloat(cs.height) }; });
      ok('marker tap area is at least 44×44px', hit.w >= 44 && hit.h >= 44, JSON.stringify(hit));
    }
    }

    // Margin note for a term
    await q(() => { const t = document.querySelector('#s-the-question .term'); t.scrollIntoView({ block: 'center' }); t.click(); }); await sleep(400);
    ok('tapping a term opens its margin note', /attention|self-attention|BLEU/i.test(await q(() => document.querySelector('#sheet h3')?.textContent)));
    ok('margin note has the three levels', (await q(() => document.querySelectorAll('#sheet .seg button').length)) === 3);
    ok('margin note shows where the idea comes from', !!(await q(() => document.querySelector('#sheet .origin'))));
    if (vp.w <= 960) {
      ok('on small screens it opens as a bottom sheet', await q(() => document.querySelector('#margin').classList.contains('open')));
      await q(() => document.querySelector('#closeSheet').click()); await sleep(350);
      ok('Close hides the sheet', await q(() => !document.querySelector('#margin').classList.contains('open')));
    }
    // Your notes
    await q(() => document.querySelector('#sheetNotes').click()); await sleep(200);
    ok('Your notes lists the looked-up term', /Terms you looked up/.test(await q(() => document.querySelector('#sheet').textContent)));
    await p.keyboard.press('Escape'); await sleep(300);

    // Highlight-to-ask bar
    await q(() => { const el = document.querySelector('#s-background li'); el.scrollIntoView({ block: 'center' }); const r = document.createRange(); r.setStart(el.firstChild, 0); r.setEnd(el.firstChild, 20); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
    await sleep(500);
    ok('selecting text shows Explain / Ask', await q(() => !document.querySelector('#selBar').hidden));
    await q(() => getSelection().removeAllRanges()); await sleep(300);

    // Trail and Notebook
    await q(() => document.querySelector('[data-tab=trail]').click()); await sleep(200);
    ok('Trail tab shows the tree', await q(() => !document.querySelector('#v-trail').hidden && !!document.querySelector('#tree').textContent));
    await q(() => document.querySelector('[data-tab=notebook]').click()); await sleep(200);
    ok('Notebook shows saved terms', /attention|self-attention|BLEU/i.test(await q(() => document.querySelector('#nb_terms_rows').textContent)));
    await q(() => document.querySelector('[data-tab=reader]').click()); await sleep(200);
    ok('back to Reader keeps the paper', /Attention Is All You Need/.test(await q(() => document.querySelector('#paper h2.title')?.textContent)));

    // Page references [pN] and the page viewer
    const nref = await q(() => document.querySelectorAll('#s-results .pref').length);
    ok('results carry page references', nref === 5, nref);
    ok('page references stay out of copied text', await q(() => !texText(document.querySelector('#s-results .finding .fh')).includes('[p')));
    await q(() => { const b = document.querySelector('#s-results .pref'); b.scrollIntoView({ block: 'center' }); b.click(); }); await sleep(300);
    const pv = await q(() => ({ open: !document.querySelector('#pageView').hidden, t: document.querySelector('#pvTitle').textContent, href: document.querySelector('#pvFoot a')?.href || '' }));
    ok('tapping a page reference opens that page', pv.open && /^Page 8/.test(pv.t) && /1706\.03762.*#page=8/.test(pv.href), JSON.stringify(pv));
    await p.keyboard.press('Escape'); await sleep(200);
    ok('Escape closes the page viewer', await q(() => document.querySelector('#pageView').hidden));
    // Intake folds away on phones once a real paper is open (not for the sample)
    ok('intake shows with the sample paper', await q(() => getComputedStyle(document.querySelector('#intake')).display !== 'none' && document.querySelector('#newPaper').hidden));
    await q(() => { const S = window.__paperLens.state; S.nodes[S.cur].fidelity = 'pdf'; renderNode(); }); await sleep(100);
    const fold = await q(() => ({ intake: getComputedStyle(document.querySelector('#intake')).display, btn: getComputedStyle(document.querySelector('#newPaper')).display }));
    if (vp.w <= 960) {
      ok('with a real paper open, the intake folds away', fold.intake === 'none' && fold.btn !== 'none', JSON.stringify(fold));
      await q(() => document.querySelector('#newPaper').click()); await sleep(100);
      ok('"New paper" brings the intake back and focuses the link box', await q(() => getComputedStyle(document.querySelector('#intake')).display !== 'none' && document.activeElement === document.querySelector('#q') && document.querySelector('#newPaper').getAttribute('aria-expanded') === 'true'));
      await q(() => document.querySelector('#newPaper').click()); await sleep(100);
      ok('tapping again folds it', await q(() => getComputedStyle(document.querySelector('#intake')).display === 'none'));
    } else ok('desktop keeps the intake open', fold.intake !== 'none' && fold.btn === 'none', JSON.stringify(fold));
    await q(() => { const S = window.__paperLens.state; S.nodes[S.cur].fidelity = 'sample'; renderNode(); window.scrollTo(0, 0); }); await sleep(100);

    // Paper chat: one general conversation per paper, in the margin panel, shown in Ask and Your notes
    const cb = await q(() => { const b = document.querySelector('#chatBtn'), r = b.getBoundingClientRect(), t = document.querySelector('.tabs').getBoundingClientRect(); return { shown: getComputedStyle(b).display !== 'none', inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, overlapsTabs: getComputedStyle(document.querySelector('.tabs')).position === 'fixed' && !(r.bottom <= t.top || r.top >= t.bottom || r.right <= t.left || r.left >= t.right), w: r.width, h: r.height }; });
    ok('Chat button is in reach on the Reader', cb.shown && cb.inView && cb.w >= 44 && cb.h >= 44, JSON.stringify(cb));
    if (vp.n === 'phone') ok('Chat button sits clear of the tab bar', !cb.overlapsTabs, JSON.stringify(cb));
    await q(() => document.querySelector('#chatBtn').click()); await sleep(350);
    const ch = await q(() => ({ h: document.querySelector('#sheet .talk h3')?.textContent, starters: document.querySelectorAll('#sheet .talk .suggest button').length, from: document.querySelector('#sheetFrom').textContent, btn: getComputedStyle(document.querySelector('#chatBtn')).display, open: getComputedStyle(document.querySelector('#margin')).visibility !== 'hidden' }));
    ok('the assistant opens in the margin panel', ch.h === 'What do you want to know?' && ch.from === 'Assistant' && ch.open, JSON.stringify(ch));
    ok('an empty chat offers four suggestion cards', ch.starters === 4, ch.starters);
    ok('the Chat button hides while the chat is open', ch.btn === 'none', ch.btn);
    await q(() => { const S = window.__paperLens.state; S._sample = S.sample; S.sample = null; const ta = document.querySelector('#sheet .composer textarea'); ta.value = 'Hello?'; ta.dispatchEvent(new Event('input')); document.querySelector('#sheet .composer').requestSubmit(); }); await sleep(200);
    ok('without Claude, the chat explains what to do and saves nothing', await q(() => !!document.querySelector('#sheet .msg.ai .err') && !window.__paperLens.state.nodes[window.__paperLens.state.cur].talk));
    await q(() => { const S = window.__paperLens.state; window.__prompts = []; S.sample = async (p, o) => { window.__prompts.push(p); const text = 'The model drops recurrence and uses attention alone [p3].'; o.onText && o.onText({ text }); return { text }; }; openChat({ back: true }); }); await sleep(100);
    await q(() => document.querySelector('#sheet .talk .suggest button').click()); await sleep(200);
    const a1 = await q(() => { const S = window.__paperLens.state, n = S.nodes[S.cur]; return { qa: (n.talk?.qa || []).length, me: document.querySelectorAll('#sheet .msg.me').length, pref: !!document.querySelector('#sheet .msg.ai .pref'), p: window.__prompts[0] || '' }; });
    ok('a starter question is answered and saved with the paper', a1.qa === 1 && a1.me === 1, JSON.stringify({ qa: a1.qa, me: a1.me }));
    ok('the prompt carries the paper breakdown and the question', /BREAKDOWN:/.test(a1.p) && /QUESTION: Summarise the main idea in plain words$/.test(a1.p) && !/CONVERSATION SO FAR/.test(a1.p));
    ok('page references in answers are tappable', a1.pref);
    ok('answers are labelled Assistant with a copy button', await q(() => /Assistant/.test(document.querySelector('#sheet .turn .who')?.textContent || '') && !!document.querySelector('#sheet .turn .acts button[aria-label="Copy answer"]')));
    await q(() => { const ta = document.querySelector('#sheet .composer textarea'); ta.value = 'And the cost?'; ta.dispatchEvent(new Event('input')); document.querySelector('#sheet .composer').requestSubmit(); }); await sleep(200);
    ok('follow-ups include the conversation so far', await q(() => /CONVERSATION SO FAR:\nYou: Summarise the main idea in plain words\nMentor: /.test(window.__prompts[1] || '') && window.__paperLens.state.nodes[window.__paperLens.state.cur].talk.qa.length === 2));
    ok('the chat appears in the Ask section as its own conversation', /2 questions/.test(await q(() => document.querySelector('#s-ask #talkCard .talkcard')?.textContent || '')));
    await q(() => { const f = document.querySelector('#s-ask form.ask'); f.querySelector('input').value = 'Why multi-head?'; f.requestSubmit(); }); await sleep(250);
    ok('asking from the Ask section continues the same chat', await q(() => window.__paperLens.state.nodes[window.__paperLens.state.cur].talk.qa.length === 3 && !!document.querySelector('#sheet .talk')));
    ok('Your notes list the paper chat', await q(() => [...document.querySelectorAll('#s-your-notes .nh')].some(x => x.textContent === 'Assistant chat')));
    const shared = await q(async () => { let got = ''; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { got = t; } }, configurable: true }); const b = document.querySelector('#talkShare'); const shown = getComputedStyle(b).display !== 'none'; b.click(); await new Promise(r => setTimeout(r, 100)); return { got, shown, label: document.querySelector('#sheet .talktoast').textContent }; });
    ok('Share copies the chat as Markdown', /^# Chat about "Attention Is All You Need"/.test(shared.got) && /\*\*You:\*\* Why multi-head\?/.test(shared.got) && shared.shown && /copied as Markdown/.test(shared.label), JSON.stringify(shared).slice(0, 160));
    await q(() => { document.querySelector('#talkNew').click(); document.querySelector('#sheet .talkconfirm .btn').click(); }); await sleep(100);
    ok('Start over deletes the chat', await q(() => !window.__paperLens.state.nodes[window.__paperLens.state.cur].talk && !document.querySelector('#talkCard .talkcard') && document.querySelectorAll('#sheet .talk .suggest button').length === 4 && getComputedStyle(document.querySelector('#talkShare')).display === 'none'));
    await q(() => { const S = window.__paperLens.state; S.sample = S._sample; closeSheet(); document.querySelector('.tabs button[data-tab="notebook"]').click(); }); await sleep(100);
    ok('Chat button is hidden outside the Reader', await q(() => document.querySelector('#chatBtn').getBoundingClientRect().width === 0));
    await q(() => { document.querySelector('.tabs button[data-tab="reader"]').click(); localStorage.clear(); }); await sleep(100);

    // Conclusion: after the findings, the authors' own take, then how it fits; general context is tagged
    const cs = await q(() => { const ids = [...document.querySelectorAll('#paper details.sec')].map(d => d.id), c = document.querySelector('#s-conclusion');
      return { order: ids.indexOf('s-results') < ids.indexOf('s-conclusion') && ids.indexOf('s-conclusion') < ids.indexOf('s-limits'), overall: c?.querySelector('.concl')?.textContent || '', labs: [...(c?.querySelectorAll('.sublab') || [])].map(x => x.textContent), views: c?.querySelectorAll('ul')[0]?.children.length, gc: c?.querySelectorAll('.gc').length, gcText: c?.querySelector('.gc')?.closest('li')?.textContent || '', prefs: c?.querySelectorAll('.pref').length, toc: !!document.querySelector('#toc button[data-for="s-conclusion"]') }; });
    ok('Conclusion comes right after the findings', cs.order, JSON.stringify(cs));
    ok('it opens with what the authors conclude', /authors conclude that attention alone/.test(cs.overall), cs.overall);
    ok('then the authors\u2019 view and where it fits', cs.labs.join('|') === 'The authors\u2019 view|Where it fits' && cs.views === 3, cs.labs.join('|'));
    ok('context Claude added is tagged General context, without the raw marker', cs.gc === 1 && !/\(general context\)/i.test(cs.gcText), cs.gcText);
    ok('conclusion items carry page references', cs.prefs >= 4, cs.prefs);
    ok('the contents bar has a Conclusion button', cs.toc);
    // Older papers: no conclusion yet, so offer to add it from the saved paper text
    await q(() => { const S = window.__paperLens.state, n = S.nodes[S.cur]; S._bd = n.bd; n.bd = { ...n.bd }; delete n.bd.conclusion; n.fidelity = 'pdf'; S.src[n.id] = '[[Page 9]] 7 Conclusion. We presented the Transformer.'; S._sample = S.sample;
      window.__cprompt = ''; S.sample = async p => { window.__cprompt = p; return { text: JSON.stringify({ conclusion: { overall: 'Attention is all you need, they conclude. [p9]', views: ['They plan to try images next. [p9]'], context: ['It shaped later models. (general context)'] } }) }; }; renderNode(); });
    ok('an older paper offers Add the conclusion', await q(() => /Add the conclusion/.test(document.querySelector('#s-conclusion button')?.textContent || '')));
    await q(() => document.querySelector('#s-conclusion button').click()); await sleep(300);
    const ac = await q(() => { const S = window.__paperLens.state, n = S.nodes[S.cur]; return { saved: n.bd.conclusion?.views?.length, shown: document.querySelector('#s-conclusion .concl')?.textContent || '', p: window.__cprompt }; });
    ok('Add the conclusion fills the section and saves it with the paper', ac.saved === 1 && /they conclude/.test(ac.shown), JSON.stringify({ saved: ac.saved, shown: ac.shown }));
    ok('its prompt asks for the conclusion only, with page references', /\{"conclusion":\{"overall"/.test(ac.p) && /\[p3\]/.test(ac.p) && /PAPER TEXT:\n\[\[Page 9\]\]/.test(ac.p));
    await q(() => { const S = window.__paperLens.state, n = S.nodes[S.cur]; n.bd = S._bd; n.fidelity = 'sample'; S.sample = S._sample; delete S.src[n.id]; renderNode(); localStorage.clear(); }); await sleep(100);

    // Learning how you read: tags, ratings, chains, profile, hold-out, adapted summaries, verification, panel
    if (vp.n === 'desktop') {
      // the assistant: hidden tag stripped (also mid-stream), labels saved, tag rule in the prompt
      const tg = await q(async () => { const S = window.__paperLens.state, n = S.nodes[S.cur]; delete n.talk; S._s = S.sample; let mid = '', prompt = '';
        S.sample = async (p, o) => { prompt = p; o.onText({ text: '[[topic: wh' }); mid = document.querySelector('#sheet .msg.ai:last-of-type')?.textContent || document.querySelectorAll('#sheet .msg.ai')[0]?.textContent; return { text: '[[topic: why; follows: build]]\n\nThey chose WMT because it was the standard benchmark.' }; };
        openChat(); await new Promise(r => setTimeout(r, 50)); const ta = document.querySelector('#sheet .composer textarea'); ta.value = 'Why WMT 2014?'; ta.dispatchEvent(new Event('input')); document.querySelector('#sheet .composer').requestSubmit(); await new Promise(r => setTimeout(r, 150));
        const x = n.talk.qa[0]; return { mid, shown: document.querySelector('#sheet .msg.ai').textContent, t: x.t, r: x.r, a: x.a, rule: /\[\[topic: T; follows: F\]\]/.test(prompt) }; });
      ok('the assistant hides the topic tag, even while it streams', !/\[\[/.test(tg.shown) && !/\[\[/.test(tg.mid || ''), JSON.stringify(tg));
      ok('the question is saved with its topic, and a first question always counts as new', tg.t === 'why' && tg.r === 'new' && /^They chose WMT/.test(tg.a) && tg.rule, JSON.stringify(tg));
      const rt = await q(async () => { const n = window.__paperLens.state.nodes[window.__paperLens.state.cur], x = n.talk.qa[0], up = document.querySelector('#sheet .rate [aria-label="Helpful"]'), dn = document.querySelector('#sheet .rate [aria-label="Not helpful"]');
        up.click(); const a = { f: x.f, p: up.getAttribute('aria-pressed') }; dn.click(); const whyShown = !document.querySelector('#sheet .whyrow').hidden; [...document.querySelectorAll('#sheet .whyrow .chip')].find(c => c.textContent === 'Too long').click();
        return { a, f: x.f, whyShown, why: x.why }; });
      ok('👍 and 👎 rate an answer, and 👎 asks why', rt.a.f === 1 && rt.a.p === 'true' && rt.f === -1 && rt.whyShown && rt.why === 'long', JSON.stringify(rt));
      // highlight chats carry the same tag rule and labels
      const hl = await q(async () => { const S = window.__paperLens.state, n = S.nodes[S.cur]; let intro = ''; S.sample = async turns => { intro = turns[0].content; return { text: '[[topic: terms; follows: new]]\n\nIt means paying attention.' }; };
        openPassage({ text: 'self-attention', ctx: '', where: 'Results' }, 'ask'); await new Promise(r => setTimeout(r, 50)); const f = document.querySelector('#sheet form.ask'); f.querySelector('input').value = 'What is this?'; f.requestSubmit(); await new Promise(r => setTimeout(r, 150));
        const c = (n.chats || []).at(-1); return { t: c?.qa[0]?.t, a: c?.qa[0]?.a, rule: /\[\[topic: T; follows: F\]\]/.test(intro), rate: !!document.querySelector('#sheet .qa .rate') }; });
      ok('highlight chats are labelled the same way and can be rated', hl.t === 'terms' && /^It means/.test(hl.a) && hl.rule && hl.rate, JSON.stringify(hl));
      await q(() => { const S = window.__paperLens.state, n = S.nodes[S.cur]; delete n.talk; n.chats = []; S.sample = S._s; closeSheet(); renderNode(); });
      // synthetic notebook: 4 papers, 6 "why" questions across 3 of them, plus one chain with a repair
      const lp = await q(() => { const S = window.__paperLens.state, T = 1e12; const qa = (q, t, r, ts, extra) => ({ q, a: 'Answer to ' + q, t, r, ts, ...(extra || {}) });
        const mk = (id, ts, chats) => { S.nodes[id] = { id, kind: 'paper', fidelity: 'pdf', ts, bd: { title: 'Paper ' + id }, chats }; };
        mk('L1', T, [{ id: 'c1', ts: T, qa: [qa('Why this data?', 'why', 'new', T + 1), qa('What do you mean?', 'why', 'repair', T + 2), qa('How many layers?', 'method', 'new', T + 3)] }, { id: 'c2', ts: T + 5, qa: [qa('Why this optimiser?', 'why', 'new', T + 6)] }]);
        mk('L2', T + 10, [{ id: 'c3', ts: T + 10, qa: [qa('Why this baseline?', 'why', 'new', T + 11), qa('Why warm-up?', 'why', 'new', T + 12, { f: 1 })] }]);
        mk('L3', T + 20, [{ id: 'c4', ts: T + 20, qa: [qa('Why these metrics?', 'why', 'new', T + 21)] }]);
        mk('L4', T + 30, []);
        for (let i = 0; i < 12; i++) mk('OLD' + i, 1000 + i, []); // papers read before labelling began, no labelled questions
        const L = computeLearning(), ev = learnEvents().ev, by = q => ev.find(e => e.x.q === q), why = L.topics.find(t => t.key === 'why');
        const r0 = Math.random; Math.random = () => .5; const plan = learnPlan(); Math.random = () => .1; const held = learnPlan(); Math.random = r0;
        return { N: L.N, rate: why.rate, missed: by('Why this data?').missed, settled: by('What do you mean?').settled, endNone: ['Why this optimiser?', 'Why warm-up?'].every(q => !by(q).settled && !by(q).missed && !by(q).landed), crossChat: by('How many layers?').settled === true,
          count: why.count, papers: why.papers, learned: why.learned, active: L.active.map(t => t.key), ex: L.examples(['why'], 3).map(e => e.x.q),
          plan: plan && { holdout: plan.meta.holdout, topics: plan.meta.topics, profile: /READER PROFILE/.test(plan.reader) && /never their facts/.test(plan.reader) && /Q: Why warm-up\?/.test(plan.reader) },
          held: held && { holdout: held.meta.holdout, reader: held.reader }, head: /READER PROFILE/.test(bdHead({ fidelity: 'text', reader: plan ? plan.reader : '' })) }; });
      ok('a repair marks the answer before it as missed; moving on marks the chain’s last answer settled', lp.missed && lp.settled, JSON.stringify(lp));
      ok('the last question on a paper is no signal (closing the app counts for nothing)', lp.endNone, JSON.stringify(lp));
      ok('asking in another chat on the same paper settles the previous chain', lp.crossChat);
      ok('papers read before labelling began don\u2019t count as papers read', lp.N === 4 && lp.rate === 1.5, JSON.stringify({ N: lp.N, rate: lp.rate }));
      ok('a topic is learned from enough evidence across papers', lp.count === 6 && lp.papers === 3 && lp.learned && lp.active.includes('why'), JSON.stringify(lp));
      ok('liked and settled answers become examples, one per paper', lp.ex[0] === 'Why warm-up?' && new Set(lp.ex).size === lp.ex.length, JSON.stringify(lp.ex));
      ok('a new paper gets the reader profile with examples in its summary prompt', lp.plan && !lp.plan.holdout && lp.plan.profile && lp.head, JSON.stringify(lp.plan));
      ok('1 in 5 papers is held out with an unchanged prompt', lp.held && lp.held.holdout && lp.held.reader === '', JSON.stringify(lp.held));
      // the adapted layout: learned sections first, with a note; held-out papers keep the usual order
      const ord = await q(() => { const S = window.__paperLens.state, n = S.nodes[S.cur], ids = () => [...document.querySelectorAll('#paper > details.sec')].map(d => d.id);
        n.bd = { ...n.bd, adapt: { ts: 1, topics: ['why'], holdout: false } }; renderNode(); const a = { ids: ids().slice(0, 3), note: document.querySelector('#paper .adaptnote')?.textContent || '' };
        n.bd = { ...n.bd, adapt: { ts: 1, topics: ['why'], holdout: true } }; renderNode(); const b = { ids: ids().slice(0, 3), note: !!document.querySelector('#paper .adaptnote') };
        delete n.bd.adapt; renderNode(); return { a, b }; });
      ok('adapted papers put the sections you ask about right after the question, and say so', ord.a.ids[0] === 's-the-question' && ord.a.ids[1] === 's-design-rationale' && /Arranged for how you read: Design first/.test(ord.a.note), JSON.stringify(ord));
      ok('held-out papers keep the usual order', ord.b.ids[1] !== 's-design-rationale' && !ord.b.note, JSON.stringify(ord.b));
      // verification: fewer "why" questions on adapted papers than on held-out ones
      const vf = await q(() => { const S = window.__paperLens.state, T = 2e12; const ad = h => ({ ts: T, topics: ['why'], holdout: h });
        const mk = (id, ts, h, nq) => { S.nodes[id] = { id, kind: 'paper', fidelity: 'pdf', ts, bd: { title: id, adapt: ad(h) }, chats: [{ id: id + 'c', ts, qa: Array.from({ length: nq }, (_, i) => ({ q: 'Why ' + id + i, a: 'a', t: 'why', r: 'new', ts: ts + i })) }] }; };
        mk('A1', T, false, 0); mk('A2', T + 10, false, 1); mk('A3', T + 20, false, 0); mk('H1', T + 30, true, 2); mk('H2', T + 40, true, 2);
        const why = computeLearning().topics.find(t => t.key === 'why'); return { status: why.status, e: why.effect }; });
      ok('the effect is measured against held-out papers: fewer questions means helping', vf.status === 'helping' && vf.e.vs === 'held-out papers' && vf.e.rA < vf.e.rB, JSON.stringify(vf));
      const pn = await q(() => { setTab('notebook'); const box = document.querySelector('#nb_learn'); box.open = true; const txt = box.textContent;
        const stop = [...box.querySelectorAll('button')].find(b => b.textContent === 'Stop using this'); stop.click(); const off = !computeLearning().active.some(t => t.key === 'why');
        const hold = box.querySelector('.lcheck input').checked; return { helping: /Helping/.test(txt) && /questions per paper/.test(txt), name: /Why they set it up that way/.test(txt), off, hold, chip: box.querySelector('.lst.helping, .lst')?.textContent }; });
      ok('the Notebook shows what was learned and whether it helps', pn.helping && pn.name, JSON.stringify(pn));
      ok('you can stop using a learned topic, and the hold-out is on by default', pn.off && pn.hold, JSON.stringify(pn));
      await q(() => { const S = window.__paperLens.state; Object.keys(S.nodes).filter(k => /^(L\d|A\d|H\d|OLD\d+)$/.test(k)).forEach(k => delete S.nodes[k]); window.__paperLens.learn = { off: {}, holdout: true, resetAt: 0, retry: {} }; localStorage.clear(); setTab('reader'); renderNode(); }); await sleep(100);
    }

    // Layout sanity
    ok('no sideways scrolling', await q(() => document.documentElement.scrollWidth <= innerWidth + 1), await q(() => document.documentElement.scrollWidth));
    if (vp.n === 'phone sideways') ok('nothing sticky when the phone is sideways', await q(() => getComputedStyle(document.querySelector('#toc')).position !== 'sticky'));
    ok('no page errors', errors.length === 0, errors.join(' | '));
    await p.close();

    // Reading effects: clip-path reveal on every open, agent build-up on the first open only, off switch
    const f = await browser.newPage(); const ferr = []; f.on('pageerror', e => ferr.push(e.message));
    await f.setViewport({ width: vp.w, height: vp.h, isMobile: vp.m, hasTouch: vp.m });
    const fq = (fn, ...a) => f.evaluate(fn, ...a);
    const fresh = async () => { await f.goto(URL, { waitUntil: 'domcontentloaded' }); await fq(() => localStorage.clear()); await f.reload({ waitUntil: 'domcontentloaded' }); };
    const fxState = () => fq(() => ({ line: !!document.querySelector('#paper .fx-line') || (window.__paperLens.fx.reveals || 0) > 0, clip: document.querySelector('#paper').getAnimations().length + (window.__paperLens.fx.reveals || 0), curs: document.querySelectorAll('#paper .fx-cur').length, ghosts: document.querySelectorAll('#paper .fx-ghost').length, layer: !!document.querySelector('#paper .fx-layer'), btn: document.querySelector('#paper .fxbtn')?.getAttribute('aria-pressed'), label: document.querySelector('#paper .fxbtn')?.getAttribute('aria-label') }));
    const until = async (fn, ms = 4000) => { for (let t = 0; t < ms; t += 100) { if (await fq(fn)) return true; await sleep(100); } return false; };
    await fresh(); await until(() => (window.__paperLens.fx.reveals || 0) > 0, 1500);
    let st = await fxState();
    ok('opening a paper plays the clip-path reveal', st.line && st.clip > 0, JSON.stringify(st));
    ok('first open: three cursors, unbuilt blocks wait as ghost text', st.curs === 3 && st.ghosts > 10, JSON.stringify(st));
    ok('the effects switch says it is on', st.btn === 'true' && /are on/.test(st.label), st.label);
    ok('ghost text stays in the page for screen readers and find', await fq(() => /relies entirely on/.test(document.querySelector('#s-the-question').textContent)));
    await sleep(800); await fq(() => window.scrollBy(0, innerHeight * .7));
    let tag = ''; for (let i = 0; i < 40 && !tag; i++) { await sleep(100); tag = await fq(() => document.querySelector('#paper .fx-sel b')?.textContent || ''); }
    ok('scrolling builds blocks: selected with a provenance tag', tag.length > 0, tag);
    await fq(() => window.scrollTo(0, document.documentElement.scrollHeight));
    ok('reaching the end builds everything', await until(() => !document.querySelector('#paper .fx-ghost'), 8000), JSON.stringify(await fxState()));
    await fq(() => window.scrollTo(0, 0)); await sleep(300);
    ok('built blocks stay built when scrolling back', (await fxState()).ghosts === 0);
    ok('the cursors leave when the build is done', await until(() => !document.querySelector('#paper .fx-layer'), 6000));
    await f.reload({ waitUntil: 'domcontentloaded' }); await until(() => (window.__paperLens.fx.reveals || 0) > 0, 1500); st = await fxState();
    ok('re-opening the paper plays the reveal again', st.line, JSON.stringify(st));
    ok('re-opening the paper does not build it again', st.ghosts === 0 && st.curs === 0, JSON.stringify(st));
    await fresh(); await sleep(900);
    await fq(() => document.querySelector('#toc button[data-for="s-results"]').click());
    await until(() => { const r = document.querySelector('#s-results').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }); await sleep(400);
    ok('jumping ahead leaves no skipped or reached text as ghosts', await fq(() => [...document.querySelectorAll('#paper .fx-ghost')].every(x => x.getBoundingClientRect().top > innerHeight * .3)));
    await fq(() => document.querySelector('#paper .fxbtn').click()); await sleep(100); st = await fxState();
    ok('the switch stops the build at once', st.ghosts === 0 && !st.layer && st.btn === 'false', JSON.stringify(st));
    ok('the switch is remembered on this device', await fq(() => localStorage.getItem('pl:fx') === 'false'));
    await fq(() => localStorage.removeItem('pl:fxSeen')); await f.reload({ waitUntil: 'domcontentloaded' }); await sleep(300); st = await fxState();
    ok('with the switch off, nothing plays on open', !st.line && st.ghosts === 0 && st.clip === 0 && /are off\. Turn them on/.test(st.label), JSON.stringify(st));
    await f.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await fresh(); await sleep(300); st = await fxState();
    ok('reduced motion turns both effects off and says why', !st.line && st.ghosts === 0 && st.btn === 'false' && /reduced motion/.test(st.label), JSON.stringify(st));
    ok('no page errors with the effects', ferr.length === 0, ferr.join(' | '));
    await f.close();
  }
} finally { await browser.close(); }
console.log(failed ? `\n${failed} failed` : '\nall passed'); process.exit(failed ? 1 : 0);
