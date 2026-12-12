import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {validateTree}=createRequire(import.meta.url)('../scripts/cmf-content.cjs');
test('CMF saves formatted text, tables and safe images without executable attributes',()=>{
 const tree=[{tag:'p',onclick:'alert(1)',children:['正文',{tag:'strong',children:['重点']}]},{tag:'img',src:'https://example.com/part.png',alt:'零件',children:[]},{tag:'table',children:[{tag:'tr',children:[{tag:'td',children:['材料']}]}]}];
 const result=validateTree(tree);assert.equal(result[0].onclick,undefined);assert.equal(result[0].children[1].tag,'strong');assert.equal(result[1].src,tree[1].src);assert.equal(result[2].children[0].children[0].children[0],'材料');
});
test('CMF rejects executable markup, dangerous URLs and deeply nested documents',()=>{
 for(const tree of [[{tag:'script',children:[]}],[{tag:'img',src:'javascript:alert(1)'}],[{tag:'a',href:'data:text/html,test'}],[{tag:'iframe',children:[]}]])assert.throws(()=>validateTree(tree));
 let n=['text'];for(let i=0;i<35;i++)n=[{tag:'div',children:n}];assert.throws(()=>validateTree(n));
});
test('document formatting persists headings, colors, highlights and merged table cells',()=>{
 const tree=[{tag:'h1',style:{textAlign:'center'},children:['标题']},{tag:'p',children:[{tag:'span',style:{color:'rgb(51, 112, 255)'},children:['蓝字']},{tag:'mark',style:{backgroundColor:'#fff1b8'},children:['高亮']}]},{tag:'td',colspan:2,rowspan:3,children:['合并']}];
 assert.deepEqual(validateTree(tree),tree);
 for(const style of [{position:'fixed'},{color:'url(https://evil.test)'},{textAlign:'expression(test)'},{backgroundColor:'red;display:none'}])assert.throws(()=>validateTree([{tag:'p',style,children:['x']}]));
 for(const colspan of [-1,0,51,1.5,'2'])assert.throws(()=>validateTree([{tag:'td',colspan,children:[]}]));
});

test('ordered list start survives document persistence',()=>{assert.deepEqual(validateTree([{tag:'ol',start:5,children:[{tag:'li',children:['第五项']}]}])[0].start,5);assert.throws(()=>validateTree([{tag:'ol',start:-1,children:[]}]));});
