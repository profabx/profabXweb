import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../scripts/cmf-content.cjs';
test('CMF preserves GIF bytes without enabling arbitrary data URLs',()=>{
 const src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
 const image=url=>content.validateTree([{tag:'img',src:url}])[0].src;
 assert.equal(image(src),src);
 assert.throws(()=>image(src.replace('gif','svg+xml')));
 assert.throws(()=>image(src+'<'));
});

test('CMF allows GIF over 8 MiB while retaining other image limits',()=>{
 const src='data:image/gif;base64,R0lGODlh'+'A'.repeat(12*1024*1024);
 const read=src=>content.validateTree([{tag:'img',src}])[0].src;
 assert.equal(read(src).length,src.length);
 assert.throws(()=>read(src.replace('gif','png')));
});
