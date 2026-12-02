import os
import os.path as _p
OUT=_p.join(_p.dirname(_p.abspath(__file__)),'..','logos')
L=dict(bg='#f5f4f2',ink='#16181c',acc='#b31b1b',faint='#cfc9c2',hl='#ffe98a')
D=dict(bg='#211e1d',ink='#e7e2e0',acc='#f4b0aa',faint='#5a5452',hl='#6b5a22')
def lens(c):  # A: ring + short handle, one line through it
    return f'''<line x1="18" y1="44" x2="82" y2="44" stroke="{c['faint']}" stroke-width="5" stroke-linecap="round"/>
<circle cx="44" cy="44" r="21" fill="{c['bg']}" stroke="{c['ink']}" stroke-width="7"/>
<line x1="33" y1="44" x2="55" y2="44" stroke="{c['acc']}" stroke-width="5" stroke-linecap="round"/>
<line x1="60" y1="60" x2="76" y2="76" stroke="{c['ink']}" stroke-width="8" stroke-linecap="round"/>'''
def margin(c):  # B: text column + one margin note (Tufte)
    return f'''<g stroke-linecap="round" stroke-width="6">
<line x1="18" y1="30" x2="58" y2="30" stroke="{c['ink']}"/><line x1="18" y1="44" x2="58" y2="44" stroke="{c['ink']}"/>
<line x1="18" y1="58" x2="58" y2="58" stroke="{c['ink']}"/><line x1="18" y1="72" x2="44" y2="72" stroke="{c['ink']}"/>
<line x1="70" y1="44" x2="82" y2="44" stroke="{c['acc']}"/><line x1="70" y1="54" x2="78" y2="54" stroke="{c['acc']}"/></g>'''
def bracket(c):  # C: [p] citation
    return f'''<path d="M30 22H22V78H30" fill="none" stroke="{c['acc']}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M70 22H78V78H70" fill="none" stroke="{c['acc']}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<text x="50" y="64" text-anchor="middle" font-family="Source Serif 4" font-weight="600" font-size="46" fill="{c['ink']}">p</text>'''
def focus(c):  # D: a line that turns red inside the lens
    return f'''<line x1="14" y1="50" x2="86" y2="50" stroke="{c['faint']}" stroke-width="5" stroke-linecap="round"/>
<circle cx="50" cy="50" r="23" fill="{c['bg']}" stroke="{c['ink']}" stroke-width="6"/>
<line x1="34" y1="50" x2="66" y2="50" stroke="{c['acc']}" stroke-width="8" stroke-linecap="round"/>'''
def page(c):  # E: folded page with one highlighted line
    return f'''<path d="M28 16H60L74 30V84H28Z" fill="none" stroke="{c['ink']}" stroke-width="6" stroke-linejoin="round"/>
<path d="M60 16V30H74" fill="none" stroke="{c['ink']}" stroke-width="6" stroke-linejoin="round"/>
<line x1="38" y1="46" x2="64" y2="46" stroke="{c['faint']}" stroke-width="5" stroke-linecap="round"/>
<line x1="38" y1="58" x2="64" y2="58" stroke="{c['acc']}" stroke-width="7" stroke-linecap="round"/>
<line x1="38" y1="70" x2="54" y2="70" stroke="{c['faint']}" stroke-width="5" stroke-linecap="round"/>'''
def mono(c):  # F: monoline P with a red reading dot in its bowl
    return f'''<path d="M34 82V20H55a18 18 0 0 1 0 36H34" fill="none" stroke="{c['ink']}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="54" cy="38" r="6" fill="{c['acc']}"/>'''
CON=[('A','Lens',lens,'The current magnifier, cut down to a ring, a handle and one red line in focus.'),
     ('B','Margin note',margin,'A text column with a red note beside it: the Tufte sidenote idea.'),
     ('C','Citation',bracket,'A serif p in red brackets, like the new [p3] page references.'),
     ('D','Focus',focus,'One line that turns red where the lens is. The most minimal, but small it can read as a minus sign.'),
     ('E','Page',page,'A folded page with one highlighted line.'),
     ('F','Monogram',mono,'A single-stroke P with a red reading dot in its bowl.')]
def svg(fn,c,tile=True):
    bg=f'<rect width="100" height="100" rx="22" fill="{c["bg"]}"/>' if tile else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{bg}{fn(c)}</svg>'
for k,n,fn,_ in CON:
    for t,c in (('light',L),('dark',D)):
        open(f'{OUT}/{k}-{n.lower().replace(" ","-")}-{t}.svg','w').write(svg(fn,c))
cards=''
for k,n,fn,desc in CON:
    cards+=f'''<div class="card"><div class="cap"><b>{k} · {n}</b><span>{desc}</span></div>
<div class="row light"><div class="big">{svg(fn,L)}</div><div class="small">{svg(fn,L)}</div><div class="lock"><span class="m">{svg(fn,L)}</span><span class="w">Paper Lens</span></div></div>
<div class="row dark"><div class="big">{svg(fn,D)}</div><div class="small">{svg(fn,D)}</div><div class="lock"><span class="m">{svg(fn,D)}</span><span class="w">Paper Lens</span></div></div></div>'''
html=f'''<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600&family=Source+Serif+4:wght@600;700&display=swap" rel="stylesheet">
<style>body{{margin:0;padding:20px;background:#e9e6e2;font-family:'IBM Plex Sans';width:1060px}}h1{{font:700 24px 'Source Serif 4';margin:0 0 14px}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:14px}}.card{{background:#fff;border-radius:16px;overflow:hidden}}
.cap{{padding:12px 16px}}.cap b{{display:block;font-size:16px}}.cap span{{font-size:13px;color:#6d6764}}
.row{{display:flex;align-items:center;gap:18px;padding:12px 16px}}.light{{background:#ffffff;border-top:1px solid #eee}}.dark{{background:#0f0d0d;color:#e7e2e0}}
.big svg{{width:88px;height:88px;display:block}}.small svg{{width:28px;height:28px;display:block}}
.lock{{display:flex;align-items:center;gap:10px}}.lock .m svg{{width:30px;height:30px;display:block}}.lock .w{{font:600 20px 'Source Serif 4'}}</style></head>
<body><h1>Paper Lens: logo ideas</h1><div class="grid">{cards}</div></body></html>'''
open(_p.join(OUT,'logo-ideas.html'),'w').write(html)
