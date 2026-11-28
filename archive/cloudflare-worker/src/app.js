{
const $=(s,r=document)=>r.querySelector(s);
const h=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=String(txt);return e;};
const LEVELS={eli5:'a curious 5-year-old: one everyday analogy, no jargon at all',more:'a 5-year-old, using a different analogy from the usual one',student:'a first-year undergraduate: intuition first, then a tiny concrete example with numbers',expert:'a researcher new to this subfield: formal definition, how it is computed, and how this paper uses or changes it'};
const S={cfg:null,models:{read:null,quick:null},nodes:{},cur:null,maxDepth:3,terms:{},src:{},pdf:{},loading:new Set(),cache:{},termRe:null,mj:false,pending:new Set(),level:'eli5'};
const LS={get(k,d){try{const v=localStorage.getItem('pl:'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('pl:'+k,JSON.stringify(v))}catch(e){}}};
S.maxDepth=LS.get('depth',3);

/*__SAMPLE__*/
S.nodes[SAMPLE.id]=SAMPLE;

/* ---------- small utils ---------- */
const termKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/(es|s)$/,'');
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const safeId=id=>{let s=String(id).replace(/[^A-Za-z0-9_\-.~:@+]/g,'_').slice(0,180);return /^\.+$/.test(s)?'x'+s:s};
const ARX=/(?:arxiv\.org\/(?:abs|pdf|html|src)\/|alphaxiv\.org\/(?:abs|overview)\/|arxiv:\s*)?(\d{4}\.\d{4,5}|[a-z\-]+(?:\.[A-Z]{2})?\/\d{7})(v\d+)?/i;
const parseArxiv=s=>{const m=String(s||'').trim().match(ARX);return m?m[1]+(m[2]||''):null};
const absUrl=id=>'https://arxiv.org/abs/'+id;
const shortT=(t,n=40)=>{t=String(t||'');return t.length>n?t.slice(0,n-1)+'…':t};
function link(href,text){const a=h('a',null,text);if(/^https:\/\//.test(href)){a.href=href;a.target='_blank';a.rel='noopener'}return a}
function errText(e){
 const st=e&&e.status,m=(e&&e.message)||'';
 if(e&&e.code==='cap')return m||'Paper Lens has reached its daily limit. It resets at midnight UTC.';
 if(e&&e.code==='network')return 'Could not reach the server. Check your connection and try again.';
 if(e&&e.code==='no_key')return 'This site has no Claude API key yet. The owner needs to add ANTHROPIC_API_KEY in Cloudflare.';
 if(st===401||/x-api-key|authentication_error|invalid api key/i.test(m))return 'The site\'s Claude API key is invalid. The owner needs to update ANTHROPIC_API_KEY in Cloudflare.';
 if(/credit balance/i.test(m))return 'The Claude API account behind this site is out of credit. Top it up in the Claude Console.';
 if(st===529||/overloaded/i.test(m))return 'Claude is busy right now. Try again in a moment.';
 if(st===429)return m||'Too many requests right now. Try again in a minute.';
 return m?shortT(m,240):'Something went wrong. Try again.';
}

/* ---------- maths rendering ---------- */
const MATH=/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
function typeset(s){
 if(S.mj&&window.MathJax&&MathJax.tex2svg){try{const n=MathJax.tex2svg(s.dataset.tex,{display:s.dataset.d==='1'});s.textContent='';s.appendChild(n);S.pending.delete(s);return}catch(e){}}
 s.textContent=s.dataset.d==='1'?s.dataset.tex:'$'+s.dataset.tex+'$';S.pending.add(s);
}
function mathNode(tex,display){const s=h('span',display?'math disp':'math');s.dataset.tex=tex;s.dataset.d=display?'1':'';typeset(s);return s}
function addText(el,t){
 const re=S.termRe;if(!re){el.append(t);return}
 re.lastIndex=0;let i=0,m;
 while((m=re.exec(t))){if(m.index>i)el.append(t.slice(i,m.index));const b=h('button','term',m[0]);b.type='button';b.dataset.term=m[0];el.appendChild(b);i=re.lastIndex}
 if(i<t.length)el.append(t.slice(i));
}
function rich(el,text,plain){
 text=String(text??'');MATH.lastIndex=0;let i=0,m;
 const put=plain?(t=>el.append(t)):(t=>addText(el,t));
 while((m=MATH.exec(text))){if(m.index>i)put(text.slice(i,m.index));el.appendChild(mathNode(m[1]!=null?m[1]:m[2],m[1]!=null));i=MATH.lastIndex}
 if(i<text.length)put(text.slice(i));return el;
}
const R=(tag,cls,text)=>rich(h(tag,cls),text);
(function waitMJ(n){if(window.MathJax&&MathJax.startup&&MathJax.startup.promise){MathJax.startup.promise.then(()=>{S.mj=true;[...S.pending].forEach(typeset)})}else if(n<80)setTimeout(()=>waitMJ(n+1),250)})(0);

function buildTermRe(node){
 const list=[...new Set((node?.bd?.terms||[]).map(t=>t.term).filter(t=>t&&t.length>1))].sort((a,b)=>b.length-a.length);
 S.termRe=list.length?new RegExp('(?<![A-Za-z0-9])(?:'+list.map(esc).join('|')+')(?:e?s)?(?![A-Za-z0-9])','gi'):null;
}
function findTerm(surface){
 const k=termKey(surface);const node=S.nodes[S.cur];
 return (node?.bd?.terms||[]).find(t=>termKey(t.term)===k)||S.terms[safeId(k)]||null;
}

/* ---------- storage (this browser) ---------- */
function persist(c,id,body){const all=LS.get(c,{});all[safeId(id)]=body;LS.set(c,all)}
function loadLab(){
 Object.values(LS.get('papers',{})).forEach(d=>{if(d&&d.id)S.nodes[d.id]=d});
 Object.values(LS.get('terms',{})).forEach(d=>{if(d&&d.term)S.terms[safeId(termKey(d.term))]=d});
}
const saveNode=n=>persist('papers',n.id,JSON.parse(JSON.stringify(n)));
function saveTerm(t,node){
 const k=safeId(termKey(t.term));if(!k)return;
 const body={term:t.term,eli5:t.eli5||'',meaning:t.meaning||'',origin:t.origin||null,paperId:node?.id||'',paperTitle:node?.bd?.title||'',ts:S.terms[k]?.ts||Date.now()};
 const prev=S.terms[k];S.terms[k]=body;
 if(!prev||prev.eli5!==body.eli5||prev.paperId!==body.paperId)persist('terms',k,body);
}

/* ---------- server calls ---------- */
async function api(path,opts){
 let r;try{r=await fetch(path,opts)}catch(e){throw {code:'network'}}
 const u=r.headers.get('x-usage-today');if(u&&S.cfg){S.cfg.usage.today=+u;renderStatus()}
 if(!r.ok){let j=null;try{j=await r.json()}catch(e){}const t=j&&j.error&&j.error.type;
  throw {status:r.status,code:t==='daily_cap'?'cap':t==='no_key'?'no_key':'http',message:(j&&j.error&&j.error.message)||('Request failed ('+r.status+')')}}
 return r;
}
async function claude({quick,content,system,max=4000,onText}){
 const model=quick?S.models.quick:S.models.read;
 if(!model)throw {message:'Still loading settings. Try again in a second.'};
 const r=await api('/api/claude',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({model,max_tokens:max,system,messages:[{role:'user',content}]})});
 const rd=r.body.getReader();const dec=new TextDecoder();let buf='',text='',stop=null;
 for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
  while((i=buf.indexOf('\n\n'))>=0){const ev=buf.slice(0,i);buf=buf.slice(i+2);const dl=ev.split('\n').find(l=>l.startsWith('data:'));if(!dl)continue;let d;try{d=JSON.parse(dl.slice(5))}catch(e){continue}
   if(d.type==='content_block_delta'&&d.delta&&d.delta.type==='text_delta'){text+=d.delta.text;if(onText)onText(text)}
   else if(d.type==='message_delta'&&d.delta)stop=d.delta.stop_reason||stop;
   else if(d.type==='error')throw {status:d.error&&d.error.type==='overloaded_error'?529:500,message:(d.error&&d.error.message)||'Claude returned an error.'}}}
 return {text,truncated:stop==='max_tokens'};
}
const JSON_TAIL='\n\nReturn only the JSON object: no prose before or after, no code fences.';
function parseJ(t){t=String(t||'').replace(/^```(?:json)?/m,'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw {code:'bad_json',message:'Claude did not return the expected format.'};return JSON.parse(t.slice(a,b+1))}
async function askJSON(content,o={}){
 const blocks=typeof content==='string'?[{type:'text',text:content+JSON_TAIL}]:content.map((b,i,a)=>i===a.length-1&&b.type==='text'?{...b,text:b.text+JSON_TAIL}:b);
 const r=await claude({quick:o.quick,content:blocks,max:o.max||3000,onText:o.onText});
 try{return parseJ(r.text)}catch(e){throw {code:r.truncated?'truncated':'bad_json',message:r.truncated?'The answer was cut off.':'Claude did not return the expected format.'}}
}
const hard=e=>e&&(['cap','network','no_key'].includes(e.code)||e.status===401||e.status===403);
async function fetchArxivPdf(id){const r=await api('/api/pdf/'+encodeURIComponent(id));const b=await r.blob();if(b.size<2000)throw {message:'arXiv returned an empty file.'};return new File([b],id.replace(/\//g,'_')+'.pdf',{type:'application/pdf'})}
async function uploadFile(file){const fd=new FormData();fd.append('file',file,file.name||'paper.pdf');const r=await api('/api/files',{method:'POST',body:fd});const j=await r.json();if(!j.id)throw {message:'Upload to Claude failed.'};return j.id}
function docBlock(node){
 if(node.fileId)return {type:'document',source:{type:'file',file_id:node.fileId},cache_control:{type:'ephemeral'}};
 if(node.arxiv&&node.fidelity==='pdf')return {type:'document',source:{type:'url',url:'https://arxiv.org/pdf/'+node.arxiv},cache_control:{type:'ephemeral'}};
 return null;
}
async function searchPapers(q){
 const out=[];
 try{const r=await api('/api/search?src=s2&q='+encodeURIComponent(q));const j=await r.json();
  (j.data||[]).forEach(p=>out.push({title:p.title||'',year:p.year||'',authors:(p.authors||[]).slice(0,4).map(a=>a.name).join(', '),arxiv:(p.externalIds&&p.externalIds.ArXiv)||'',cites:p.citationCount}))}catch(e){if(e.code==='network')throw e}
 if(out.filter(p=>p.arxiv).length<3){
  try{const r=await api('/api/search?src=arxiv&q='+encodeURIComponent(q));const x=new DOMParser().parseFromString(await r.text(),'application/xml');
   [...x.getElementsByTagName('entry')].forEach(e=>{const g=t=>(e.getElementsByTagName(t)[0]||{}).textContent||'';const id=parseArxiv(g('id'));
    if(!out.some(p=>p.arxiv&&id&&p.arxiv===id))out.push({title:g('title').replace(/\s+/g,' ').trim(),year:g('published').slice(0,4),authors:[...e.getElementsByTagName('name')].slice(0,4).map(n=>n.textContent).join(', '),arxiv:id||'',cites:null})})}catch(e){}}
 return out.filter(p=>p.title);
}
const listText=ps=>ps.map((p,i)=>`${i+1}. ${p.title} (${p.year||'?'}) · ${p.authors}${p.arxiv?' · arXiv:'+p.arxiv:''}${p.cites!=null?' · '+p.cites+' citations':''}`).join('\n');

/* ---------- breakdown prompt ---------- */
const SCHEMA=`{
"title":"","authors":"short author list","year":"","field":"field and venue if known",
"tldr":"one plain sentence",
"bridge":"",
"question":"the research question in plain words",
"hypothesis":"what they claim or expect, stated so it could be tested",
"background":["3-5 short bullets a newcomer needs first"],
"design":[{"choice":"a design decision in how the experiments were set up","why":"what it tests, controls for or rules out","instead_of":"the obvious alternative and why they did not do it, or empty"}],
"protocol":[{"label":"Data|Model|Setup|Training|Procedure|Baselines|Metrics|Controls|Ablations|Compute|Analysis","what":"exactly what they did, with the concrete names, sizes and numbers from the paper"}],
"equations":[{"id":"Eq. 3 (use the paper's own number when it has one)","page":0,"latex":"LaTeX with no $ delimiters","says":"what it says in one plain sentence","symbols":[{"sym":"LaTeX for one symbol, no $","meaning":"what it stands for"}],"reconstructed":false}],
"visuals":[{"id":"Figure 2 or Table 1, exactly as labelled","kind":"figure|table","page":0,"caption":"short caption","shows":"what it shows","how_to_read":"axes, colours, rows and columns, what to look at first","why":"which claim it supports","table":{"columns":[""],"rows":[[""]]},"reconstructed":false}],
"results":["finding, with the numbers"],
"limits":["limitation, threat to validity, or open question"],
"terms":[{"term":"surface form exactly as it appears in your text above","eli5":"1-2 sentences for a 5-year-old using one everyday analogy","meaning":"precise meaning in this paper, one sentence","origin":{"title":"paper that introduced or defined it","authors":"","year":"","arxiv":"arXiv id or empty","basis":"cited in this paper|from memory"}}]
}`;
const RULES=`Rules:
- Write for a smart newcomer. Explain why each experimental choice was made, not just what it was.
- "protocol" must let someone picture literally running the experiment: datasets and sizes, model and hyper-parameters, training procedure, baselines, metrics, controls, ablations, compute. Copy numbers exactly.
- Write every symbol, variable or formula in any text field as LaTeX between $...$ (for example $d_{model}=512$). Never write raw Unicode maths.
- "equations": the 2-6 equations that matter most for understanding the method. Copy LaTeX faithfully; give every symbol a plain meaning.
- "visuals": every figure and table that carries a key result or defines the method (at most 8). "page" is the PDF page number, counting the first page as 1. Fill "table" only for tables, with the exact cell values as printed (at most 14 rows, 8 columns; maths in cells as $...$); omit "table" for figures.
- "terms": 10-18 technical terms, acronyms or techniques that appear in your text above and that a newcomer would not know. Each "term" must appear word for word in one of your text fields. For "origin", prefer the reference this paper cites for it; give an arXiv id only if you are sure of it, otherwise leave it empty. Leave origin fields empty for general concepts with no single source.
- Never invent results, numbers or citations. If something is not in the paper, leave it out.`;
function clip(t,max=140000){t=String(t||'');return t.length>max?t.slice(0,Math.round(max*.8))+'\n[… middle of paper omitted for length …]\n'+t.slice(-Math.round(max*.2)):t}
function bdPrompt({mode,via,concise}){
 const intro=mode==='pdf'
  ?'The paper is attached as a PDF: you can see every page as an image as well as its text. Read equations, tables and figures from the page images and copy LaTeX and numbers exactly as printed.'
  :'You are given text extracted from the paper. Extraction can garble equations and tables: rebuild LaTeX only when you are confident, and set "reconstructed": true on any equation or table you rebuilt. For figures, rely on their captions and the text that discusses them. Use the [[Page n]] markers for page numbers when present.';
 const bridge=via?`The reader came here from the paper "${via.from}" to understand "${via.term}". Fill "bridge" with 2-3 sentences: how this paper introduces or defines "${via.term}", and how that connects back to "${via.from}".`:'Leave "bridge" empty.';
 return ['You are an expert research mentor. Help a newcomer understand this paper\'s methodology: the question it asks, why its experiments were designed the way they were, and exactly how they were run.',intro,bridge,'Return JSON in exactly this shape:',SCHEMA,RULES,concise?'Be concise: at most 5 design items, 9 protocol items, 4 equations, 5 visuals and 12 terms.':''].join('\n\n');
}
async function makeBreakdown({doc,text,via,onText}){
 const run=(mode,concise)=>{const p=bdPrompt({mode,via,concise});const content=mode==='pdf'?[doc,{type:'text',text:p}]:[{type:'text',text:p+'\n\nPAPER TEXT:\n'+clip(text)}];return askJSON(content,{max:concise?10000:16000,onText})};
 if(doc){
  try{return {bd:await run('pdf',false),fidelity:'pdf'}}catch(e){
   if(hard(e))throw e;
   if(e.code==='truncated'||e.code==='bad_json'){try{return {bd:await run('pdf',true),fidelity:'pdf'}}catch(e2){if(hard(e2)||!text)throw e2}}
   else if(!text)throw e;
  }
 }
 if(!text)throw {message:'Could not read this paper.'};
 try{return {bd:await run('text',false),fidelity:'text'}}catch(e){if(hard(e))throw e;return {bd:await run('text',true),fidelity:'text'}}
}

/* ---------- PDF (for figure crops and text) ---------- */
function loadScript(src){return new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>bad({message:'Could not load the PDF reader.'});document.head.appendChild(s)})}
let pdfReady=null;
function loadPdfJs(){
 if(!pdfReady){const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';pdfReady=loadScript(base+'pdf.min.js').then(()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js'}).catch(e=>{pdfReady=null;throw e})}
 return pdfReady;
}
function segments(items,W){
 const mid=(W||1e9)/2;const crossing=items.filter(i=>i.s.trim()&&i.x<mid-4&&i.x+i.w>mid+4).length;const two=crossing<Math.max(4,items.filter(i=>i.s.length>15).length*.12);
 const rows=[];
 items.filter(i=>i.s.trim()).sort((a,b)=>a.y-b.y||a.x-b.x).forEach(it=>{let r=null;for(let j=rows.length-1;j>=0&&j>=rows.length-4;j--){if(Math.abs(rows[j].y-it.y)<Math.max(2,it.h*.45)){r=rows[j];break}}if(!r){r={y:it.y,items:[]};rows.push(r)}r.items.push(it)});
 const segs=[];
 rows.forEach(r=>{r.items.sort((a,b)=>a.x-b.x);let cur=null;r.items.forEach(it=>{const crossMid=two&&cur&&cur.x1<=mid+2&&it.x>=mid-2&&it.x-cur.x1>2.5;if(cur&&!crossMid&&it.x-cur.x1<10){cur.s+=(it.x-cur.x1>1.5?' ':'')+it.s;cur.x1=Math.max(cur.x1,it.x+it.w);cur.h=Math.max(cur.h,it.h)}else{cur={s:it.s,x0:it.x,x1:it.x+it.w,y:r.y,h:it.h};segs.push(cur)}})});
 return segs.sort((a,b)=>a.y-b.y||a.x0-b.x0);
}
function pageText(segs,w){
 const out=[];let L=[],Rr=[];const flush=()=>{out.push(...L.map(s=>s.s),...Rr.map(s=>s.s));L=[];Rr=[]};
 segs.forEach(s=>{const c=s.x1<=w*.53?0:s.x0>=w*.47?1:-1;if(c<0){flush();out.push(s.s)}else(c?Rr:L).push(s)});flush();return out.join('\n');
}
async function openPdf(file){
 await loadPdfJs();
 const doc=await window.pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
 const pages=[];
 for(let i=1;i<=doc.numPages;i++){
  const pg=await doc.getPage(i);const vp=pg.getViewport({scale:1});const tc=await pg.getTextContent();
  const items=tc.items.map(it=>({s:it.str||'',x:it.transform[4],y:vp.height-it.transform[5],w:it.width||0,h:Math.abs(it.transform[3])||10}));
  const segs=segments(items,vp.width);
  pages.push({n:i,w:vp.width,h:vp.height,segs,text:pageText(segs,vp.width),canvas:null});
 }
 return {doc,pages};
}
const pdfText=P=>P.pages.map(p=>'[[Page '+p.n+']]\n'+p.text).join('\n\n');
async function pageCanvas(P,n,scale){
 const p=P.pages[n-1];if(!p)return null;
 if(p.canvas&&p.cscale>=scale)return p.canvas;
 const pg=await P.doc.getPage(n);const vp=pg.getViewport({scale});const c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
 await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;p.canvas=c;p.cscale=scale;return c;
}
function cropBox(p,kind,num){
 const {w,h,segs}=p;
 const re=kind==='table'?new RegExp('^\\s*Table\\s*'+num+'\\b','i'):kind==='eq'?new RegExp('\\(\\s*'+num+'\\s*\\)\\s*$'):new RegExp('^\\s*(Figure|Fig\\.?)\\s*'+num+'\\b','i');
 const cap=segs.find(s=>re.test(s.s)&&(kind!=='eq'||s.x1>w*.35));if(!cap)return null;
 const twoCol=segs.filter(s=>s.x1-s.x0<w*.5&&s.s.length>40).length>segs.filter(s=>s.s.length>40).length*.4;
 const span=cap.x1-cap.x0>w*.55||(cap.x0<w*.42&&cap.x1>w*.58);
 let x0=0,x1=w;
 if(twoCol&&!span){if((cap.x0+cap.x1)/2<w/2){x0=0;x1=w/2}else{x0=w/2;x1=w}}
 const inCol=s=>{const c=(s.x0+s.x1)/2;return (c>x0&&c<x1)||(s.x0<x0+10&&s.x1>x1-10)};const spanning=s=>s.x0<w*.45&&s.x1>w*.55;
 const colW=x1-x0;const prose=s=>s.s.length>colW/w*80;
 let top,bot;
 if(kind==='eq'){top=cap.y-Math.max(28,cap.h*2.8);bot=cap.y+Math.max(16,cap.h*1.8)}
 else if(kind==='figure'){
  const above=segs.filter(s=>(inCol(s)||spanning(s))&&s.y<cap.y-cap.h&&s.y>cap.y-h*.8);
  let t=null;for(let i=above.length-1;i>=0;i--){if(prose(above[i])||(twoCol&&!span&&spanning(above[i]))){t=above[i];break}}
  top=t?t.y+3:Math.max(h*.04,cap.y-h*.55);
  const below=segs.filter(s=>inCol(s)&&s.y>=cap.y);let last=cap;for(const s of below.slice(1,6)){if(s.y-last.y<last.h*1.9)last=s;else break}
  bot=last.y+4;
 }else{
  top=cap.y-cap.h-4;const below=segs.filter(s=>inCol(s)&&s.y>cap.y);let end=null,seenBody=false;
  for(const s of below){const digits=(s.s.match(/\d/g)||[]).length/Math.max(1,s.s.length);if(seenBody&&prose(s)&&digits<.08&&/[a-z]{3,}\s+[a-z]{3,}\s+[a-z]{3,}/.test(s.s)){end=s;break}if(s.y-cap.y>cap.h*2.5)seenBody=true}
  bot=end?end.y-end.h-3:Math.min(h,cap.y+h*.45);bot=Math.min(bot,cap.y+h*.62);
 }
 top=Math.max(0,top);bot=Math.min(h,bot);if(bot-top<20)return null;
 return {x0:Math.max(0,x0+2),x1:Math.min(w,x1-2),top,bot};
}
async function snapshot(nodeId,kind,id,page){
 const P=S.pdf[nodeId];if(!P||!page)return null;const p=P.pages[page-1];if(!p)return null;
 const num=(String(id).match(/(\d+)/)||[])[1];
 let box=num?cropBox(p,kind,num):null;const full=!box;
 if(!box)box={x0:0,x1:p.w,top:0,bot:p.h};
 const c=await pageCanvas(P,page,2);if(!c)return null;
 const k=c.width/p.w;const cw=Math.round((box.x1-box.x0)*k),ch=Math.round((box.bot-box.top)*k);
 const o=document.createElement('canvas');o.width=cw;o.height=ch;o.getContext('2d').drawImage(c,box.x0*k,box.top*k,cw,ch,0,0,cw,ch);
 return {src:o.toDataURL('image/jpeg',.88),full,fullSrc:()=>c.toDataURL('image/jpeg',.8)};
}
function snapEl(nodeId,kind,id,page){
 const wrap=h('div','snap');const ph=h('div','note','Loading the original…');ph.style.padding='10px';wrap.append(ph,h('div','snapcap',' '));
 snapshot(nodeId,kind,id,page).then(r=>{
  if(!r){wrap.remove();return}
  const img=h('img');img.alt=(id||'')+' as printed on page '+page;img.src=r.src;ph.replaceWith(img);
  const cap=wrap.querySelector('.snapcap');cap.textContent='';cap.append(h('span',null,(r.full?'Page ':'As printed · page ')+page));
  if(!r.full){const b=h('button',null,'Show full page');b.type='button';let on=false;b.onclick=()=>{on=!on;img.src=on?r.fullSrc():r.src;b.textContent=on?'Show crop':'Show full page'};cap.append(b)}
 }).catch(()=>wrap.remove());
 return wrap;
}
async function ensurePdf(node){
 if(S.pdf[node.id]||!node.arxiv||S.loading.has(node.id))return;S.loading.add(node.id);
 try{const f=await fetchArxivPdf(node.arxiv);const P=await openPdf(f);S.pdf[node.id]=P;S.src[node.id]=pdfText(P);if(S.cur===node.id){const y=window.scrollY;renderNode();window.scrollTo(0,y)}}catch(e){}
 S.loading.delete(node.id);
}

/* ---------- reading flows ---------- */
const prog=$('#progress');
function steps(list){prog.textContent='';const ol=h('ol');list.forEach(t=>ol.appendChild(h('li',null,t)));const live=h('p','note');prog.append(ol,live);
 const f=i=>{[...ol.children].forEach((li,j)=>{li.className=j<i?'done':j===i?'now':''});const li=ol.children[i];if(li&&!li.querySelector('.spin'))li.prepend(h('span','spin'))};f.live=t=>{live.textContent=t};return f}
function fail(e){prog.textContent='';prog.appendChild(h('p','err',errText(e)))}
const done=()=>{prog.textContent=''};
function linkInfo(link){const parent=link&&link.parent?S.nodes[link.parent]:null;return {parent:parent?parent.id:null,via:link&&link.via||null,depth:parent?(parent.depth||0)+1:0,from:parent?parent.bd.title:''}}
const writing=st=>t=>st.live('Claude is writing… '+Math.round(t.length/100)/10+'k characters');

async function readArxiv(id,link){
 const exist=Object.values(S.nodes).find(n=>n.arxiv&&n.arxiv.replace(/v\d+$/,'')===id.replace(/v\d+$/,'')&&n.fidelity!=='sample');
 if(exist){show(exist.id);return}
 setTab('reader');const st=steps(['Fetching the PDF from arXiv','Handing it to Claude, which reads every page as an image','Building your breakdown']);
 const nodeId='ax-'+safeId(id);
 try{
  st(0);let file=null;
  try{file=await fetchArxivPdf(id);const P=await openPdf(file).catch(()=>null);if(P){S.pdf[nodeId]=P;S.src[nodeId]=pdfText(P)}}catch(e){if(hard(e))throw e}
  st(1);let fileId=null;
  if(file){try{fileId=await uploadFile(file)}catch(e){if(hard(e))throw e}}
  const doc=fileId?{type:'document',source:{type:'file',file_id:fileId},cache_control:{type:'ephemeral'}}:{type:'document',source:{type:'url',url:'https://arxiv.org/pdf/'+id},cache_control:{type:'ephemeral'}};
  st(2);const L=linkInfo(link);
  const {bd,fidelity}=await makeBreakdown({doc,text:S.src[nodeId],via:L.via?{from:L.from,term:L.via}:null,onText:writing(st)});
  const node={id:nodeId,kind:'paper',arxiv:id,fileId,fidelity,bd,parent:L.parent,via:L.via,depth:L.depth,ts:Date.now()};
  S.nodes[node.id]=node;done();show(node.id);saveNode(node);
 }catch(e){fail(e)}
}
async function readPdfFile(file,link){
 setTab('reader');const st=steps(['Opening the PDF','Handing it to Claude, which reads every page as an image','Building your breakdown']);
 try{
  if(file.size>32*1024*1024)throw {message:'PDFs must be under 32 MB.'};
  st(0);const P=await openPdf(file).catch(()=>null);
  const arx=P?parseArxiv((P.pages[0]?.text.slice(0,4000).match(/arXiv:\s*\S+/i)||[''])[0]):null;
  const id=arx?'ax-'+safeId(arx):'pdf-'+safeId(file.name.replace(/\.pdf$/i,'')).slice(0,60)+'-'+file.size;
  if(P){S.pdf[id]=P;S.src[id]=pdfText(P)}
  const prev=S.nodes[id];
  if(prev&&prev.fidelity==='pdf'&&!link){done();show(id);return}
  st(1);const fileId=await uploadFile(file);
  st(2);const L=link?linkInfo(link):prev?{parent:prev.parent,via:prev.via,depth:prev.depth||0,from:prev.parent?S.nodes[prev.parent]?.bd?.title:''}:linkInfo(null);
  const {bd,fidelity}=await makeBreakdown({doc:{type:'document',source:{type:'file',file_id:fileId},cache_control:{type:'ephemeral'}},text:S.src[id],via:L.via?{from:L.from,term:L.via}:null,onText:writing(st)});
  const node={id,kind:'paper',arxiv:arx||'',fileId,fidelity,bd,parent:L.parent,via:L.via,depth:L.depth,ts:Date.now()};
  S.nodes[id]=node;done();show(id);saveNode(node);
 }catch(e){fail(e)}
}
async function readText(text){
 setTab('reader');const st=steps(['Building your breakdown from the pasted text']);
 try{st(0);const id='txt-'+Date.now();S.src[id]=text;const {bd}=await makeBreakdown({text,onText:writing(st)});
  const node={id,kind:'paper',arxiv:'',fidelity:'text',bd,parent:null,via:null,depth:0,ts:Date.now()};S.nodes[id]=node;done();show(id);saveNode(node)}catch(e){fail(e)}
}
async function searchTopic(q){
 setTab('reader');const st=steps(['Searching arXiv and Semantic Scholar','Picking good papers to start with']);
 try{st(0);const ps=await searchPapers(q);if(!ps.length)throw {message:'Nothing came up for that search. Try different words, or paste an arXiv link.'};
  st(1);let picks=null;
  try{const j=await askJSON(`A newcomer searched for "${q}". From these search results, pick up to 5 papers that are good places to start, most foundational or clearest first. Use only papers in the list and copy arXiv ids exactly; skip papers without an arXiv id.\nReturn JSON {"papers":[{"title":"","authors":"","year":"","arxiv":"","why":"one sentence on why to start here"}]}\n\nRESULTS:\n${listText(ps)}`,{quick:true});picks=(j.papers||[]).filter(p=>p&&p.title)}catch(e){if(hard(e)&&e.code!=='cap')throw e}
  prog.textContent='';prog.appendChild(h('p',null,'Papers to start with:'));
  (picks&&picks.length?picks:ps.filter(p=>p.arxiv).slice(0,6)).forEach(p=>prog.appendChild(candEl(p,null)));
 }catch(e){fail(e)}
}

/* ---------- rendering a node ---------- */
const art=$('#paper');
function sec(label,heading){const s=h('section');s.appendChild(h('h3',null,label));if(heading)s.appendChild(h('h4',null,heading));art.appendChild(s);return s}
function badge(node){
 const f=node.fidelity;
 if(f==='pdf')return h('span','badge exact','Claude read the PDF pages as images: figures, tables and equations seen as printed');
 if(f==='sample')return h('span','badge','Example breakdown. Paste a link above to read your own.');
 if(f==='concept')return h('span','badge text','Concept note written by Claude from general knowledge. Check it against a source.');
 return h('span','badge text','Read from extracted text: equations and tables were rebuilt where marked');
}
function renderNode(){
 const node=S.nodes[S.cur];art.textContent='';if(!node)return;buildTermRe(node);const b=node.bd||{};
 if(node.kind==='paper'&&node.arxiv&&node.fidelity!=='sample'&&!S.pdf[node.id])ensurePdf(node);
 const k=h('p','kicker');
 if(node.arxiv){k.append('arXiv:'+node.arxiv+' · ');k.append(link(absUrl(node.arxiv),'abstract'));k.append(' · ');k.append(link('https://arxiv.org/pdf/'+node.arxiv,'PDF'));k.append(' · ')}
 k.append('Level '+(node.depth||0)+' of your trail');art.appendChild(k);
 art.appendChild(R('h2','title',b.title||'Untitled'));
 art.appendChild(h('p','authors',[b.authors,b.year,b.field].filter(Boolean).join(' · ')));
 const bs=h('div');bs.appendChild(badge(node));
 if(node.fidelity==='text'&&node.kind==='paper'){const up=h('label','btn small','Upload the PDF for exact figures');up.htmlFor='pdfIn';up.style.display='inline-flex';up.style.alignItems='center';bs.appendChild(up)}
 art.appendChild(bs);
 if(b.bridge){const br=h('div','bridge');br.appendChild(h('b',null,node.via?'How this explains "'+node.via+'"':'How this connects'));br.appendChild(R('div',null,b.bridge));art.appendChild(br)}
 if(b.tldr)art.appendChild(R('p','tldr',b.tldr));
 if(node.kind==='concept'){renderConcept(node);return}
 if(b.question||b.hypothesis){const s=sec('The question','What they set out to find');if(b.question)s.appendChild(R('p',null,b.question));if(b.hypothesis){const p=h('p');p.appendChild(h('b',null,'Hypothesis: '));rich(p,b.hypothesis);s.appendChild(p)}}
 if(b.background?.length){const s=sec('Background','What you need to know first');const ul=h('ul');b.background.forEach(x=>ul.appendChild(R('li',null,x)));s.appendChild(ul)}
 if(b.design?.length){const s=sec('Design rationale','Why the experiments look like this');const g=h('div','cards');b.design.forEach(d=>{const c=h('div','card');c.appendChild(h('span','lab','Choice'));c.appendChild(R('div',null,d.choice));c.appendChild(h('span','lab','Why: what it tests or rules out'));c.appendChild(R('div',null,d.why));if(d.instead_of){c.appendChild(h('span','lab','Instead of'));c.appendChild(R('div',null,d.instead_of))}g.appendChild(c)});s.appendChild(g)}
 if(b.protocol?.length){const s=sec('Protocol','What they literally did');const ol=h('ol','protocol');b.protocol.forEach(p=>{const li=h('li');const d=h('div');d.appendChild(h('b',null,p.label||''));rich(d,p.what);li.appendChild(d);ol.appendChild(li)});s.appendChild(ol)}
 if(b.equations?.length){const s=sec('Key equations','The maths behind the method');const g=h('div','cards');b.equations.forEach(e=>g.appendChild(eqCard(node,e)));s.appendChild(g)}
 if(b.visuals?.length){const s=sec('Figures and tables','What each one shows and how to read it');const g=h('div','cards');b.visuals.forEach(v=>g.appendChild(visCard(node,v)));s.appendChild(g);
  if(!S.pdf[node.id]&&node.fidelity!=='sample')s.appendChild(h('p','note',node.arxiv?(S.loading.has(node.id)?'Loading the original figures from arXiv…':'The original figures could not be loaded from arXiv right now.'):'Upload the same PDF again to see the original figures on this device.'))}
 if(b.results?.length){const s=sec('Results','What they found');const ul=h('ul');b.results.forEach(x=>ul.appendChild(R('li',null,x)));s.appendChild(ul)}
 if(b.limits?.length){const s=sec('Limits','What this does not show');const ul=h('ul');b.limits.forEach(x=>ul.appendChild(R('li',null,x)));s.appendChild(ul)}
 glossaryAndAsk(node);
}
function eqCard(node,e){
 const c=h('div','card eq');c.appendChild(h('span','lab',(e.id||'Equation')+(e.page?' · page '+e.page:'')));
 if(e.reconstructed)c.appendChild(h('span','badge text','Rebuilt from extracted text'));
 if(e.latex)c.appendChild(mathNode(e.latex,true));
 if(S.pdf[node.id]&&e.page)c.appendChild(snapEl(node.id,'eq',e.id,e.page));
 if(e.says)c.appendChild(R('p',null,e.says));
 if(e.symbols?.length){const t=h('table','sym');e.symbols.forEach(s=>{const tr=h('tr');const a=h('td');a.appendChild(mathNode(s.sym,false));tr.appendChild(a);tr.appendChild(R('td',null,s.meaning));t.appendChild(tr)});c.appendChild(t)}
 return c;
}
function visCard(node,v){
 const c=h('div','card');c.appendChild(h('span','lab',(v.id||'')+(v.page?' · page '+v.page:'')));
 if(v.caption)c.appendChild(R('p',null,v.caption)).style.fontWeight='600';
 if(S.pdf[node.id]&&v.page)c.appendChild(snapEl(node.id,v.kind==='table'?'table':'figure',v.id,v.page));
 if(v.table&&v.table.columns&&v.table.rows&&v.table.rows.length){
  if(v.reconstructed)c.appendChild(h('span','badge text','Rebuilt from extracted text: check against the original'));
  const wrap=h('div','scroll');const t=h('table','data');const tr=h('tr');v.table.columns.forEach(x=>tr.appendChild(rich(h('th'),x,true)));const th=h('thead');th.appendChild(tr);t.appendChild(th);const tb=h('tbody');
  v.table.rows.forEach(r=>{const row=h('tr');(r||[]).forEach(x=>{const td=rich(h('td'),x,true);if(/^[\s\d.,±%+\-–−()×eE]+$/.test(String(x))&&/\d/.test(String(x)))td.className='num';row.appendChild(td)});tb.appendChild(row)});t.appendChild(tb);wrap.appendChild(t);c.appendChild(wrap);
  c.appendChild(h('p','note','Table re-typed by Claude'+(S.pdf[node.id]?'; the original is shown above.':'.')));
 }
 if(v.shows){c.appendChild(h('span','lab','What it shows'));c.appendChild(R('div',null,v.shows))}
 if(v.how_to_read){c.appendChild(h('span','lab','How to read it'));c.appendChild(R('div',null,v.how_to_read))}
 if(v.why){c.appendChild(h('span','lab','Why it matters'));c.appendChild(R('div',null,v.why))}
 return c;
}
function renderConcept(node){
 const b=node.bd;
 if(b.eli5){const s=sec('Like you\'re five','The idea in one picture');s.appendChild(R('p',null,b.eli5))}
 if(b.how?.length){const s=sec('How it works','Step by step');const ol=h('ol','protocol');b.how.forEach(x=>{const li=h('li');li.appendChild(R('div',null,x));ol.appendChild(li)});s.appendChild(ol)}
 if(b.equation&&b.equation.latex){const s=sec('The maths');s.appendChild(eqCard(node,b.equation))}
 if(b.example){const s=sec('Worked example');s.appendChild(R('p',null,b.example))}
 if(b.why_used){const s=sec('Why researchers use it');s.appendChild(R('p',null,b.why_used))}
 if(b.origin_note){const s=sec('Where it comes from');s.appendChild(R('p',null,b.origin_note))}
 glossaryAndAsk(node);
}
function glossaryAndAsk(node){
 const b=node.bd;
 if(b.terms?.length){const s=sec('Glossary','Every term to tap');const ch=h('div','chips');b.terms.forEach(t=>{const x=h('button','term',t.term);x.type='button';x.dataset.term=t.term;ch.appendChild(x)});s.appendChild(ch)}
 const s=sec('Ask','Ask this paper anything');const f=h('form','ask');const inp=h('input');inp.placeholder='e.g. Why did they pick this baseline?';inp.setAttribute('aria-label','Question about this paper');const btn=h('button','btn','Ask');btn.type='submit';f.append(inp,btn);const out=h('div','answer');s.append(f,out);
 f.onsubmit=async ev=>{ev.preventDefault();const q=inp.value.trim();if(!q)return;out.textContent='Thinking…';btn.disabled=true;
  try{const doc=docBlock(node);const ctx=!doc&&S.src[node.id]?'\n\nPAPER TEXT:\n'+clip(S.src[node.id],60000):'';
   const prompt=`You are a research mentor answering a newcomer's question about the paper "${b.title}". Answer in 80-200 words of plain text, no markdown headings. Write maths as LaTeX between $...$. If the answer is not in the paper, say so.\n\nBREAKDOWN SO FAR:\n${JSON.stringify(b).slice(0,20000)}${ctx}\n\nQUESTION: ${q}`;
   const content=doc?[doc,{type:'text',text:prompt}]:[{type:'text',text:prompt}];
   const r=await claude({content,max:1500,onText:t=>{out.textContent=t}});out.textContent='';rich(out,r.text)}catch(e){out.textContent=errText(e)}
  btn.disabled=false};
}

