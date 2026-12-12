const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const tags=new Set('p div span strong em b i u s h2 h3 h4 ul ol li blockquote pre code br hr table thead tbody tr td th img a sup sub'.split(' '));
function validateTree(nodes,depth=0,counter={n:0}){if(!Array.isArray(nodes)||depth>30)throw Error('文档结构无效');return nodes.map(n=>{if(++counter.n>20000)throw Error('文档过大');if(typeof n==='string')return n;if(!n||!tags.has(n.tag))throw Error('不支持的正文格式');const out={tag:n.tag,children:validateTree(n.children||[],depth+1,counter)};for(const attr of ['href','src','alt'])if(n[attr]!=null){if(typeof n[attr]!=='string')throw Error('属性无效');if(attr!=='alt'&&!/^(https?:\/\/|\/[^/]|\.\.?\/)/i.test(n[attr]))throw Error('图片或链接地址无效');out[attr]=n[attr];}return out;});}
function createCmfHandler(root,token){let busy=false,status={state:'idle'};
 const canonical=fs.existsSync('D:/C Pan/github克隆/profabXweb/.git')?'D:/C Pan/github克隆/profabXweb':root;
 const relative='public/cmf-reference/articles.json',file=path.join(canonical,relative);
 return async(req,res,u,origin)=>{const json=(s,v)=>{res.writeHead(s,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(v));};
 try{if(u.pathname==='/api/admin/cmf/status')return json(200,status);
 const data=JSON.parse(fs.readFileSync(file,'utf8')),key=u.searchParams.get('path');if(!Object.hasOwn(data,key))return json(404,{error:'未找到CMF文档'});
 const current=data[key],hash=digest(JSON.stringify(current));if(req.method==='GET')return json(200,{entry:current,hash});
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-admin-token']!==token||req.headers['content-type']!=='application/json')return json(403,{error:'需要本机管理会话'});
 if(busy)return json(409,{error:'上一份文档正在发布，请稍候'});
 let body='';for await(const c of req){body+=c;if(Buffer.byteLength(body)>600000)return json(413,{error:'文档过大'});}const edit=JSON.parse(body);if(edit.hash!==hash)return json(409,{error:'文档已被修改，请取消编辑并重新读取'});
 const blocks=validateTree(edit.blocks);if(!JSON.stringify(blocks).replace(/\W/g,'').length)throw Error('正文不能为空');
 const backup=path.join(canonical,'.cmf-backups');fs.mkdirSync(backup,{recursive:true});fs.writeFileSync(path.join(backup,Date.now()+'.json'),JSON.stringify({key,entry:current}));
 data[key]={...current,blocks,updatedAt:new Date().toISOString()};const contents=JSON.stringify(data),js='window.__cmfArticles='+contents+';\n';
 for(const target of new Set([canonical,root,'D:/PROFABX/web/outputs/ProFabXweb'])){if(!fs.existsSync(target))continue;for(const dir of ['public','dist','dist-admin']){const folder=path.join(target,dir,'cmf-reference');if(!fs.existsSync(folder))continue;fs.writeFileSync(path.join(folder,'articles.json'),contents);fs.writeFileSync(path.join(folder,'articles.js'),js);}}
 busy=true;status={state:'publishing',message:'本地已保存，正在推送官网'};json(200,{saved:true,hash:digest(JSON.stringify(data[key])),entry:data[key]});
 const git=(args)=>new Promise((resolve,reject)=>{const p=spawn('git',['-c','safe.directory='+canonical,...args],{cwd:canonical,windowsHide:true});let text='';p.stdout.on('data',c=>text+=c);p.stderr.on('data',c=>text+=c);p.on('error',reject);p.on('close',code=>code===0?resolve(text.trim()):reject(Error(text.slice(-1500))));});
 (async()=>{try{if((await git(['diff','--cached','--name-only'])).split('\n').filter(Boolean).some(p=>![relative,'public/cmf-reference/articles.js'].includes(p)))throw Error('存在已暂存的其他修改，请先处理后重试发布');await git(['add','--',relative,'public/cmf-reference/articles.js']);await git(['commit','-m','Update CMF document '+key]);await git(['push','origin','main']);status={state:'pushed',message:'已推送，等待官网部署'};for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,5000));const live=await fetch('https://profabx.com/cmf-reference/articles.json?t='+Date.now()).then(r=>r.json()).catch(()=>null);if(live?.[key]&&digest(JSON.stringify(live[key]))===digest(JSON.stringify(data[key]))){status={state:'deployed',message:'已保存并同步到各版本'};return;}}status={state:'pending',message:'本地已保存并推送；官网部署尚未确认，请稍后刷新官网核对'};}catch(e){status={state:'failed',message:'本地已保存，官网同步失败：'+e.message};}finally{busy=false;}})();
 }catch(e){json(422,{error:e.message});}};
}
module.exports={createCmfHandler,validateTree};
