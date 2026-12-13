import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{createPublisher}=require('../scripts/cmf-publisher.cjs'),{decodeImage}=require('../scripts/cmf-ocr.cjs'),{validateTree}=require('../scripts/cmf-content.cjs');
const idle=async p=>{for(let i=0;i<100&&p.busy;i++)await new Promise(r=>setTimeout(r,5));assert.equal(p.busy,false);};
test('deployment verification accepts a compact manifest and new saves can supersede a pending deployment',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'cmf-sync-test-'));let live={};try{const p=createPublisher(root,{git:async a=>a[0]==='branch'?'main':'',online:async()=>live});p.enqueue('/a',{title:'a'},'a');await idle(p);assert.equal(p.current.state,'pushed');p.enqueue('/b',{title:'b'},'b');await idle(p);assert.equal(Object.keys(p.current.expected).length,2);live={...p.current.expected};await p.run();assert.equal(p.current.state,'deployed');}finally{fs.rmSync(root,{recursive:true,force:true});}});
test('interrupted push survives restart, does not repeat commit and verifies deployment',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'cmf-sync-test-'));let pushes=0,commits=0,cached=true,live={};const entry={title:'Test',blocks:[{tag:'p',children:['正文']}]};
 const git=async args=>{if(args[0]==='branch')return 'main';if(args[0]==='diff')return cached?'public/cmf-reference/articles.json':'';if(args[0]==='commit'){commits++;cached=false;}if(args[0]==='push'&&++pushes===1)throw Error('offline');return '';};
 try{const a=createPublisher(root,{git,online:async()=>live});a.enqueue('/test',entry,'request-1');await idle(a);assert.equal(a.current.state,'waiting');assert.equal(commits,1);
 const b=createPublisher(root,{git,online:async()=>live});assert.equal(b.current.id,'request-1');await b.run();assert.equal(b.current.state,'pushed');assert.equal(commits,1);assert.equal(pushes,2);
 const c=createPublisher(root,{git,online:async()=>live});live={'/test':entry};await c.run();assert.equal(c.current.state,'deployed');assert.equal(c.current.progress,100);assert.equal(pushes,2);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('sync never commits unrelated staged work',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'cmf-sync-test-'));let committed=false;try{const p=createPublisher(root,{online:async()=>({}),git:async a=>a[0]==='branch'?'main':a[0]==='diff'?'other.txt':(committed=true,'')});p.enqueue('/x',{title:'x'},'r');await idle(p);assert.equal(p.current.state,'waiting');assert.equal(committed,false);}finally{fs.rmSync(root,{recursive:true,force:true});}});
test('screenshot data is accepted only on image src and OCR validates file signatures',()=>{const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aRZkAAAAASUVORK5CYII=';assert.ok(decodeImage(src).length);assert.equal(validateTree([{tag:'img',src,children:[]}])[0].src,src);assert.throws(()=>validateTree([{tag:'a',href:src,children:[]}]));for(const s of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,aGVsbG8=', 'https://localhost/private'])assert.throws(()=>decodeImage(s));});