/* ---------- crumbs, trail, notebook ---------- */
function pathTo(id){const p=[];let n=S.nodes[id];const seen=new Set();while(n&&!seen.has(n.id)){seen.add(n.id);p.unshift(n);n=n.parent?S.nodes[n.parent]:null}return p}
function renderCrumbs(){
 const c=$('#crumbs');c.textContent='';const p=pathTo(S.cur);if(p.length<2)return;
 p.forEach((n,i)=>{if(i){c.append('›');if(n.via)c.appendChild(h('em',null,n.via));c.append('›')}const b=h('button',null,shortT(n.bd?.title,34));b.type='button';b.onclick=()=>show(n.id);if(n.id===S.cur)b.style.fontWeight='600';c.appendChild(b)});
}
function renderTree(){
 const t=$('#tree');t.textContent='';const all=Object.values(S.nodes).filter(n=>n.fidelity!=='sample'||Object.values(S.nodes).some(c=>c.parent===n.id)||S.cur===n.id);
 const kids=id=>all.filter(n=>n.parent===id).sort((a,b)=>a.ts-b.ts);
 const roots=all.filter(n=>!n.parent||!S.nodes[n.parent]).sort((a,b)=>b.ts-a.ts);
 if(!roots.length){t.appendChild(h('p','empty','Nothing yet. Read a paper and dive into a term to start a trail.'));return}
 const mk=list=>{const ul=h('ul');list.forEach(n=>{const li=h('li');const b=rich(h('button',n.id===S.cur?'cur':''),n.bd?.title||n.id,true);b.type='button';b.onclick=()=>show(n.id);li.appendChild(b);li.appendChild(h('small',null,[n.via?'via "'+n.via+'"':'',n.kind==='concept'?'concept note':'paper','level '+(n.depth||0)].filter(Boolean).join(' · ')));const k=kids(n.id);if(k.length)li.appendChild(mk(k));ul.appendChild(li)});return ul};
 t.appendChild(mk(roots));
}
function renderNotebook(){
 const q=termKey($('#nbSearch').value);const g=$('#nbTerms');g.textContent='';S.termRe=null;
 const terms=Object.values(S.terms).filter(t=>!q||termKey(t.term).includes(q)||termKey(t.eli5).includes(q)).sort((a,b)=>b.ts-a.ts);
 if(!terms.length)g.appendChild(h('p','empty',Object.keys(S.terms).length?'No terms match.':'Terms you open are saved here automatically.'));
 terms.forEach(t=>{const c=h('div','card');c.appendChild(rich(h('h5'),t.term,true));c.appendChild(rich(h('div','explain'),t.eli5,true));if(t.paperTitle&&S.nodes[t.paperId]){const b=h('button','btn small','From: '+shortT(t.paperTitle,40));b.type='button';b.style.marginTop='10px';b.onclick=()=>show(t.paperId);c.appendChild(b)}g.appendChild(c)});
 const pg=$('#nbPapers');pg.textContent='';
 const papers=Object.values(S.nodes).filter(n=>n.fidelity!=='sample').sort((a,b)=>b.ts-a.ts);
 if(!papers.length)pg.appendChild(h('p','empty','Papers you read are saved here.'));
 papers.forEach(n=>{const c=h('div','card');c.appendChild(rich(h('h5'),n.bd?.title||n.id,true));c.appendChild(rich(h('p','note'),n.bd?.tldr||'',true));const b=h('button','btn small','Open');b.type='button';b.onclick=()=>show(n.id);c.appendChild(b);pg.appendChild(c)});
 $('#nbSync').textContent='Saved in this browser. Use Export to move your notebook to another device.';
 if(S.cur)buildTermRe(S.nodes[S.cur]);
}
$('#nbSearch').oninput=renderNotebook;
$('#nbCopy').onclick=async()=>{
 const md=['# Paper Lens notebook','','## Terms',...Object.values(S.terms).sort((a,b)=>a.term.localeCompare(b.term)).map(t=>`- **${t.term}**: ${t.eli5}${t.origin&&t.origin.title?` _(origin: ${t.origin.title}${t.origin.year?', '+t.origin.year:''}${t.origin.arxiv?', arXiv:'+t.origin.arxiv:''})_`:''}${t.paperTitle?` (from: ${t.paperTitle})`:''}`),'','## Papers',...Object.values(S.nodes).filter(n=>n.fidelity!=='sample').map(n=>`- ${n.bd?.title||n.id}${n.arxiv?' (arXiv:'+n.arxiv+')':''}${n.via?' via "'+n.via+'"':''}: ${n.bd?.tldr||''}`)].join('\n');
 copyOut(md,$('#nbCopy'),'Copy as Markdown');
};
$('#nbExport').onclick=()=>copyOut(JSON.stringify({v:1,papers:LS.get('papers',{}),terms:LS.get('terms',{})}),$('#nbExport'),'Export');
$('#nbImport').onclick=()=>{const box=$('#nbImportBox');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('textarea').focus()};
$('#nbImportGo').onclick=()=>{try{const j=JSON.parse($('#nbImportBox textarea').value);if(!j||!j.papers)throw 0;LS.set('papers',{...LS.get('papers',{}),...j.papers});LS.set('terms',{...LS.get('terms',{}),...(j.terms||{})});loadLab();$('#nbImportBox').hidden=true;renderNotebook()}catch(e){$('#nbImportBox textarea').value='';$('#nbImportBox textarea').placeholder='That did not look like a Paper Lens export. Paste the whole thing.'}};
async function copyOut(text,btn,label){
 try{await navigator.clipboard.writeText(text);btn.textContent='Copied'}catch(e){const ta=h('textarea');ta.value=text;ta.style.cssText='width:100%;min-height:160px;margin-top:10px';btn.parentNode.after(ta);ta.select();btn.textContent='Select and copy below'}
 setTimeout(()=>{btn.textContent=label},2500);
}

