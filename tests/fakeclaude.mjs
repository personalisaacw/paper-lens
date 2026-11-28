#!/usr/bin/env node
// Stand-in for `claude -p --input-format stream-json --output-format stream-json ...`, mimicking its event shapes.
import fs from 'node:fs';
import os from 'node:os';
const LOG=process.env.FAKE_LOG_DIR||os.tmpdir();
const args=process.argv.slice(2);
if(args.includes('--version')){console.log('2.1.332 (Claude Code)');process.exit(0)}
fs.appendFileSync(LOG+'/args.log',JSON.stringify(args)+'\n');
let input='';process.stdin.on('data',d=>input+=d);process.stdin.on('end',async()=>{
 const msg=JSON.parse(input.trim().split('\n')[0]);const content=msg.message.content;const text=content.filter(c=>c.type==='text').map(c=>c.text).join('');const imgs=content.filter(c=>c.type==='image').length;
 fs.appendFileSync(LOG+'/prompts.log',JSON.stringify({len:text.length,imgs,head:text.slice(0,80)})+'\n');
 const out=o=>process.stdout.write(JSON.stringify(o)+'\n');
 out({type:'system',subtype:'init',tools:[],mcp_servers:[]});
 if(process.env.FAKE_FAIL){out({type:'assistant',message:{model:'<synthetic>',content:[{type:'text',text:'Not logged in · Please run /login'}]}});out({type:'result',subtype:'success',is_error:true,result:'Not logged in · Please run /login'});return}
 let reply;
 if(text.includes('Return JSON in exactly this shape')||text.includes('expert research mentor')){
  const regs=[...text.matchAll(/^(p\d+[fte]\d+) · page (\d+) · ([^·]+)·[^\n]*?(?:caption: "([^"]*)")?$/gm)].map(x=>({id:x[1],page:+x[2],kind:x[3].trim(),cap:x[4]||''}));
  const figs=regs.filter(r=>!/equation/.test(r.kind)),eqs=regs.filter(r=>/equation/.test(r.kind));
  reply=JSON.stringify({title:'Sparse Feature Circuits',authors:'A. Author',year:'2026',tldr:'A test paper about $x$.',question:'Does it work?',hypothesis:'Yes.',background:['Some background about dictionaries.'],design:[{choice:'Use a baseline',why:'controls',instead_of:''}],protocol:[{label:'Data',what:'10k examples'}],equations:eqs.map((e,i)=>({id:'Eq. '+(i+1),page:e.page,region:e.id,latex:'x',says:'s',symbols:[]})),visuals:figs.map((f,i)=>({id:(f.cap.match(/^(Figure|Table)\s*\d+/)||['Figure '+(i+1)])[0],kind:/table/.test(f.kind)?'table':'figure',page:f.page,region:f.id,rank:i+1,caption:f.cap,shows:'from text',how_to_read:'',why:'w'})),results:['r'],limits:['l'],terms:[{term:'dictionaries',eli5:'Like a box of labelled crayons.',meaning:'m',origin:{title:'',authors:'',year:'',arxiv:'',basis:''}}]});
 }else if(imgs){const keys=[...text.matchAll(/key (V\d+)/g)].map(m=>m[1]);const ek=[...text.matchAll(/^\s+(E\d+) = /gm)].map(m=>m[1]);reply=JSON.stringify({visuals:keys.map(k=>({key:k,shows:'SEEN '+k+' with '+imgs+' images',how_to_read:'axes',why:'claim'})),equations:ek.map(k=>({key:k,latex:'\\alpha_{'+k+'}',says:'seen'}))});}
 else reply='ANSWER: '+text.slice(-60).replace(/\n/g,' ');
 for(let i=0;i<reply.length;i+=25){out({type:'stream_event',event:{type:'content_block_delta',index:0,delta:{type:'text_delta',text:reply.slice(i,i+25)}}});await new Promise(r=>setTimeout(r,5))}
 out({type:'assistant',message:{model:'claude-sonnet-5-5',content:[{type:'text',text:reply}]}});
 out({type:'result',subtype:'success',is_error:false,result:reply,stop_reason:'end_turn'});
});
