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