/* ---------- margin note (term sheet) ---------- */
const margin=$('#margin'),sheet=$('#sheet'),scrim=$('#scrim');
function openSheet(){margin.classList.add('open');scrim.classList.add('open')}
function closeSheet(){margin.classList.remove('open');scrim.classList.remove('open')}
$('#closeSheet').onclick=closeSheet;scrim.onclick=closeSheet;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
document.addEventListener('click',e=>{const t=e.target.closest('.term');if(t&&t.dataset.term){e.preventDefault();openTerm(t.dataset.term)}});

async function openTerm(surface){
 const node=S.nodes[S.cur];let t=findTerm(surface);
 S.level='eli5';openSheet();
 if(!t){sheet.textContent='';sheet.appendChild(h('h3',null,surface));const p=h('p','note');p.append(h('span','spin'),'Looking it up in the context of this paper…');sheet.appendChild(p);
  try{t=await defineNew(surface,node)}catch(e){sheet.appendChild(h('p','err',errText(e)));return}}
 renderSheet(t);saveTerm(t,node);
}
async function defineNew(surface,node){
 const src=S.src[node.id]||'';const i=src.toLowerCase().indexOf(surface.toLowerCase());
 const ctx=i>=0?src.slice(Math.max(0,i-1800),i+1800):JSON.stringify(node.bd).slice(0,8000);
 const j=await askJSON(`A newcomer reading "${node.bd.title}" selected the words "${surface}". Explain them as used in this paper.\nReturn JSON {"term":"the cleaned-up term","eli5":"1-2 sentences for a 5-year-old with one everyday analogy","meaning":"precise meaning in this paper, one sentence","origin":{"title":"paper that introduced or defined it, or empty","authors":"","year":"","arxiv":"arXiv id only if sure, else empty","basis":"cited in this paper|from memory"}}\nWrite maths as LaTeX between $...$.\n\nCONTEXT:\n${ctx}`,{quick:true});
 const t={term:j.term||surface,eli5:j.eli5||'',meaning:j.meaning||'',origin:j.origin||null};
 if(node.bd.terms&&!node.bd.terms.some(x=>termKey(x.term)===termKey(t.term))){node.bd.terms.push(t);const y=window.scrollY;renderNode();window.scrollTo(0,y);if(node.fidelity!=='sample')saveNode(node)}
 return t;
}
function renderSheet(t){
 const node=S.nodes[S.cur];sheet.textContent='';
 $('#sheetFrom').textContent='Margin note · '+shortT(node?.bd?.title||'',36);
 sheet.appendChild(rich(h('h3'),t.term,true));
 const seg=h('div','seg');const out=h('div','explain');
 [['eli5','Like I\'m 5'],['student','Student'],['expert','Expert']].forEach(([k,l])=>{const b=h('button',null,l);b.type='button';b.setAttribute('aria-pressed',String(S.level===k));b.onclick=()=>{S.level=k;[...seg.children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));level(t,k,out)};seg.appendChild(b)});
 sheet.append(seg,out);level(t,'eli5',out);
 const again=h('button','btn small','Explain it another way');again.type='button';again.style.marginTop='8px';again.onclick=()=>{delete S.cache[termKey(t.term)+'|more'];level(t,'more',out)};sheet.appendChild(again);
 if(t.meaning){const m=h('div','meaning');m.appendChild(h('b',null,'In this paper: '));rich(m,t.meaning);sheet.appendChild(m)}
 const o=h('div','origin');o.appendChild(h('h5',null,'Where this idea comes from'));sheet.appendChild(o);
 const og=t.origin;
 if(og&&og.title)o.appendChild(candEl({title:og.title,authors:og.authors,year:og.year,arxiv:og.arxiv,why:og.basis==='cited in this paper'?'The source this paper cites.':'Suggested from Claude\'s knowledge. Check it.'},t));
 else o.appendChild(h('p','note','No single source paper is recorded for this term.'));
 const find=h('button','btn small','Find source papers');find.type='button';const res=h('div');o.append(find,res);
 find.onclick=()=>findOrigins(t,res,find);
 const concept=h('button','btn small','Open as a concept note');concept.type='button';concept.style.margin='8px 0 0 0';concept.onclick=()=>diveConcept(t);o.appendChild(concept);
}
async function level(t,lv,out){
 const k=termKey(t.term)+'|'+lv;out.textContent='';
 if(lv==='eli5'&&t.eli5){rich(out,t.eli5);return}
 if(S.cache[k]){rich(out,S.cache[k]);return}
 out.textContent='Thinking…';const node=S.nodes[S.cur];
 try{const r=await claude({quick:true,max:700,content:`Explain the term "${t.term}" as it is used in the paper "${node.bd.title}" (${node.bd.tldr||''}).\nMeaning in this paper: ${t.meaning||'unknown'}\nAudience: ${LEVELS[lv]}.\nRules: 70-170 words of plain text. No headings, no bullet points. Write any maths as LaTeX between $...$. Start straight with the explanation.`,onText:x=>{out.textContent=x}});
  S.cache[k]=r.text;out.textContent='';rich(out,r.text)}catch(e){out.textContent=errText(e)}
}
function candEl(p,t){
 const c=h('div','cand');c.appendChild(rich(h('b'),p.title||'',true));
 const meta=[p.authors,p.year,p.cites!=null&&p.cites!==''?p.cites+' citations':''].filter(Boolean).join(' · ');if(meta)c.appendChild(h('div','note',meta));
 if(p.why)c.appendChild(rich(h('div','note'),p.why,true));
 const row=h('div','row');const id=parseArxiv(p.arxiv||'');
 if(id){const d=h('button','btn small dive','Dive in →');d.type='button';d.onclick=()=>dive(id,t,row);row.appendChild(d);row.appendChild(link(absUrl(id),'arXiv:'+id))}
 else if(t){const d=h('button','btn small','Explain as a concept note');d.type='button';d.onclick=()=>diveConcept(t,p);row.appendChild(d)}
 c.appendChild(row);return c;
}
function depthOk(row,go){
 const node=S.nodes[S.cur];const next=t=>(node?.depth||0)+1;
 if(!node||next()<=S.maxDepth)return go();
 const w=h('div','note');w.style.width='100%';w.append('That would be level '+next()+', past your limit of '+S.maxDepth+'. ');const b=h('button','btn small','Go anyway');b.type='button';b.onclick=()=>{w.remove();go()};w.appendChild(b);row.appendChild(w);
}
function dive(id,t,row){
 if(!t){readArxiv(id,null);return}
 depthOk(row,()=>{closeSheet();readArxiv(id,{parent:S.cur,via:t.term})});
}
async function findOrigins(t,res,btn){
 btn.disabled=true;res.textContent='';const p=h('p','note');p.append(h('span','spin'),'Searching arXiv and Semantic Scholar…');res.appendChild(p);const node=S.nodes[S.cur];
 try{let ps=[];try{ps=await searchPapers(t.term)}catch(e){if(e.code==='network')throw e}
  let j;
  if(ps.length){j=await askJSON(`A newcomer wants the paper that introduced or best explains "${t.term}" as used in "${node.bd.title}" (meaning: ${t.meaning||'unknown'}). From these search results pick up to 4 papers: the original source first if present, then the clearest explanations. Use only papers in the list and copy arXiv ids exactly (empty if none).\nReturn JSON {"papers":[{"title":"","authors":"","year":"","arxiv":"","why":"one sentence: original source, or why it explains it well"}]}\n\nRESULTS:\n${listText(ps)}`,{quick:true})}
  else{j=await askJSON(`From your own knowledge, list up to 4 papers that introduced or best explain "${t.term}" (${t.meaning||''}). Give arXiv ids only if you are certain.\nReturn JSON {"papers":[{"title":"","authors":"","year":"","arxiv":"","why":""}]}`,{quick:true});j.memory=true}
  res.textContent='';if(j.memory)res.appendChild(h('p','note','Search found nothing, so these come from Claude\'s memory. Check them.'));
  const list=(j.papers||[]).filter(x=>x&&x.title);if(!list.length)res.appendChild(h('p','note','Nothing clear came up.'));
  list.forEach(x=>{const hit=ps.find(q=>q.arxiv&&x.arxiv&&q.arxiv===x.arxiv);if(hit)x.cites=hit.cites;res.appendChild(candEl(x,t))});
 }catch(e){res.textContent='';res.appendChild(h('p','err',errText(e)))}
 btn.disabled=false;
}
async function diveConcept(t,src){
 const parent=S.nodes[S.cur];const row=sheet.querySelector('.origin')||sheet;
 depthOk(row,async()=>{closeSheet();setTab('reader');const st=steps(['Writing a concept note on "'+t.term+'"']);st(0);
  try{const title=String(t.term).replace(/"/g,'');const ptitle=String(parent.bd.title||'').replace(/"/g,'');
   const bd=await askJSON(`Write a concept note that teaches "${title}" to a newcomer who met it in the paper "${ptitle}". ${src&&src.title?'It is associated with "'+String(src.title).replace(/"/g,'')+'" ('+(src.year||'')+').':''}\nReturn JSON {"title":"${title}","tldr":"one plain sentence","bridge":"2 sentences connecting it back to ${ptitle}","eli5":"short paragraph with one everyday analogy","how":["3-6 steps of how it works"],"equation":{"id":"","latex":"core formula with no $ delimiters, or empty","says":"","symbols":[{"sym":"","meaning":""}]},"example":"a tiny worked example with numbers","why_used":"why researchers use it","origin_note":"who introduced it and when, if known; say if unsure","terms":[{"term":"surface form used in your text","eli5":"","meaning":"","origin":{"title":"","authors":"","year":"","arxiv":"","basis":"from memory"}}]}\nInclude 5-10 terms. Write maths as LaTeX between $...$.`,{max:5000,onText:writing(st)});
   const id='concept-'+safeId(termKey(t.term)).slice(0,60)+'-'+Date.now().toString(36);
   const node={id,kind:'concept',fidelity:'concept',bd,arxiv:'',parent:parent.id,via:t.term,depth:(parent.depth||0)+1,ts:Date.now()};
   S.nodes[id]=node;done();show(id);saveNode(node)}catch(e){fail(e)}});
}

