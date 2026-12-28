const $=s=>document.querySelector(s)
const form=$('form'), fields=['title','author','date','category','body','summary']
let current,photo,timer,dirty=false,sending=false,queue=Promise.resolve(),state,revision=0
const info=t=>$('.status').textContent=t
const today=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
async function api(route,data={}){
 const response=await fetch('/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-Pack-Editor':'1'},body:JSON.stringify(data)})
 const result=await response.json()
 if(!response.ok)throw Error(result.error)
 return result
}
const data=()=>({...current,...Object.fromEntries(fields.map(k=>[k,$('#'+k).value])),cover:photo})
function sidebar(){
 for(const [target,rows] of [['#drafts',state.local],['#posts',state.published]]){
   const root=$(target); root.replaceChildren()
   if(!rows.length)root.textContent='No drafts yet'
   for(const r of rows){
     const b=document.createElement('button'), meta=document.createElement('small')
     b.textContent=r.title||'Untitled post';meta.textContent=[r.date,r.author].filter(Boolean).join(' · ');b.append(meta)
     if(r.id?r.id===current.id:current.slug===r.slug&&!current.saved)b.className='selected'
     b.onclick=()=>switchTo(r);root.append(b)
   }
 }
}
function load(post={}){
 current={id:crypto.randomUUID(),author:'Pick 6 Pack',category:'Opinion',date:today(),cover:'',...post}
 for(const k of fields)$('#'+k).value=current[k]||''
 $('#file').value='';photo=current.cover;showPhoto($('#thumb'),photo)
 const used=new Set(state.published.filter(p=>p.slug!==current.slug).map(p=>p.cover))
 $('#cover').replaceChildren(new Option('Choose an unused photo',''))
 for(const [src,name] of Object.entries(state.library)){
   if(!used.has(src))$('#cover').append(new Option(name,src))
 }
 if(![...$('#cover').options].some(o=>o.value===photo))custom();else $('#cover').value=photo
 $('button[type=submit]').textContent=current.slug?'Publish changes':'Publish'
 info(post.id?'Draft on this PC':post.slug?'Editing published post':'New post');$('#result').replaceChildren()
 sidebar();dirty=false;window.scrollTo(0,0)
}
async function switchTo(post){
 if(sending)return
 if(dirty&&!await save())return
 load(post)
}
function showPhoto(img,src){
 img.hidden=!src
 if(src)img.src=src
 else img.removeAttribute('src')
}
function custom(){
 $('#custom')?.remove()
 const op=new Option('Custom photo','custom',true,true);op.id='custom';$('#cover').append(op)
}
function changed(){
 dirty=true;revision++;info('Unsaved edits');clearTimeout(timer);timer=setTimeout(save,1000)
}
async function save(){
 clearTimeout(timer)
 const snapshot=data(),rev=revision
 queue=queue.catch(()=>{}).then(()=>api('save',snapshot))
 try{await queue
 if(current.id===snapshot.id && rev===revision){
   dirty=false;current.saved=Date.now();info('Saved on this PC')
   state.local=[snapshot,...state.local.filter(r=>r.id!==snapshot.id)];sidebar()
 }
 return true
 }catch(e){info('Could not save. '+e.message);return false}
}
form.oninput=e=>{if(fields.includes(e.target.id))changed()}
$('#new').onclick=()=>switchTo({})
$('#save').onclick=save
$('#cover').onchange=e=>{if(e.target.value==='custom')return;photo=e.target.value;$('#custom')?.remove();$('#file').value='';showPhoto($('#thumb'),photo);changed()}
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 const active=current.id
 try{
  const img=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height))
  if(active!==current.id)return
  canvas.width=img.width*scale;canvas.height=img.height*scale;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close()
  photo=canvas.toDataURL('image/jpeg',.88);showPhoto($('#thumb'),photo);custom();changed()
 }catch{info('Choose a JPG, PNG or WebP photo.')}
}
$('.tools').onclick=e=>{
 const k=e.target.dataset.tool;if(!k)return
 const field=$('#body'),start=field.selectionStart,end=field.selectionEnd
 const [before,after]=({strong:['**','**'],em:['*','*'],heading:['## ',''],quote:['> ',''],list:['- ',''],link:['[','](https://)']})[k]
 const text=field.value.slice(start,end)||'Text'
 field.setRangeText(before+text+after,start,end);field.focus();field.setSelectionRange(start+before.length,start+before.length+text.length);changed()
}
$('#preview').onclick=async()=>{
 try{
 const p=data(),v=await api('preview',{body:p.body})
 $('dialog .tag').textContent='NFL Blog / '+p.category
 $('dialog h1').textContent=p.title||'Untitled post'
 $('dialog .deck').textContent=p.summary; $('dialog .meta').textContent=['By '+p.author,p.date,v.minutes+' min read'].join('   ·   ')
 $('dialog .banner').hidden=!p.cover;showPhoto($('dialog img'),p.cover);$('.prose').innerHTML=v.html;$('dialog').showModal();$('dialog').scrollTop=0
 }catch(e){info(e.message)}
}
$('#close').onclick=()=>$('dialog').close()
form.onsubmit=async e=>{
 e.preventDefault()
 if(!photo){info('Select an unused cover or upload a new photo.');return}
 if(sending||!confirm('Publish “'+data().title+'” publicly on Pick 6 Pack now? The date is a label, not a schedule.'))return
 sending=true;clearTimeout(timer)
 const p=data()
 const lock=on=>document.querySelectorAll('button,input,textarea,select').forEach(el=>el.disabled=on)
 lock(true)
 try{
 await queue.catch(()=>{});info('Building and publishing…')
 const {url}=await api('publish',p)
 dirty=false;state=await api('list');load(state.published.find(r=>url.endsWith('/'+r.slug+'/')))
 const link=document.createElement('a');link.href=url;link.target='_blank';link.textContent='View post'
 $('#result').append('Sent to Netlify. Allow a minute for the site to update. ',link);info('Sent to Netlify')
 }catch(e){info('Publish incomplete');$('#result').textContent=e.message}
 finally{lock(false);sending=false}
}
window.onbeforeunload=e=>{if(dirty||sending){e.preventDefault();e.returnValue=true}}
state=await api('list')
for(const c of new Set(['Opinion','Game Day','Predictions',...state.published.map(r=>r.category)]))$('#topics').append(new Option(c,c))
load()
