import {normalizeClipboard} from './clipboard.js';
import {colorTools} from './color-tools.js';
import {Editor} from '@tiptap/core';
import {closeHistory} from '@tiptap/pm/history';
import StarterKit from '@tiptap/starter-kit';
import {TableKit} from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import {TextStyle} from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';

const DocumentImage=Image.extend({addAttributes(){return {...this.parent?.(),ocrId:{default:null,parseHTML:el=>el.getAttribute('data-ocr-id'),renderHTML:attrs=>attrs.ocrId?{'data-ocr-id':attrs.ocrId}:{}}};}});
export function mount({element,content,onUpdate,onSave}){
 const host=document.createElement('div');host.className='doc-workspace';element.replaceWith(host);
 host.innerHTML='<div class="doc-format" role="toolbar" aria-label="文档格式"></div><div class="doc-layout"><aside class="doc-outline"><small>文档目录</small><nav></nav></aside><div class="doc-paper"><div class="doc-content"></div></div></div><div class="doc-bubble" role="toolbar" aria-label="选中文字格式" hidden></div><div class="doc-handle" hidden><button type="button" aria-label="插入区块">＋</button><button type="button" aria-label="区块操作">⋮⋮</button></div><div class="doc-menu" role="dialog" aria-label="插入内容" hidden><input placeholder="搜索区块…" aria-label="搜索区块"><div role="listbox"></div></div>';
 const bar=host.querySelector('.doc-format'),bubble=host.querySelector('.doc-bubble'),menu=host.querySelector('.doc-menu'),search=menu.querySelector('input'),list=menu.querySelector('[role=listbox]'),handle=host.querySelector('.doc-handle');let slashRange=null,hoverPos=null,menuItems=[],active=0,editor;
 const button=(label,title,action,parent=bar)=>{const b=document.createElement('button');b.type='button';b.innerHTML=label;b.title=title;b.setAttribute('aria-label',title);b.onmousedown=e=>e.preventDefault();b.onclick=action;parent.append(b);return b;};
 const run=fn=>{editor.view.dispatch(closeHistory(editor.state.tr));fn(editor.chain().focus()).run();editor.view.focus();closeMenu();};
 const select=document.createElement('select');select.setAttribute('aria-label','段落样式');for(const [value,text] of [['p','正文'],['1','标题 1'],['2','标题 2'],['3','标题 3']])select.add(new Option(text,value));select.onchange=()=>run(c=>select.value==='p'?c.setParagraph():c.toggleHeading({level:+select.value}));bar.append(select);
 const commands=[['<b>B</b>','加粗 · Ctrl+B',c=>c.toggleBold(),'bold'],['<i>I</i>','斜体 · Ctrl+I',c=>c.toggleItalic(),'italic'],['<u>U</u>','下划线 · Ctrl+U',c=>c.toggleUnderline(),'underline'],['<s>S</s>','删除线',c=>c.toggleStrike(),'strike'],['&lt;/&gt;','行内代码',c=>c.toggleCode(),'code']];
 const states=[];for(const [label,title,fn,mark]of commands)for(const parent of [bar,bubble])states.push([button(label,title,()=>run(fn),parent),mark]);
 const imagePicker=document.createElement('input');
 imagePicker.type='file';imagePicker.accept='image/gif,image/png,image/jpeg,image/webp';imagePicker.hidden=true;
 imagePicker.onchange=()=>{const file=imagePicker.files[0];imagePicker.value='';if(file)void pasteImage(file);};
 host.append(imagePicker);
 button('图片','插入图片或 GIF',()=>imagePicker.click());
 button('↶','撤销 · Ctrl+Z',()=>run(c=>c.undo()));button('↷','重做 · Ctrl+Y',()=>run(c=>c.redo()));
 button('• ≡','无序列表',()=>run(c=>c.toggleBulletList()));button('1. ≡','有序列表',()=>run(c=>c.toggleOrderedList()));button('❝','引用',()=>run(c=>c.toggleBlockquote()));
 for(const [label,value]of [['≡','left'],['≡','center'],['≡','right']])button(label,'对齐：'+({left:'左对齐',center:'居中',right:'右对齐'}[value]),()=>run(c=>c.setTextAlign(value)));
 const destroyColors=colorTools(()=>editor,[bar,bubble],run);
 const dialog=(title,fields,apply)=>{const d=document.createElement('dialog');d.className='doc-dialog';const f=document.createElement('form');f.method='dialog';const h=document.createElement('h3');h.textContent=title;f.append(h);const inputs=fields.map(([name,label,value])=>{const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.name=name;i.value=value||'';i.required=true;l.append(i);f.append(l);return i;});const error=document.createElement('p');error.setAttribute('role','alert');f.append(error);const cancel=document.createElement('button');cancel.textContent='取消';cancel.type='button';cancel.onclick=()=>d.close();const ok=document.createElement('button');ok.textContent='确定';ok.type='submit';f.append(cancel,ok);f.onsubmit=e=>{e.preventDefault();try{apply(Object.fromEntries(inputs.map(i=>[i.name,i.value])));d.close();}catch(err){error.textContent=err.message;}};d.append(f);document.body.append(d);d.onclose=()=>{d.remove();editor.commands.focus();};d.showModal();};
 const urlValid=u=>{if(!/^https?:\/\//i.test(u))throw Error('请输入以 https:// 或 http:// 开头的地址');return u;};
 const link=()=>dialog('插入链接',[['url','链接地址',editor.getAttributes('link').href||'https://']],v=>run(c=>c.extendMarkRange('link').setLink({href:urlValid(v.url)})));
 button('↗','插入链接',link);button('↗','插入链接',link,bubble);
 const image=()=>dialog('插入图片',[['url','图片地址','https://'],['alt','图片说明','图片']],v=>run(c=>c.setImage({src:urlValid(v.url),alt:v.alt})));
 button('▧','插入图片',image);button('▦','插入表格',()=>run(c=>c.insertTable({rows:3,cols:3,withHeaderRow:true})));
 const tableActions=document.createElement('span');tableActions.className='doc-table-actions';tableActions.hidden=true;bar.append(tableActions);for(const [label,fn]of [['增加行',c=>c.addRowAfter()],['增加列',c=>c.addColumnAfter()],['删行',c=>c.deleteRow()],['删列',c=>c.deleteColumn()],['合并',c=>c.mergeCells()],['拆分',c=>c.splitCell()],['删除表格',c=>c.deleteTable()]])button(label,label,()=>run(fn),tableActions);
 const options=[['正文','文本 paragraph',c=>c.setParagraph()],['标题 1','h1 heading',c=>c.setHeading({level:1})],['标题 2','h2 heading',c=>c.setHeading({level:2})],['标题 3','h3 heading',c=>c.setHeading({level:3})],['无序列表','bullet list',c=>c.toggleBulletList()],['有序列表','number list',c=>c.toggleOrderedList()],['引用','quote',c=>c.toggleBlockquote()],['代码块','code',c=>c.toggleCodeBlock()],['分割线','divider',c=>c.setHorizontalRule()],['表格','table',c=>c.insertTable({rows:3,cols:3,withHeaderRow:true})],['图片','image',null]];
 function closeMenu(){menu.hidden=true;slashRange=null;}
 function choose(i){const opt=menuItems[i];if(!opt)return;if(slashRange)editor.commands.deleteRange(slashRange);closeMenu();if(opt[2])run(opt[2]);else image();}
 function paintMenu(){active=0;menuItems=options.filter(o=>(o[0]+o[1]).toLowerCase().includes(search.value.toLowerCase()));list.replaceChildren();menuItems.forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.textContent=o[0];b.onclick=()=>choose(i);list.append(b);});highlight();}
 function highlight(){[...list.children].forEach((b,i)=>{b.setAttribute('aria-selected',String(i===active));if(i===active)b.scrollIntoView({block:'nearest'});});}
 function openMenu(x,y,range=null){slashRange=range;search.hidden=false;menu.hidden=false;menu.style.left=Math.max(8,Math.min(innerWidth-285,x))+'px';menu.style.top=Math.max(8,Math.min(innerHeight-390,y))+'px';search.value='';paintMenu();search.focus();}
 search.oninput=paintMenu;search.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();active=(active+(e.key==='ArrowDown'?1:-1)+menuItems.length)%Math.max(1,menuItems.length);highlight();}if(e.key==='Enter'){e.preventDefault();choose(active);}if(e.key==='Escape'){closeMenu();editor.commands.focus();}};
 const update=()=>{if(!editor)return;states.forEach(([b,mark])=>b.setAttribute('aria-pressed',String(editor.isActive(mark))));select.value=editor.isActive('heading')?String(editor.getAttributes('heading').level):'p';tableActions.hidden=!editor.isActive('table');const {from,to}=editor.state.selection;const selected=from!==to&&!editor.isActive('image');bubble.hidden=!selected;if(selected){const r=editor.view.coordsAtPos(from);bubble.style.left=Math.max(8,Math.min(innerWidth-280,r.left))+'px';bubble.style.top=Math.max(8,r.top-48)+'px';}const nav=host.querySelector('.doc-outline nav');nav.replaceChildren();editor.state.doc.descendants((n,pos)=>{if(n.type.name==='heading'){const b=document.createElement('button');b.textContent=n.textContent||'未命名标题';b.style.paddingLeft=(n.attrs.level-1)*12+'px';b.onclick=()=>editor.chain().focus().setTextSelection(pos+1).scrollIntoView().run();nav.append(b);}});};
 editor=new Editor({element:host.querySelector('.doc-content'),extensions:[StarterKit.configure({link:{openOnClick:false}}),TableKit.configure({table:{resizable:true}}),DocumentImage.configure({allowBase64:true}),TextStyle,Color,Highlight.configure({multicolor:true}),TextAlign.configure({types:['heading','paragraph']}),Placeholder.configure({placeholder:'输入文字，或按 / 插入内容'})],content,onUpdate:()=>{update();onUpdate(editor.getHTML());},onSelectionUpdate:update,editorProps:{transformPastedHTML:normalizeClipboard,attributes:{'aria-label':'CMF文档正文',spellcheck:'false'},handlePaste(view,e){const files=[...(e.clipboardData?.files||[])].filter(f=>/^image\/(png|jpeg|webp|gif)$/.test(f.type));const html=e.clipboardData?.getData('text/html')||'';
 if(html){
  const t=document.createElement('template');t.innerHTML=html;
  const imgs=[...t.content.querySelectorAll('img')];
  if(imgs.some(img=>!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(img.getAttribute('src')||'')))
   imageState.textContent='粘贴内容含外部图片，飞书授权图片可能失效，请核对并补传原图。';
  if(t.content.textContent.trim()||imgs.length>1)return false;
 }
 if(!files.length)return false;e.preventDefault();for(const f of files)void pasteImage(f);return true;},handleKeyDown(view,e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();onSave();return true;}return false;}}});
 const imageState=document.createElement('p');imageState.className='doc-image-state';imageState.setAttribute('role','status');host.querySelector('.doc-paper').append(imageState);

 const paper=host.querySelector('.doc-paper');
 paper.addEventListener('dragover',e=>{
  if(!e.dataTransfer?.types.includes('Files'))return;
  e.preventDefault();e.dataTransfer.dropEffect='copy';
 },true);
 paper.addEventListener('drop',async e=>{
  const files=Array.from(e.dataTransfer?.files||[]);
  if(!files.length)return;
  e.preventDefault();e.stopPropagation();
  const view=editor.view,rect=view.dom.getBoundingClientRect();
  const point=view.posAtCoords({left:Math.max(rect.left+1,Math.min(e.clientX,rect.right-1)),top:e.clientY});
  editor.commands.setTextSelection(point?.pos??(e.clientY<rect.top?1:editor.state.doc.content.size));
  for(const file of files)await pasteImage(file);
 },true);
 async function pasteImage(file){try{
 const gif=file.type==='image/gif'||/\.gif$/i.test(file.name);
 if(gif){
  if(file.size>16*1024*1024)throw Error('GIF 超过 16 MB，请压缩后再插入');
  if(!/^GIF8[79]a$/.test(await file.slice(0,6).text()))throw Error('GIF 文件格式无效');
  if(file.type!=='image/gif')file=file.slice(0,file.size,'image/gif');
 }else if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('请拖入 GIF、PNG、JPEG 或 WebP 图片');
 else if(file.size>8*1024*1024)throw Error('图片超过 8 MB，请压缩后再插入');
 const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});if(editor.isDestroyed)return;editor.chain().focus().setImage({src,alt:file.type==='image/gif'?'GIF 动画':'粘贴的截图',ocrId:crypto.randomUUID()}).run();imageState.textContent=file.type==='image/gif'?'GIF 已插入':'截图已插入，可右键选择“识别文字”';}catch(e){imageState.textContent=e.message||'图片粘贴失败';}}
 const imageMenu=document.createElement('div');imageMenu.className='doc-menu doc-image-menu';imageMenu.hidden=true;const ocrButton=document.createElement('button');ocrButton.textContent='识别文字';const deleteImage=document.createElement('button');deleteImage.textContent='删除图片';imageMenu.append(ocrButton,deleteImage);host.append(imageMenu);let imageId,recognizing=false;
 const findImage=()=>{let result;editor.state.doc.descendants((node,pos)=>{if(node.type.name==='image'&&node.attrs.ocrId===imageId)result={node,pos};});return result;};
 host.querySelector('.doc-content').addEventListener('contextmenu',e=>{const img=e.target.closest('img');if(!img)return;e.preventDefault();let pos;editor.state.doc.descendants((n,p)=>{if(n.type.name==='image'&&editor.view.nodeDOM(p)===img)pos=p;});if(pos==null)return;editor.commands.setNodeSelection(pos);imageId=editor.state.doc.nodeAt(pos).attrs.ocrId||crypto.randomUUID();editor.commands.updateAttributes('image',{ocrId:imageId});ocrButton.hidden=/^data:image\/gif;/i.test(e.target.getAttribute('src')||'');imageMenu.hidden=false;imageMenu.style.left=Math.max(8,Math.min(innerWidth-285,e.clientX))+'px';imageMenu.style.top=Math.max(8,Math.min(innerHeight-120,e.clientY))+'px';});
 deleteImage.onclick=()=>{const target=findImage();if(target)editor.commands.deleteRange({from:target.pos,to:target.pos+target.node.nodeSize});imageMenu.hidden=true;};
 ocrButton.onclick=async()=>{if(recognizing)return;const target=findImage();if(!target)return;const id=imageId;recognizing=true;imageMenu.hidden=true;imageState.textContent='正在识别图片文字…';try{let image=target.node.attrs.src;if(!image.startsWith('data:')){const r=await fetch(image);const blob=await r.blob();if(!r.ok)throw Error('图片暂不可读取，请将截图直接粘贴后重试');image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});}const session=await fetch('/api/admin/session').then(r=>r.json());const r=await fetch('/api/admin/cmf/ocr',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':session.token},body:JSON.stringify({image}),signal:AbortSignal.timeout(65000)});const result=await r.json();if(!r.ok||!result.text?.trim())throw Error(result.error||'未识别到文字');if(editor.isDestroyed)return;imageId=id;const current=findImage();if(!current){imageState.textContent='图片已被删除，未插入识别结果';return;}const text=result.content?.length?result.content:result.text.split(/\r?\n/).filter(t=>t.trim()).map(text=>({type:'paragraph',content:[{type:'text',text}]}));editor.view.dispatch(closeHistory(editor.state.tr));editor.chain().focus().insertContentAt({from:current.pos,to:current.pos+current.node.nodeSize},text).run();imageState.textContent='文字已填入，原图已删除；请核对识别结果（Ctrl+Z可恢复原图）';}catch(e){imageState.textContent='识别未完成，原图片已保留：'+e.message;}finally{recognizing=false;}};
 function dismissImageMenu(e){if(!imageMenu.contains(e.target))imageMenu.hidden=true;}document.addEventListener('mousedown',dismissImageMenu);
 editor.on('update',({transaction})=>{if(!transaction.docChanged||editor.view.composing)return;const {from,empty}=editor.state.selection;if(!empty)return;const text=editor.state.doc.textBetween(Math.max(0,from-1),from);if(text==='/'&&editor.state.selection.$from.parent.textBetween(0,editor.state.selection.$from.parentOffset)==='/'){const r=editor.view.coordsAtPos(from);openMenu(r.left,r.bottom+5,{from:from-1,to:from});}});
 host.querySelector('.doc-content').addEventListener('mousemove',e=>{const block=e.target.closest('.tiptap > *');if(!block)return;const r=block.getBoundingClientRect();hoverPos=editor.view.posAtDOM(block,0);handle.hidden=false;handle.style.left=Math.max(2,r.left-62)+'px';handle.style.top=r.top+'px';});
 handle.children[0].onclick=()=>{if(hoverPos!=null){const $p=editor.state.doc.resolve(hoverPos),node=editor.state.doc.child($p.index(0)),after=$p.before(1)+node.nodeSize;editor.commands.insertContentAt(after,{type:'paragraph'});editor.commands.setTextSelection(after+1);const r=handle.getBoundingClientRect();openMenu(r.left,r.bottom);}};
 handle.children[1].onclick=()=>{if(hoverPos==null)return;editor.commands.setTextSelection(hoverPos);const r=handle.getBoundingClientRect();menu.hidden=false;menu.style.left=r.left+'px';menu.style.top=r.bottom+'px';search.hidden=true;list.replaceChildren();for(const [label,fn]of [['向上移动',()=>move(-1)],['向下移动',()=>move(1)],['复制区块',()=>{const $p=editor.state.doc.resolve(hoverPos),i=$p.index(0),n=editor.state.doc.child(i);editor.commands.insertContentAt($p.before(1)+n.nodeSize,n.toJSON());}],['删除区块',()=>{const $p=editor.state.doc.resolve(hoverPos),node=editor.state.doc.child($p.index(0)),from=$p.before(1);editor.commands.deleteRange({from,to:from+node.nodeSize});}]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();closeMenu();search.hidden=false;};list.append(b);}};
 function move(delta){const $p=editor.state.doc.resolve(hoverPos),index=$p.index(0),target=index+delta,doc=editor.state.doc;if(target<0||target>=doc.childCount)return;const nodes=[];doc.forEach(n=>nodes.push(n.toJSON()));[nodes[index],nodes[target]]=[nodes[target],nodes[index]];editor.commands.setContent({type:'doc',content:nodes});}
 document.addEventListener('mousedown',outside);function outside(e){if(!menu.contains(e.target)&&!handle.contains(e.target)){closeMenu();search.hidden=false;}}
 update();return {editor,host,destroy(){destroyColors();document.removeEventListener('mousedown',outside);document.removeEventListener('mousedown',dismissImageMenu);editor.destroy();host.replaceWith(element);}};
}