/* ---------- selection → explain ---------- */
const pill=$('#selPill');let selTimer=null,selText='';
document.addEventListener('selectionchange',()=>{clearTimeout(selTimer);selTimer=setTimeout(()=>{
 const s=document.getSelection();const txt=s?String(s).trim().replace(/\s+/g,' '):'';
 const inside=s&&s.rangeCount&&(art.contains(s.anchorNode)||sheet.contains(s.anchorNode));
 if(inside&&txt.length>1&&txt.length<=80){selText=txt;pill.textContent='Explain “'+shortT(txt,40)+'”';pill.style.display='block'}else pill.style.display='none';
},220)});
pill.onclick=()=>{pill.style.display='none';const t=selText;try{document.getSelection().removeAllRanges()}catch(e){}openTerm(t)};

/* ---------- navigation ---------- */
function setTab(t){document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));['reader','trail','notebook'].forEach(v=>{$('#v-'+v).hidden=v!==t});if(t==='trail')renderTree();if(t==='notebook')renderNotebook();if(t!=='reader')closeSheet()}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function show(id){if(!S.nodes[id])return;S.cur=id;LS.set('last',id);setTab('reader');renderCrumbs();renderNode();closeSheet();
 sheet.textContent='';const e=h('div','empty');e.appendChild(h('h3',null,'Margin notes'));e.appendChild(h('p',null,'Tap a highlighted term, or select any words and tap Explain.'));sheet.appendChild(e);
 const top=$('#crumbs').getBoundingClientRect().top+window.scrollY-10;if(window.scrollY>top)window.scrollTo({top,behavior:'smooth'})}
