const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x??null)).digest('hex');
function createPublisher(root,options={}){
 const file=path.join(root,'.cmf-sync','task.json'),relative=['public/cmf-reference/articles.json','public/cmf-reference/articles.js'];let busy=false,job=null,bootstrapped=false;
 try{job=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const write=()=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(job));fs.renameSync(file+'.tmp',file);};
 const set=(state,progress,message)=>{job={...job,state,progress,message,updatedAt:Date.now()};write();};
 const git=options.git||((args)=>new Promise((resolve,reject)=>{const p=spawn('git',['-c','safe.directory='+root,...args],{cwd:root,windowsHide:true});let text='';p.stdout.on('data',c=>text+=c);p.stderr.on('data',c=>text+=c);p.on('error',reject);const timer=setTimeout(()=>{p.kill();reject(Error('网络操作超时'));},90000);p.on('close',code=>{clearTimeout(timer);code===0?resolve(text.trim()):reject(Error(text.slice(-1200)));});}));
 const online=options.online||(async()=>{let r=await fetch('https://profabx.com/cmf-reference/manifest.json?t='+Date.now(),{signal:AbortSignal.timeout(8000)});if(r.status===404)r=await fetch('https://profabx.com/cmf-reference/articles.json?t='+Date.now(),{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('官网暂不可达');return r.json();});
 const matches=live=>Object.entries(job.expected).every(([k,v])=>live[k]&&(typeof live[k]==='string'?live[k]:hash(live[k]))===v);
 async function run(){if(busy||!job||job.state==='deployed')return;busy=true;try{
  if(job.pushed){set('pushed',85,'已推送，等待官网部署');if(matches(await online()))set('deployed',100,'已保存并同步到各版本');else{job.nextAttempt=Date.now()+3000;write();}return;}
  try{if(!job.fresh&&matches(await online())){set('deployed',100,'已保存并同步到各版本');return;}}catch{}
  job.fresh=false;set('publishing',35,'本地已保存，正在准备同步');if(await git(['branch','--show-current'])!=='main')throw Error('当前不是main分支，请先处理仓库状态');
  if((await git(['diff','--cached','--name-only'])).split('\n').filter(Boolean).some(p=>!relative.includes(p)))throw Error('存在已暂存的其他修改，请先处理后继续');
  await git(['add','--',...relative]);if(await git(['diff','--cached','--name-only']))await git(['commit','-m','Update CMF document '+job.key]);
  set('publishing',60,'正在推送官网');await git(['push','origin','main']);job.pushed=true;job.nextAttempt=Date.now()+2000;set('pushed',85,'已推送，等待官网部署');
 }catch(e){job.nextAttempt=Date.now()+30000;set('waiting',job.pushed?85:35,'同步中断，将自动继续：'+e.message);}finally{busy=false;}}
 function enqueue(key,entry,id){if(busy)throw Error('上一份内容正在推送，请稍候');const expected=job?.state!=='deployed'?job?.expected||{}:{};job={id,key,expected:{...expected,[key]:hash(entry)},fresh:true,state:'pending',progress:20,message:'本地已保存，等待同步',pushed:false,createdAt:Date.now(),nextAttempt:0};write();void run();return job;}
 async function status(){if(!job&&!bootstrapped&&!busy){bootstrapped=true;try{const data=JSON.parse(fs.readFileSync(path.join(root,relative[0]),'utf8'));if(!Object.values(data).some(v=>v.updatedAt))return {state:'idle',progress:0};const live=await online();const pending=Object.entries(data).filter(([k,v])=>v.updatedAt&&hash(v)!==(typeof live[k]==='string'?live[k]:hash(live[k])));if(pending.length){const [key,entry]=pending[0];enqueue(key,entry,'recover-'+Date.now());}}catch{bootstrapped=false;}}
  if(job&&job.state!=='deployed'&&Date.now()>=(job.nextAttempt||0))void run();return job||{state:'idle',progress:0};}
 return {enqueue,status,run,get current(){return job;},get busy(){return busy;}};
}
module.exports={createPublisher,hash};
