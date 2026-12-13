// One durable outbox, shared by every page of the local management site.
(()=>{if(window.parent!==window||location.hostname!=='127.0.0.1')return;
 const open=new Promise((resolve,reject)=>{const r=indexedDB.open('profabx-sync',1);r.onupgradeneeded=()=>r.result.createObjectStore('outbox',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 async function store(mode,action){const db=await open;return new Promise((resolve,reject)=>{const tx=db.transaction('outbox',mode),r=action(tx.objectStore('outbox'));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
 let running=false,last={state:'idle',progress:0},timer;
 function emit(s){last=s;window.dispatchEvent(new CustomEvent('profabx-sync-status',{detail:s}));}
 async function tick(){if(running)return;running=true;try{const [session,r]=await Promise.all([fetch('/api/admin/session',{signal:AbortSignal.timeout(8000)}).then(r=>r.json()),fetch('/api/admin/cmf/status',{signal:AbortSignal.timeout(20000)})]);const token=session.token;if(!r.ok)throw Error('管理服务连接中断');const status=await r.json(),items=(await store('readonly',s=>s.getAll())).sort((a,b)=>a.createdAt-b.createdAt);emit(status);
  const item=items[0];if(item){if(status.id===item.id){await store('readwrite',s=>s.delete(item.id));window.dispatchEvent(new CustomEvent('profabx-sync-accepted',{detail:{id:item.id,key:item.key}}));return;}
   if(item.conflict){emit({state:'conflict',progress:5,message:item.error||'待同步文档已变更，请回到CMF核对后重新保存'});return;}
   if(['publishing','pending'].includes(status.state))return;emit({state:'uploading',progress:10,message:'正在发送已保存的文档…'});
   const response=await fetch('/api/admin/cmf?path='+encodeURIComponent(item.key),{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':token},body:JSON.stringify({...item.payload,requestId:item.id}),signal:AbortSignal.timeout(30000)});const result=await response.json();if(!response.ok){if(response.status===409&&result.error?.includes('上一份'))return;if([400,409,413,422].includes(response.status)){item.conflict=true;item.error=result.error||'保存内容校验未通过，请回到CMF修改';await store('readwrite',s=>s.put(item));emit({state:'conflict',progress:5,message:result.error});return;}throw Error(result.error||'同步失败');}
   await store('readwrite',s=>s.delete(item.id));window.dispatchEvent(new CustomEvent('profabx-sync-accepted',{detail:{id:item.id,key:item.key,result}}));emit({state:'publishing',progress:20,message:'本地已保存，正在同步官网…'});
  }
 }catch(e){emit({state:'waiting',progress:last.progress||5,message:'连接中断，已保留任务；联网或下次打开管理版时继续同步'});}finally{running=false;}}
 window.profabxSync={async enqueue(key,payload){const id=crypto.randomUUID();const old=await store('readonly',s=>s.getAll());for(const item of old)if(item.key===key){if(!item.conflict)throw Error('上一份内容正在等待传输，请稍后继续保存；当前修改已保留为草稿');await store('readwrite',s=>s.delete(item.id));}await store('readwrite',s=>s.put({id,key,payload,createdAt:Date.now()}));emit({state:'queued',progress:5,message:'待同步内容已保存在本机'});void tick();return id;},get status(){return last;},tick};
 window.addEventListener('online',tick);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void tick();});timer=setInterval(tick,2000);void tick();
})();
