// Builds worker.js: one self-contained file (app + Worker) you can deploy or paste into the Cloudflare dashboard.
import fs from 'fs';
const app=fs.readFileSync('src/app.js','utf8').replace('/*__SAMPLE__*/',()=>fs.readFileSync('src/sample.js','utf8'));
const html=fs.readFileSync('src/index.html','utf8').replace('/*__APP__*/',()=>app);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html);
const worker=fs.readFileSync('src/worker.src.js','utf8').replace('"__HTML__"',()=>JSON.stringify(html));
fs.writeFileSync('worker.js',worker);
console.log('worker.js',(worker.length/1024).toFixed(0)+' KB');
