// Paper Lens on your Mac: connects the app to the server on your Mac instead of the claude.ai artifact runtime.
window.PL_HOSTED=true;
(function(){
 const LIMITS={maxPromptBytes:700000,images:{maxCount:8,maxInputBytes:20e6,mediaTypes:['image/jpeg','image/png','image/webp','image/gif']},modelTiers:['quick','default','complex']};
 // Signed out (password changed, "sign out everywhere", or session expired): say so and offer the sign-in page.
 function signedOutBanner(){if(document.getElementById('plSignedOut'))return;const d=document.createElement('div');d.id='plSignedOut';d.setAttribute('role','alert');
  d.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;background:#16181c;color:#f3f1ec;font:14px/1.4 ui-sans-serif,system-ui,sans-serif;padding:11px 14px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;width:max-content;max-width:92vw;box-sizing:border-box';
  d.innerHTML='<span>You\'re signed out of Paper Lens.</span><a href="/login" style="background:#ffe98a;color:#16181c;font-weight:600;padding:6px 11px;border-radius:8px;text-decoration:none;white-space:nowrap;flex-shrink:0">Sign in</a>';
  (document.body||document.documentElement).appendChild(d)}
 const loginExpired=()=>{signedOutBanner();return {code:'session_expired',message:'You\'re signed out. Tap Sign in at the bottom of the screen, then try again.'}};
 window.PL_signedOut=loginExpired;
 async function call(url,opts){
  let r;try{r=await fetch(url,{...opts,redirect:'manual',credentials:'same-origin'})}catch(e){throw {code:'upstream_error',message:'Could not reach your Mac. Check that it is awake and online.'}}
  if(r.type==='opaqueredirect'||r.status===0||r.status===401)throw loginExpired();
  const ct=r.headers.get('content-type')||'';
  if(ct.includes('text/html')&&!url.endsWith('.html'))throw loginExpired();
  if(r.status===403){let j={};try{j=await r.json()}catch(e){}throw {code:'not_granted',message:j.message||'Your Mac refused this request.'}}
  return r;
 }
 const blobToB64=b=>new Promise((ok,bad)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).split(',')[1]);fr.onerror=bad;fr.readAsDataURL(b)});
 async function run(input,opts={}){
  const images=[];for(const b of [].concat(opts.images||[]).slice(0,LIMITS.images.maxCount)){images.push({media_type:/^image\//.test(b.type)?b.type:'image/jpeg',data:await blobToB64(b)})}
  const ctl=new AbortController();if(opts.signal){if(opts.signal.aborted)throw {code:'cancelled',message:'Cancelled'};opts.signal.addEventListener('abort',()=>ctl.abort())}
  let r;try{r=await call('/api/sample',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({input,images,modelTier:opts.modelTier||'default'}),signal:ctl.signal})}
  catch(e){if(ctl.signal.aborted)throw {code:'cancelled',message:'Cancelled'};throw e}
  if(!r.ok){let j={};try{j=await r.json()}catch(e){}throw {code:'upstream_error',message:j.error||j.message||('Your Mac answered with an error ('+r.status+').')}}
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',text='';
  try{for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
   while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);if(!line.trim())continue;let ev;try{ev=JSON.parse(line)}catch(e){continue}
    if(ev.t==='d'){text+=ev.text;if(opts.onText)try{opts.onText({text,delta:ev.text})}catch(e){}}
    else if(ev.t==='done'){const final=ev.text||text;if(final!==text&&opts.onText)try{opts.onText({text:final,delta:final.slice(text.length)})}catch(e){}return {text:final,truncated:!!ev.truncated}}
    else if(ev.t==='err')throw {code:ev.code||'upstream_error',message:ev.message||'Claude did not answer.',reason:ev.reason,text:text||undefined}}}}
  catch(e){if(ctl.signal.aborted)throw {code:'cancelled',message:'Cancelled',text};if(e&&e.code)throw e;throw {code:'upstream_error',message:'The connection to your Mac dropped.',text}}
  if(!text)throw {code:'empty_completion',message:'Claude did not answer.'};
  return {text,truncated:false};
 }
 function parseJSONish(t){t=String(t||'').trim();try{return JSON.parse(t)}catch(e){}const f=t.match(/```(?:json)?\s*([\s\S]*?)```/);if(f){try{return JSON.parse(f[1])}catch(e){}}
  const a=Math.min(...['{','['].map(c=>{const i=t.indexOf(c);return i<0?1e12:i})),z=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));if(a<z){try{return JSON.parse(t.slice(a,z+1))}catch(e){}}throw new Error('no json')}
 const sample=async(input,opts={})=>{const r=await run(input,opts);return {text:r.text,truncated:r.truncated,modelTierApplied:opts.modelTier||'default'}};
 sample.json=async(input,opts={})=>{const note='\n\nReply with only the JSON value: no prose, no code fences.';
  const inp=typeof input==='string'?input+note:input.map((t,i,a)=>i===a.length-1?{...t,content:t.content+note}:t);
  const r=await run(inp,opts);if(r.truncated)throw {code:'invalid_json',message:'The answer was cut short.',text:r.text};
  try{return parseJSONish(r.text)}catch(e){throw {code:'invalid_json',message:'The answer was not valid JSON.',text:r.text}}};
 sample.limits=async()=>LIMITS;
 // Notebook storage: JSON files on your Mac, with the same calls the app uses on claude.ai.
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const docRef=p=>({path:p,id:p.split('/').pop(),
  async get(){const r=await call('/api/db/get?path='+encodeURIComponent(p));const j=await r.json();return {id:p.split('/').pop(),exists:!!j.exists,data:()=>clone(j.data),metadata:{fromCache:false,hasPendingWrites:false}}},
  async set(data){const r=await call('/api/db/set?path='+encodeURIComponent(p),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({data})});await r.text().catch(()=>'');if(!r.ok)throw {code:r.status===413?'invalid_argument':'unavailable',message:'Your Mac could not save this.'}},
  async update(data){const cur=await this.get();if(!cur.exists)throw {code:'invalid_argument',message:'No such document'};await this.set({...cur.data(),...data})},
  async delete(){const r=await call('/api/db/delete?path='+encodeURIComponent(p),{method:'DELETE'});await r.text().catch(()=>'')}, // always read replies: unread ones stay "loading" and hold connections
  collection:c=>collRef(p+'/'+c)});
 const collRef=p=>({path:p,doc:id=>docRef(p+'/'+(id||Math.random().toString(36).slice(2))),
  async get(){const r=await call('/api/db/list?path='+encodeURIComponent(p));const j=await r.json();const docs=(j.docs||[]).map(d=>({id:d.id,exists:true,data:()=>clone(d.data),metadata:{fromCache:false,hasPendingWrites:false}}));return {docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:false,hasPendingWrites:false}}},
  async add(data){const d=docRef(p+'/'+Math.random().toString(36).slice(2));await d.set(data);return d}});
 const db={doc:docRef,collection:collRef};
 const user={id:async()=>'me',can:async()=>true,canEdit:async()=>true,isOwner:async()=>true};
 const downloads={async save({filename,data}){const blob=data instanceof Blob?data:new Blob([data]);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return {status:'saved'}}};
 // Paper search runs on your Mac (Semantic Scholar + arXiv) in place of the alphaXiv connector.
 const listText=ps=>ps.map((p,i)=>`${i+1}. ${p.title} (${p.year||'?'}) · ${p.authors}${p.arxiv?' · arXiv:'+p.arxiv:''}${p.cites!=null?' · '+p.cites+' citations':''}`).join('\n');
 const mcp={
  async listTools(){return {servers:[{server:'alphaXiv',authStatus:'connected',tools:[{name:'discover_papers',description:''}]}]}},
  async describeTool(){throw {code:'bad_request',message:'no schema'}},
  async callTool(server,tool,input){
   if(tool==='discover_papers'||/search|retrieval/.test(tool)){const q=(input&&(input.question||input.query||[].concat(input.keywords||[]).join(' ')))||'';
    const r=await call('/api/search?q='+encodeURIComponent(String(q).slice(0,300)));const j=await r.json();const t=listText(j.papers||[]);if(!t)throw {code:'tool_error',message:'No papers found.'};return {content:[{type:'text',text:t}],payload:t}}
   throw {code:'tool_error',message:'Not available on this server.'}}};
 document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#nbSignOut');if(!b)return;b.disabled=true;
  try{await fetch('/api/logout',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:'{}'})}catch(x){}location.replace('/login')});
 const caps={sample,db,user,downloads,mcp};
 window.claude={use:async n=>caps[n]||null};
})();
