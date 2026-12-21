const heading='h1,h2,h3,h4,h5,h6'
const marker=/^\s*(\d{1,4})\s*[.．、]\s*$/
function prefix(h,n){
 if(/^\s*\d+\s*[.．、]/.test(h.textContent))return
 const span=document.createElement('span')
 span.style.color='#1456f0'
 span.textContent=n+'.\u00a0'
 h.prepend(span)
}

export function normalizeClipboard(html){
 const t=document.createElement('template')
 t.innerHTML=html
 const root=t.content
 root.querySelectorAll('script,style,iframe,object,embed,base,meta,link').forEach(el=>el.remove())
 for(const el of root.querySelectorAll('*')){
  for(const attr of [...el.attributes])if(/^on/i.test(attr.name)||attr.name==='data-ocr-id')el.removeAttribute(attr.name)
 }
 // A ProseMirror list item must start with a paragraph. Lift numbered
 // headings before parsing so it doesn't create an empty first paragraph.
 for(const ol of [...root.querySelectorAll('ol')].reverse()){
  if(ol.hasAttribute('reversed'))continue
  let n=Number(ol.getAttribute('start')||1),run=null
  if(!ol.querySelector(heading))continue
  for(const li of [...ol.children]){
   if(li.hasAttribute('value'))n=Number(li.getAttribute('value'))
   const h=li.querySelector(heading)
   const before=h&&document.createRange()
   if(h){before.selectNodeContents(li);before.setEndBefore(h)}
   if(h&&h.closest('li')===li&&!before.toString().trim()&&!before.cloneContents().querySelector('img,table,ul,ol')){
    prefix(h,n)
    ol.before(...li.childNodes)
    run=null
   }else{
    if(!run){run=ol.cloneNode(false);run.start=n;ol.before(run)}
    run.append(li)
   }
   n++
  }
  ol.remove()
 }
 for(const h of root.querySelectorAll(heading)){
  let node=h
  while(!node.previousElementSibling&&node.parentElement?.matches('div,section')&&node.parentElement.children.length===1)node=node.parentElement
  const prev=node.previousElementSibling
  if(!prev||prev.querySelector('img,table,hr')||!prev.matches('div,p,span,ol'))continue
  const match=prev.textContent.match(marker)
  const empty=prev.matches('ol')&&prev.children.length===1&&!prev.textContent.trim()
  if(match||empty){prefix(h,match?match[1]:prev.start);prev.remove()}
 }
 for(const el of root.querySelectorAll('[style]')){
  if(el.style.backgroundColor&&el.tagName==='SPAN'&&el.style.backgroundColor!=='transparent'){
   const m=document.createElement('mark')
   m.style.backgroundColor=el.style.backgroundColor
   m.dataset.color=m.style.backgroundColor
   el.style.backgroundColor=''
   el.replaceWith(m);m.append(el)
  }
 }
 return t.innerHTML
}
