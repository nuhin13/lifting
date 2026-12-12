'use strict';

const $=id=>document.getElementById(id),fields=[...document.querySelectorAll('article input,#mocks textarea,#reviews textarea,.score')],stages=['Submitted','Positive reply','Interview booked','Interviewed','Offer','Rejected','Closed'];
let state;
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Dhaka'});$('sent').value=today;
function validate(x){if(!x||!x.values||typeof x.values!=='object'||!Array.isArray(x.jobs)||!x.jobs.every(j=>['company','role','market','url','sent','due','stage'].every(k=>typeof j[k]==='string')&&(!j.url||/^https:\/\//i.test(j.url))&&stages.includes(j.stage)&&Number.isInteger(j.rounds)&&j.rounds>=0))throw Error();return x}
function update(){
let finished=0,first=0;
for(let i=1;i<=60;i++){let inputs=[...$('d'+i).querySelectorAll('input')];if(!inputs.length)continue;
let done=inputs.every(x=>x.checked);$('cal'+i).classList.toggle('done',done);if(done)finished++;else if(!first)first=i}
$('next').href=first?'#d'+first:'#reviews';$('next').textContent=first?'Continue day '+first+' →':'Review results';
let j=state.jobs,counts={work:finished,apps:j.length,mock:fields.filter(x=>x.classList.contains('score')&&x.value!==''&&x.validity.valid).length,real:j.reduce((a,b)=>a+b.rounds,0)};
for(let [k,v] of Object.entries(counts)){let p=$(k+'P');p.value=v;$(k+'N').textContent=v+' / '+p.max}
$('summary').textContent=['Germany','Finland','Norway','Other Europe'].map(c=>c+' '+j.filter(x=>x.market===c).length).join(' · ')+' • '+j.filter(x=>x.due&&x.due<=today&&!['Closed','Rejected','Offer'].includes(x.stage)).length+' next actions due';
}
function render(){
$('records').replaceChildren();state.jobs.forEach((j,i)=>{
let r=document.createElement('div');r.className='row log compact';
function add(tag,txt){let a=document.createElement(tag);a.textContent=txt;r.append(a);return a}
let label=add(j.url?'a':'b',j.company+' · '+j.role+' · '+j.market+' · '+j.sent);
if(j.url){label.href=j.url;label.target='_blank';label.rel='noopener noreferrer'}
let s=add('select','');s.setAttribute('aria-label','Stage');stages.forEach(t=>s.add(new Option(t,t)));s.value=j.stage;s.onchange=()=>{j.stage=s.value;save();update()};
let l=add('label','Attended '),v=document.createElement('input');v.type='number';v.min=0;v.style.width='66px';v.value=j.rounds;l.append(v);v.onchange=()=>{j.rounds=Math.max(0,Math.floor(+v.value));v.value=j.rounds;save();update()};
let d=add('label','Next '),a=document.createElement('input');a.type='date';a.value=j.due;d.append(a);a.onchange=()=>{j.due=a.value;save();update()};
add('button','Edit').onclick=()=>{
let c=prompt('Company',j.company);if(!c?.trim())return;
let r=prompt('Role and CV version',j.role);if(!r?.trim())return;
let u=prompt('HTTPS link or blank',j.url);if(u===null)return;
if(u&&!/^https:\/\//i.test(u))return alert('Use an HTTPS URL');
Object.assign(j,{company:c.trim(),role:r.trim(),url:u});save();render()};
add('button','Remove').onclick=()=>{if(confirm('Remove this application?')){state.jobs.splice(i,1);save();render()}};$('records').append(r)
});update()}
function load(){fields.forEach(f=>{if(f.type==='checkbox')f.checked=state.values[f.id]===true;else f.value=state.values[f.id]??'';f.oninput=()=>{state.values[f.id]=f.type==='checkbox'?f.checked:f.value;save();update()}});render()}
$('add').onsubmit=e=>{e.preventDefault();let j={stage:stages[0],rounds:0,due:''};for(let k of ['company','role','market','url','sent'])j[k]=$(k).value.trim();if(!j.company||!j.role)return;if(j.url&&state.jobs.some(x=>x.url===j.url)&&!confirm('This link is already logged. Add another entry?'))return;
state.jobs.unshift(j);save();render();$('company').value=$('role').value=$('url').value=''};

const limit=1024*1024, journalFields=['minutes','confidence','learned','blocked','tomorrow'];
let db,meta,key,pending,editing,blobs={},writes=Promise.resolve(),dirty=false,revision=0,expiry,locking=false;
const storeName='workspace';
const dbName='journey60:'+location.pathname.replace(/index\.html$/,'');
function database(){
  return new Promise((resolve,reject)=>{
    const q=indexedDB.open(dbName,1);
    q.onupgradeneeded=()=>q.result.createObjectStore(storeName);
    q.onsuccess=()=>resolve(q.result);
    q.onerror=()=>reject(q.error);
  });
}
function read(id){
  return new Promise((resolve,reject)=>{
    const q=db.transaction(storeName).objectStore(storeName).get(id);
    q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
  });
}
// Compare the last revision inside the transaction before writing to prevent stale tabs overwriting data.
function commit(next,files){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(storeName,'readwrite'),s=tx.objectStore(storeName);
    let reason='Storage full or blocked. Export your backup now.';
    tx.oncomplete=()=>{meta=next;resolve()};
    tx.onabort=()=>reject(Error(reason));
    const req=s.get('meta');
    req.onsuccess=()=>{
      if(req.result?.version!==meta?.version){reason='Newer data exists in another tab. Export your changes and reopen.';tx.abort();return}
      if(files){s.clear();for(const [id,file] of Object.entries(files))s.put(file,'file:'+id)}
      s.put(next,'meta');
    };
  });
}
function notice(text,bad=false){$('sync').textContent=text;$('sync').classList.toggle('bad',bad)}
function save(files=false){
  if(!key||locking)return;
  dirty=true;
  const ticket=++revision;
  notice('Saving encrypted changes…');
  writes=writes.then(async()=>{
    if(ticket!==revision&&!files)return;
    const box=await Vault.pack(key,state);
    await commit({box,salt:meta.salt,version:crypto.randomUUID()},files?blobs:null);
    if(ticket===revision){dirty=false;notice('Saved on this device · Export a backup before switching computers')}
  }).catch(e=>notice(e.message,true));
  return writes;
}
function mode(){
  const create=!pending&&!meta;
  $('welcome').textContent=pending?'Restore workspace':create?'Create your workspace':'Welcome back';
  $('explain').textContent=pending?'Enter the username and password used for this backup.':create?'Choose a unique username and a long, unique passphrase. No account is created online and there is no password reset.':'Unlock your encrypted job tracker on this device.';
  $('enter').textContent=pending?'Unlock backup':create?'Create & start':'Unlock';
  $('again').hidden=!create;$('repeat').required=create;$('pass').autocomplete=create?'new-password':'current-password';
  $('auth').hidden=false;
}
async function boot(){
  if(!window.isSecureContext||!crypto.subtle||!crypto.randomUUID)throw Error('Use HTTPS or localhost in a modern browser.');
  db=await database();meta=await read('meta');mode();
}
$('importFile').onchange=async e=>{
  try{
    const f=e.target.files[0];if(!f)return;
    if(f.size>100*limit)throw Error();
    const p=JSON.parse(await f.text());
    if(p.format!=='journey60-v1'||!p.box||!p.salt||!p.files)throw Error();
    pending=p;$('error').textContent='';mode();
  }catch{$('error').textContent='Choose an encrypted .journey backup. Import older tracker JSON only after unlocking.'}
  e.target.value='';
};
$('auth').onsubmit=async e=>{
  e.preventDefault();
  const u=$('user').value.trim(),p=$('pass').value;
  if(!u||(!pending&&!meta&&p!==$('repeat').value))return $('error').textContent='Enter a username and matching passwords.';
  $('enter').disabled=$('importFile').disabled=true;$('error').textContent='Unlocking…';
  try{
    const src=pending||meta,salt=src?.salt||Vault.salt(),k=await Vault.derive(u,p,salt);
    const x=src?validate(await Vault.unpack(k,src.box)):{values:{},jobs:[],journal:{},materials:[]};
    const files={};
    for(const m of x.materials){
      if(m.url&&!/^https:\/\//i.test(m.url))throw Error();
      if(!m.file)continue;
      files[m.id]=pending?pending.files[m.id]:await read('file:'+m.id);
      if(!files[m.id])throw Error();
      if(pending)await Vault.open(k,files[m.id],m.id);
    }
    if(pending&&meta&&!confirm('Replace the entire local workspace, including files? Export the current workspace first if needed.')){$('error').textContent='Restore cancelled. Reload to open the existing workspace.';return}
    if(pending||!meta)await commit({salt,version:crypto.randomUUID(),box:await Vault.pack(k,x)},files);
    state=x;key=k;blobs=files;pending=null;
    $('auth').reset();$('error').textContent='';$('gate').hidden=true;$('app').hidden=false;
    load();showJournal(today);showResources();touch();notice('Unlocked · Changes are saved only on this device');
    const anchor=document.getElementById(location.hash.slice(1));if(anchor)anchor.scrollIntoView();
  }catch(err){
    $('error').textContent=err.message.includes('Export')?err.message:'Could not unlock. Check credentials, backup integrity and available browser storage.';
  }finally{$('enter').disabled=$('importFile').disabled=false}
};
async function lock(){
  if(locking)return;
  locking=true;$('app').hidden=true;await writes;
  if(dirty){locking=false;$('app').hidden=false;notice('Unsaved changes. Export a backup before closing this tab.',true);return}
  key=null;state=null;blobs={};location.reload();
}
$('lock').onclick=$('lock2').onclick=lock;
function touch(){if(key&&!locking){clearTimeout(expiry);expiry=setTimeout(lock,15*60000)}}
for(const evt of ['keydown','pointerdown','scroll','input'])document.addEventListener(evt,touch,{passive:true});
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function download(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('backup').onclick=async()=>{
  try{
    const snapshot={format:'journey60-v1',salt:meta.salt,files:{...blobs},box:await Vault.pack(key,state)};
    download(new Blob([JSON.stringify(snapshot)],{type:'application/octet-stream'}),'Journey-'+new Date().toISOString().replace(/[:.]/g,'-')+'.journey');
    $('backupInfo').textContent='Download requested. Verify that the backup is on disk before switching devices.';
  }catch{$('backupInfo').textContent='Backup failed. Check free memory and try again.'}
};
$('legacy').onchange=async e=>{
  try{
    const f=e.target.files[0];if(!f||f.size>5*limit)throw Error();
    const x=validate(JSON.parse(await f.text()));
    if(confirm('Replace existing jobs, scores and checklists?')){
      state.values=x.values;state.jobs=x.jobs;load();save();$('backupInfo').textContent='Progress imported.';
    }
  }catch{$('backupInfo').textContent='Invalid 60-day JSON file.'}
  e.target.value='';
};
function newEl(parent,type,text){
  const el=document.createElement(type);el.textContent=text;parent.append(el);return el;
}
function stats(){
  const days=Object.keys(state.journal).sort().reverse();
  const minutes=days.reduce((s,d)=>s+(Number(state.journal[d].minutes)||0),0);
  $('journalStats').textContent=days.length+' check-ins · '+Math.floor(minutes/60)+' h '+minutes%60+' min logged';
  $('history').replaceChildren();
  for(const day of days)newEl($('history'),'button',day).onclick=()=>showJournal(day);
}
function showJournal(day){
  $('when').value=day;
  const n=(Date.parse(day)-Date.parse('2026-12-13'))/86400000+1;
  $('jump').href=n>=1&&n<=60?'#d'+n:'#calendar';$('jump').textContent=n>=1&&n<=60?'Day '+n+' tasks':'Calendar';
  for(const id of journalFields)$(id).value=state.journal[day]?.[id]||'';
  stats();
}
$('when').onchange=()=>showJournal($('when').value||today);
$('todayBtn').onclick=()=>showJournal(new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Dhaka'}));
document.querySelectorAll('.entry').forEach(a=>a.onclick=()=>showJournal(new Date(Date.parse('2026-12-13')+(+a.dataset.index-1)*86400000).toISOString().slice(0,10)));
for(const id of journalFields)$(id).oninput=()=>{
  const day=$('when').value;if(!day)return;
  const values=Object.fromEntries(journalFields.map(k=>[k,$(k).value]));
  if(Object.values(values).some(Boolean))state.journal[day]=values;else delete state.journal[day];
  stats();save();
};
const usage=()=>state.materials.reduce((sum,m)=>sum+(m.size||0),0);
function resetResource(){editing=null;$('resource').reset();$('cancel').hidden=true;$('addResource').textContent='Save material'}
$('cancel').onclick=resetResource;
$('resource').onsubmit=async e=>{
  e.preventDefault();const f=$('attachment').files[0],old=editing;
  const name=$('title').value.trim()||f?.name;
  if(!name)return $('libraryStatus').textContent='Enter a title or choose a file.';
  if(f&&(f.size>20*limit||usage()-(old?.size||0)+f.size>50*limit))return $('libraryStatus').textContent='File exceeds the 20 MiB single file or 50 MiB total limit.';
  const m={...old,id:old?.id||crypto.randomUUID(),name,category:$('category').value,url:$('link').value.trim(),notes:$('memo').value,date:new Date().toISOString().slice(0,10)};
  $('addResource').disabled=true;
  try{
    if(f){m.file=f.name;m.size=f.size;blobs[m.id]=await Vault.seal(key,new Uint8Array(await f.arrayBuffer()),m.id)}
    state.materials=[m,...state.materials.filter(item=>item.id!==m.id)];
    resetResource();$('filter').value='';showResources();await save(Boolean(f));
  }catch{$('libraryStatus').textContent='Could not read or encrypt the file.'}
  finally{$('addResource').disabled=false}
};
function showResources(){
  const list=$('resources');list.replaceChildren();
  $('libraryStatus').textContent=state.materials.length+' saved · '+(usage()/limit).toFixed(2)+' MiB attached';
  for(const m of state.materials){
    if(![m.name,m.category,m.notes,m.file,m.url].join(' ').toLowerCase().includes($('filter').value.toLowerCase()))continue;
    const row=newEl(list,'div','');row.className='log';
    newEl(row,'small',m.date+' · '+m.category);newEl(row,'h3',m.name);
    if(m.notes)newEl(row,'p',m.notes);
    const buttons=newEl(row,'div','');buttons.className='row';
    if(m.url){const a=newEl(buttons,'a','Open link ↗');a.href=m.url;a.target='_blank';a.rel='noopener noreferrer'}
    if(m.file)newEl(buttons,'button','Download '+m.file).onclick=async()=>{
      try{const data=await Vault.open(key,blobs[m.id],m.id);download(new Blob([data],{type:'application/octet-stream'}),m.file)}
      catch{alert('Unable to verify this attachment. Restore a known good backup.')}
    };
    newEl(buttons,'button','Edit').onclick=()=>{
      resetResource();editing=m;$('title').value=m.name;$('memo').value=m.notes;$('link').value=m.url;$('category').value=m.category;
      $('cancel').hidden=false;$('addResource').textContent='Update material';$('title').focus();
    };
    newEl(buttons,'button','Remove').onclick=()=>{
      if(confirm('Remove this entry and its attachment?')){
        if(editing===m)resetResource();state.materials=state.materials.filter(item=>item!==m);delete blobs[m.id];showResources();save(true)
      }
    };
  }
}
$('filter').oninput=showResources;
document.querySelectorAll('a[href^="https"]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
const idx=1+(Date.parse(today)-Date.parse('2026-12-13'))/86400000;$('cal'+idx)?.classList.add('today');
boot().catch(()=>{$('error').textContent='Use HTTPS or localhost with IndexedDB and Web Crypto enabled. Do not open index.html directly.'});
