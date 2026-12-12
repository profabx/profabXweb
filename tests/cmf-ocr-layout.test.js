import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {reconstruct}=createRequire(import.meta.url)('../scripts/cmf-ocr-layout.cjs');
const word=(text,x,y,width=20,height=20)=>({text,x,y,width,height});
test('OCR pairs separately returned list numbers with their rows, merges wrapping and preserves numbering',()=>{
 const words=[word('1',10,0,10),word('.',23,13,3,4),word('2',10,90,10),word('.',23,103,3,4),word('4',10,180,10),word('.',23,193,3,4),word('模型准备：',40,0,100),word('第一行',142,0,60),word('继续说明',40,34,80),word('切片处理：',40,90,100),word('打印过程：',40,180,100)];
 const r=reconstruct({words,width:500});assert.equal(r.content[0].type,'orderedList');assert.equal(r.content[0].content.length,2);assert.equal(r.content[1].attrs.start,4);assert.ok(r.text.includes('1. 模型准备：第一行继续说明'));assert.ok(!/^\d+[.．]?$/m.test(r.text));
});
test('OCR joins split acronyms but preserves real English word spacing',()=>{const r=reconstruct({width:500,words:[word('FD',0,0,26),word('M',29,0,15),word('设备',50,0,40),word('Windows',0,80,70),word('11',80,80,20),word('Fusion',0,160,60),word('360',70,160,30)]});assert.equal(r.text,'FDM设备\n\nWindows 11\n\nFusion 360');});
test('OCR removes synthetic Chinese spacing and keeps bullet list wrapping',()=>{const r=reconstruct({width:500,words:[word('材料',40,0,40),word('加热',95,0,40),word('继续说明',40,34,80),word('•',10,0,8,8),word('第二项',40,90,60),word('•',10,90,8,8)]});assert.equal(r.content[0].type,'bulletList');assert.equal(r.content[0].content.length,2);assert.ok(r.text.includes('材料加热继续说明'));});
test('OCR only supplements actual observed markers; it never invents missing numbers',()=>{const r=reconstruct({width:500,words:[word('第一项',40,0,70),word('第二项',40,90,70)],supplementalWords:[word('1',10,0,10),word('.',23,13,3,4),word('3',10,90,10),word('.',23,103,3,4)]});assert.equal(r.content[0].attrs.start,1);assert.equal(r.content[1].attrs.start,3);});

test('unpaired markers are retained rather than silently deleted',()=>{const r=reconstruct({width:500,words:[word('1',10,0,10),word('.',23,13,3,4),word('正文',40,100,40)]});assert.ok(r.text.includes('1.'));assert.ok(r.text.includes('正文'));});