$('#depthSel').value=String(S.maxDepth);$('#depthSel').onchange=e=>{S.maxDepth=+e.target.value;LS.set('depth',S.maxDepth)};

$('#go').onsubmit=e=>{e.preventDefault();const v=$('#q').value.trim();if(!v)return;const id=parseArxiv(v);if(id)readArxiv(id,null);else searchTopic(v)};
$('#pdfIn').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;const cur=S.nodes[S.cur];
 const link=cur&&cur.kind==='paper'&&cur.fidelity==='text'&&cur.parent?{parent:cur.parent,via:cur.via}:null;readPdfFile(f,link)};
$('#pasteGo').onclick=()=>{const t=$('#pasteText').value.trim();if(t.length<300){$('#pasteText').placeholder='Paste more of the paper (at least a few paragraphs)';return}readText(t)};

function renderStatus(){
 const s=$('#status');s.textContent='';const c=S.cfg;
 const chip=(cls,txt)=>{const sp=h('span',cls);sp.appendChild(h('i'));sp.append(txt);s.appendChild(sp)};
 if(!c){chip('','Connecting…');return}
 chip(c.hasKey?'on':'warn',c.hasKey?'Claude ready':'No Claude API key set on the server yet');
 if(c.limitsOn&&c.usage.today!=null)chip(c.usage.today>=c.caps.daily?'warn':'on',c.usage.today+' of '+c.caps.daily+' requests used today');
 else if(!c.limitsOn)chip('warn','Daily cap is off: add the LIMITS KV binding');
 chip('','Notebook saved in this browser');
}
function renderSettings(){
 const c=S.cfg;const box=$('#settings');box.textContent='';if(!c)return;
 const mk=(label,key)=>{const l=h('label');l.append(label+' ');const sel=h('select');c.models.forEach(m=>{const o=h('option',null,m.label||m.id);o.value=m.id;sel.appendChild(o)});sel.value=S.models[key];sel.onchange=()=>{S.models[key]=sel.value;LS.set('model_'+key,sel.value)};l.appendChild(sel);box.appendChild(l)};
 mk('Reading model','read');mk('Quick notes model','quick');
}

/* ---------- boot ---------- */
loadLab();
const last=LS.get('last',null);
show(last&&S.nodes[last]?last:SAMPLE.id);renderStatus();
(async()=>{
 try{const r=await fetch('/api/config');S.cfg=await r.json();
  const ok=id=>S.cfg.models.some(m=>m.id===id);
  const lr=LS.get('model_read',null),lq=LS.get('model_quick',null);
  S.models.read=ok(lr)?lr:S.cfg.defaults.read;S.models.quick=ok(lq)?lq:S.cfg.defaults.quick;
 }catch(e){S.cfg=null;$('#status').textContent='Could not reach the Paper Lens server.'}
 renderStatus();renderSettings();
})();
}
