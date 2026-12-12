// Reconstruct reading order from coordinates, never from OCR column order.
const median=values=>{const a=values.filter(Number.isFinite).sort((a,b)=>a-b);return a[Math.floor(a.length/2)]||20;};
function reconstruct(result){
 const valid=w=>w&&typeof w.text==='string'&&w.text.trim()&&['x','y','width','height'].every(k=>Number.isFinite(w[k]))&&w.width>0&&w.height>0;
 let words=(result.words||[]).filter(valid).map(w=>({...w,text:w.text.trim()}));if(!words.length)throw Error('未取得可靠的文字坐标，原图片已保留');
 const h=median(words.filter(w=>/[\p{L}\p{N}]/u.test(w.text)).map(w=>w.height));
 // The enlarged grayscale pass recovers colored list markers. Keep the
 // original pass for body text instead of guessing vocabulary from context.
 const extra=(result.supplementalWords||[]).filter(valid);
 for(const w of extra){if(w.x>(result.width||Infinity)*.13||!/^([0-9]{1,2}|[.．·•●‧])$/.test(w.text))continue;
  if(/^\d+$/.test(w.text)&&!extra.some(p=>/^[.．·]$/.test(p.text)&&Math.abs(p.x-(w.x+w.width))<h&&Math.abs(p.y+p.height-(w.y+w.height))<h*.5))continue;
  if(words.some(p=>Math.abs(p.x-w.x)<h*.6&&Math.abs((p.y+p.height/2)-(w.y+w.height/2))<h*.5))continue;
  words.push({...w,text:w.text.trim()});
 }
 const rows=[];function add(w){let best,dist=Infinity;for(const row of rows){const overlap=Math.min(row.bottom,w.y+w.height)-Math.max(row.top,w.y),d=Math.abs(row.center-w.y-w.height/2);if((overlap>Math.min(row.bottom-row.top,w.height)*.45||d<h*.45)&&d<dist){best=row;dist=d;}}
  if(best){best.words.push(w);if(w.height>h*.45){best.top=Math.min(best.top,w.y);best.bottom=Math.max(best.bottom,w.y+w.height);best.center=(best.top+best.bottom)/2;}}else rows.push({words:[w],top:w.y,bottom:w.y+w.height,center:w.y+w.height/2});}
 words.filter(w=>w.height>=h*.45).sort((a,b)=>a.y+a.height/2-b.y-b.height/2).forEach(add);
 words.filter(w=>w.height<h*.45).sort((a,b)=>a.y-b.y).forEach(add);
 function lineText(ws){let text='',prev;for(const w of ws){const gap=prev?w.x-prev.x-prev.width:0,latin=prev&&/[A-Za-z0-9]$/.test(prev.text)&&/^[A-Za-z0-9]/.test(w.text);if(latin&&gap>h*.27)text+=' ';else if(prev&&gap>h*.6&&!/^[，。！？；：、.,:;!?）)]/.test(w.text)&&!/[（(]$/.test(prev.text))text+=' ';text+=w.text;prev=w;}return text.replace(/[ \t]+([，。！？；：、）])/g,'$1').replace(/([，。！？；：、（])[ \t]+/g,'$1').replace(/([\p{Script=Han}])[ \t]+(?=[\p{Script=Han}A-Za-z0-9])/gu,'$1').replace(/([A-Za-z0-9])[ \t]+(?=[\p{Script=Han}（])/gu,'$1').replace(/([\p{Script=Han}])[ \t]+(?=[(（])/gu,'$1').replace(/\b([A-Z][A-Z0-9]{1,7})[ \t]+(?=[(（])/g,'$1');}
 const lines=rows.sort((a,b)=>a.top-b.top).map(row=>{row.words.sort((a,b)=>a.x-b.x);let ws=row.words,marker=null,start=null;const first=ws[0];
  if(/^\d{1,3}[.．·、]?$/.test(first.text)&&ws.length>1){const hasDot=/[.．·、]$/.test(first.text)||/^[.．·、]$/.test(ws[1].text);if(hasDot){start=parseInt(first.text,10);marker='ordered';ws=ws.slice(/[.．·、]$/.test(first.text)?1:2);}}
  else if(/^[•·●‧]$/.test(first.text)&&ws.length>1){marker='bullet';ws=ws.slice(1);}
  if(!ws.length){ws=row.words;marker=null;start=null;}return {...row,marker,start,x:ws[0]?.x??first.x,right:ws.length?ws[ws.length-1].x+ws[ws.length-1].width:first.x+first.width,text:lineText(ws)};
 }).filter(l=>l.text);
 const paragraphs=[];for(const line of lines){const prev=paragraphs.at(-1),last=prev?.last;const wrap=last&&!line.marker&&line.top-last.top<=h*1.95&&line.top-last.top>h*.6&&Math.abs(line.x-prev.x)<h*1.3;
  if(wrap){const space=/[A-Za-z0-9]$/.test(prev.text)&&/^[A-Za-z0-9]/.test(line.text)?' ':'';prev.text+=space+line.text;prev.last=line;}else paragraphs.push({...line,last:line});
 }
 function inline(text,label=false){const m=label&&text.match(/^([^。！？；：:]{1,24}[：:])(.*)$/);return m?[{type:'text',text:m[1],marks:[{type:'bold'}]},...(m[2]?[{type:'text',text:m[2]}]:[])]:[{type:'text',text}];}
 const content=[];let list=null,lastNumber=null;for(const [index,p] of paragraphs.entries()){const next=paragraphs[index+1];if(p.marker==='ordered'&&p.text.length<=24&&!/[：:。！？]/.test(p.text)&&next&&!next.marker&&next.x<p.x-h*.5){content.push({type:'paragraph',content:[{type:'text',text:p.start+'. '+p.text}]});list=null;lastNumber=null;continue;}const paragraph={type:'paragraph',content:inline(p.text,!!p.marker)};if(p.marker){const type=p.marker==='ordered'?'orderedList':'bulletList';if(!list||list.type!==type||(type==='orderedList'&&p.start!==lastNumber+1)){list={type,...(type==='orderedList'?{attrs:{start:p.start}}:{}),content:[]};content.push(list);}list.content.push({type:'listItem',content:[paragraph]});lastNumber=p.start;}else{list=null;lastNumber=null;content.push(paragraph);}}
 return {text:paragraphs.map(p=>(p.marker==='ordered'?p.start+'. ':p.marker==='bullet'?'• ':'')+p.text).join('\n\n'),content,layoutVersion:1};
}
module.exports={reconstruct};
