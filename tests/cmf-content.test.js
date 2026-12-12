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
