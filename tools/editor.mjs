import http from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {render,minutes} from '../src/lib/format.mjs';
import {checkCovers,library} from './covers.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const port=Number(process.env.PACK_PORT || 46167);
const host='127.0.0.1:'+port, origin='http://'+host;
const drafts=path.join(process.env.LOCALAPPDATA || process.env.HOME,'Pick6Pack','Drafts');
fs.mkdirSync(drafts,{recursive:true});
const run=promisify(execFile);
const git=async(...args)=>(await run('git',args,{timeout:90000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})).stdout.trim();
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const digest=file=>fs.existsSync(file)?createHash('sha256').update(fs.readFileSync(file,'utf8').replaceAll('\r','')).digest('hex'):'';
const validSlug=s=>typeof s==='string'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)&&s.length<=145;
const draftPath=id=>{if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid draft ID');return path.join(drafts,id+'.json')};
function list(){
 const published=fs.readdirSync('src/posts').filter(f=>f.endsWith('.json')).map(f=>{
   const file='src/posts/'+f;
   return {...read(file),slug:f.slice(0,-5),base:digest(file)}
 }).sort((a,b)=>b.date.localeCompare(a.date));
 const local=fs.readdirSync(drafts).filter(f=>f.endsWith('.json')).map(f=>read(path.join(drafts,f))).sort((a,b)=>b.saved-a.saved);
 return {published,local,library};
}
function save(post){
 const file=draftPath(post.id);
 const tmp=file+'.tmp';
 fs.writeFileSync(tmp,JSON.stringify({...post,saved:Date.now()}));fs.renameSync(tmp,file);
}
const coverPattern=/^\/(?:houston|nfl-\d+|post-[a-f0-9]{20})\.jpg$/;
let busy=false;
async function publish(input){
 const post={};
 for(const [field,limit] of Object.entries({title:180,author:70,category:40,summary:320,date:10,body:100000})){
   const value=input[field]?.trim();
   if(!value || value.length>limit)throw Error('Check the '+field+' field.');
   post[field]=value;
 }
 if(!/^\d{4}-\d{2}-\d{2}$/.test(post.date)||isNaN(Date.parse(post.date)))throw Error('Check the publication date.');
 const slug=input.slug||post.title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,85).replace(/^-|-$/g,'');
 if(!validSlug(slug))throw Error('Use a title containing letters or numbers.');
 const file='src/posts/'+slug+'.json';
 if(await git('branch','--show-current')!=='main')throw Error('The website is not on the main branch.');
 if(await git('status','--porcelain','--untracked-files=no'))throw Error('The site has pending changes. Your draft is saved.');
 await git('fetch','origin','main');
 const head=await git('rev-parse','HEAD'), remote=await git('rev-parse','origin/main');
 if(head!==remote){
   const recent=await git('log','-1','--format=%s');
   if(recent==='Publish post '+input.id && (await git('rev-parse','HEAD^'))===remote){
     await git('push','origin','main');
     if(['title','date','body','category','summary','author'].every(k=>read(file)[k]===post[k]))return slug;
     throw Error('Previous upload completed. Reopen the published post before making more changes.');
   }
   await git('merge','--ff-only','origin/main');
   if(await git('rev-parse','HEAD')!==remote)throw Error('There are unpublished commits. Your draft is safe.');
 }
 if(digest(file)!==(input.base||''))throw Error(input.slug?'This story changed. Reopen the published version before editing.':'That title is already in use. Choose a different title.');
 const old=input.slug && fs.existsSync(file)?read(file):null;
 if(old?.archive)post.archive=true;
 post.created=old?.created||new Date().toISOString();
 let photo=null;
 if(input.cover.startsWith('data:image/jpeg;base64,')){
   photo=Buffer.from(input.cover.split(',')[1],'base64');
   if(photo.length>4000000||photo.readUInt16BE(0)!==65496)throw Error('Choose a smaller picture.');
   post.cover='/post-'+createHash('sha256').update(photo).digest('hex').slice(0,20)+'.jpg';
 }else if(coverPattern.test(input.cover)&&fs.existsSync('public'+input.cover))post.cover=input.cover;
 else throw Error('Choose a cover photo.');
 await checkCovers({slug,cover:post.cover,title:post.title,photo});
 const files=[file], previous=fs.existsSync(file)?fs.readFileSync(file):null;
 let committed=false;
 try{
   if(photo&&!fs.existsSync('public'+post.cover)){files.push('public'+post.cover);fs.writeFileSync(files[1],photo)}
   fs.writeFileSync(file,JSON.stringify(post,null,2)+'\n');
   await run(process.execPath,['node_modules/astro/astro.js','build'],{timeout:120000,env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1'}});
   await git('add','--',...files);
   if(await git('diff','--cached','--name-only','--',...files)){
     await git('commit','-m','Publish post '+input.id,'--',...files);
     committed=true;
     await git('push','origin','main');
   }
   return slug;
 }catch(e){
   if(!committed){
     await git('restore','--staged','--',...files).catch(()=>{});
     if(previous)fs.writeFileSync(file,previous);else fs.rmSync(file,{force:true});
     if(files[1])fs.rmSync(files[1],{force:true});
   }
   console.error(e.message);
   throw Error(committed?'Upload interrupted. Retry Publish to send the saved commit.':'Build or commit failed. Your draft is saved. Check the editor window.');
 }
}
const server=http.createServer(async(req,res)=>{
 const send=(code,type,data)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"});res.end(data)};
 const json=data=>send(200,'application/json',JSON.stringify(data));
 try{
 if(req.headers.host!==host)return send(403,'text/plain','Forbidden');
 if(req.method==='GET'){
   const assets={'/newsreader.woff2':['public/newsreader.woff2','font/woff2'],'/source-sans-3.woff2':['public/source-sans-3.woff2','font/woff2'],'/':['tools/editor.html','text/html; charset=utf-8'],'/editor.js':['tools/editor.js','text/javascript'],'/blog.css':['src/styles/blog.css','text/css'],'/logo.png':['public/logo.png','image/png'],'/anton.woff2':['public/anton.woff2','font/woff2'],'/barlow-semi-condensed.woff2':['public/barlow-semi-condensed.woff2','font/woff2']};
   const pair=coverPattern.test(req.url)?['public'+req.url,'image/jpeg']:Object.hasOwn(assets,req.url)?assets[req.url]:null;
   if(pair && fs.existsSync(pair[0]))return send(200,pair[1],fs.readFileSync(pair[0]));
   return send(404,'text/plain','Not found');
 }
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json'||req.headers['x-pack-editor']!=='1')return send(403,'text/plain','Forbidden');
 let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;if(raw.length>6000000)throw Error('Choose a smaller cover.')}
 const d=JSON.parse(raw);
 if(req.url==='/preview')return json({html:render(d.body||''),minutes:minutes(d.body||'')});
 if(busy)throw Error('Publishing in progress. Please wait.');
 if(req.url==='/list')return json(list());
 if(req.url==='/save'){save(d);return json({ok:true})}
 if(req.url==='/publish'){
   busy=true;
   try{save(d);const slug=await publish(d);fs.rmSync(draftPath(d.id),{force:true});return json({url:'https://www.picksixpack.com/blog/'+slug+'/'})}finally{busy=false}
 }
 return send(404,'text/plain','Not found');
 }catch(e){send(400,'application/json',JSON.stringify({error:e.code?'Could not complete that action. Check the editor window and connection.':e.message})); console.error(e.message)}
});
function open(){if(process.platform==='win32'&&!process.env.PACK_NO_OPEN)execFile('rundll32.exe',['url.dll,FileProtocolHandler',origin+'/'])}
server.on('error',e=>{if(e.code==='EADDRINUSE'){console.log('Editor port already in use. Check your open editor window.');open()}else throw e});
server.listen(port,'127.0.0.1',()=>{console.log('Pick 6 Pack editor at '+origin+'\nKeep this window open while writing. Drafts stay on this PC in '+drafts);open()});
