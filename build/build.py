# Builds the Mac-hosted app (mac/public/index.html) from the artifact (artifact/index.html).
# Run after any change to artifact/index.html or build/adapter.js:   python3 build/build.py
# Every rep() must find its text exactly once; if the artifact changes so a patch no longer
# matches, the build stops with MISSING and the text it looked for. Update the patch here.
import re,sys,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(ROOT,'artifact','index.html')).read()
s=src
def rep(a,b,cnt=1):
    global s
    assert a in s,('MISSING',a[:90]); s=s.replace(a,b,cnt)
adapter=open(os.path.join(ROOT,'build','adapter.js')).read()
# adapter runs before the app
rep('<script>\n{','<script>\n'+adapter+'\n</script>\n<script>\n{')
# head: app icon, manifest, home-screen settings; drop artifact-only thumbnail tag
rep('<link rel="artifact-thumbnail" href="thumb-dark.png" media="(prefers-color-scheme: dark)">\n','')
rep('<link rel="artifact-thumbnail" href="thumb.png">','<link rel="manifest" href="/manifest.webmanifest">\n<link rel="apple-touch-icon" href="/icon-180.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Paper Lens">\n<meta name="theme-color" content="#16181c">')
s=re.sub(r'<link rel="icon" href="data:image/svg\+xml,[^"]*">','<link rel="icon" type="image/png" href="/icon-192.png">',s,count=1)
# arXiv link: fetch the PDF through the Mac and read it with figures (two-pass)
rep("async function readArxiv(id,link){\n",
"""async function readArxiv(id,link){
 if(window.PL_HOSTED){const exist=Object.values(S.nodes).find(n=>n.arxiv&&n.arxiv.replace(/v\\d+$/,'')===id.replace(/v\\d+$/,'')&&n.fidelity!=='sample');if(exist){show(exist.id);return}
  setTab('reader');const st=steps(['Fetching the PDF from arXiv through your Mac']);st(0);
  try{const r=await fetch('/api/pdf/'+encodeURIComponent(id),{redirect:'manual',credentials:'same-origin'});if(r.type==='opaqueredirect'||r.status===401)throw window.PL_signedOut();
   if(!r.ok){let j={};try{j=await r.json()}catch(e){}throw {message:j.error||('arXiv did not return the PDF ('+r.status+').')}}
   const b=await r.blob();await readPdfFile(new File([b],id.replace(/\\//g,'_')+'.pdf',{type:'application/pdf'}),link);
   const n=Object.values(S.nodes).find(x=>x.id===S.cur);if(n&&!n.arxiv){n.arxiv=id;saveNode(n);renderNode()}}catch(e){fail(e)}return}
""")
# the Mac stores much larger records than claude.ai's database
# sign-out button next to Back up / Restore
rep('<input id="nbRestoreIn" type="file" accept=".json,application/json" style="position:absolute;width:1px;height:1px;opacity:0">','<input id="nbRestoreIn" type="file" accept=".json,application/json" style="position:absolute;width:1px;height:1px;opacity:0">\n  <button class="btn" id="nbSignOut" type="button" title="Sign this device out of Paper Lens">Sign out</button>')
rep("if(size>250000){localSave","if(size>20000000){localSave")
rep("if(bytes(JSON.stringify(body))>250000){setIssue('too_large');continue}","if(bytes(JSON.stringify(body))>20000000){setIssue('too_large');continue}")
# status wording
rep("S.ax==='on'?'alphaXiv connected'","S.ax==='on'?'Paper search ready'")
rep("chip(S.sample?'on':'warn',S.sample?'Claude ready':'Claude not available in this view');","chip(S.sample?'on':'warn',S.sample?'Claude ready on your Mac':'Claude not available');")
rep("S.db&&S.uid?(np?np+' change'+(np>1?'s':'')+' not synced yet':'Notebook synced to your account')","S.db&&S.uid?(np?np+' change'+(np>1?'s':'')+' not saved to your Mac yet':'Notebook saved on your Mac')")
rep("return what+' saved only on this device because your account couldn\\'t be reached. They\\'ll sync automatically when it can.';","return what+' saved only on this device because your Mac couldn\\'t be reached. They\\'ll save to your Mac automatically when it can.';")
rep("$('#nbSync').textContent=S.db&&S.uid?'Saved to your account, private to you, on every device.':'Saved in this browser only.';","$('#nbSync').textContent=S.db&&S.uid?'Saved on your Mac, available on every device you sign in from.':'Saved in this browser only.';")
open(os.path.join(ROOT,'mac','public','index.html'),'w').write(s)
print('built',len(s))
