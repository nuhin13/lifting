'use strict';

const $=id=>document.getElementById(id),fields=[...document.querySelectorAll('article input,#mocks textarea,#reviews textarea,.score')],stages=['Submitted','Positive reply','Interview booked','Interviewed','Offer','Rejected','Closed'];
let state;
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Dhaka'});
$('sent').value=today;
function validate(x){if(!x||!x.values||typeof x.values!=='object'||!Array.isArray(x.jobs)||!x.jobs.every(j=>['company','role','market','url','sent','due','stage'].every(k=>typeof j[k]==='string')&&(!j.url||/^https:\/\//i.test(j.url))&&stages.includes(j.stage)&&Number.isInteger(j.rounds)&&j.rounds>=0))throw Error();return x}
function update(){
let finished=0,first=0;
for(let i=1;i<=60;i++){let inputs=[...$('d'+i).querySelectorAll('input')];if(!inputs.length)continue;
let done=inputs.every(x=>x.checked);$('cal'+i).classList.toggle('done',done);if(done)finished++;else if(!first)first=i}
$('next').href=first?'#d'+first:'#reviews';$('next').textContent=first?'Continue day '+first+' →':'Review results';
let j=state.jobs,counts={work:finished,apps:j.length,mock:fields.filter(x=>x.classList.contains('score')&&x.value!==''&&x.validity.valid).length,real:j.reduce((a,b)=>a+b.rounds,0)};
for(let [k,v] of Object.entries(counts)){let p=$(k+'P');p.value=v;$(k+'N').textContent=v+' / '+p.max}
}
const views = [...document.querySelectorAll('[data-view]')];
const mainLinks = [...document.querySelectorAll('[data-nav]')];
const planLinks = [...document.querySelectorAll('[data-plan]')];
const planPanels = [...document.querySelectorAll('[data-view="plan"] > section, [data-view="plan"] > article')];
const planSections = new Set(planLinks.map(link => link.dataset.plan));
const displayDate = new Intl.DateTimeFormat('en', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
});

function formatDate(day) {
  const date = new Date(day + 'T00:00:00Z');
  return Number.isNaN(date.valueOf()) ? day : displayDate.format(date);
}

function showView(scroll = false) {
  const anchor = location.hash.slice(1);
  const isDay = /^d(?:[1-9]|[1-5][0-9]|60)$/.test(anchor);
  const isReview = /^r(?:15|30|45|60)$/.test(anchor);
  const planPanel = isReview ? 'reviews' : anchor;
  let view = 'daily';
  if (anchor === 'log') view = 'jobs';
  if (anchor === 'materials') view = 'materials';
  if (anchor === 'save') view = 'data';
  if (isDay || planSections.has(planPanel)) view = 'plan';
  for (const panel of views) panel.hidden = panel.dataset.view !== view;
  for (const panel of planPanels) panel.hidden = panel.id !== planPanel;
  for (const link of mainLinks) {
    if (link.dataset.nav === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const link of planLinks) {
    if (link.dataset.plan === (isDay ? 'calendar' : planPanel)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (scroll) {
    if (isReview) $(anchor).scrollIntoView();
    else window.scrollTo(0, 0);
  }
}

window.addEventListener('hashchange', () => {
  if (key) showView(true);
});

function followUpDue(job) {
  return job.due && job.due <= today && !['Closed', 'Rejected', 'Offer'].includes(job.stage);
}

const jobFields = {
  company: 'company', role: 'role', market: 'market', url: 'url', sent: 'sent',
  stage: 'jobStage', rounds: 'jobRounds', due: 'jobDue'
};
const emptyJob = {company: '', role: '', market: 'Germany', url: '', sent: today, stage: stages[0], rounds: 0, due: ''};
let editingJob = null;
for (const stage of stages) $('jobStage').add(new Option(stage, stage));

function toggleEditor(form, button, open) {
  $(form).hidden = !open;
  $(button).setAttribute('aria-expanded', String(open));
}

function showJobEditor(job) {
  editingJob = job;
  for (const [field, id] of Object.entries(jobFields)) $(id).value = (job || emptyJob)[field];
  $('jobDetails').open = Boolean(job);
  $('jobTitle').textContent = job ? 'Edit application' : 'New application';
  $('jobError').textContent = '';
  toggleEditor('add', 'openJob', true);
  $('company').focus();
}

function closeJobEditor() {
  editingJob = null;
  toggleEditor('add', 'openJob', false);
  $('openJob').focus();
}

$('openJob').onclick = () => {
  if ($('add').hidden) showJobEditor(null);
  else closeJobEditor();
};
$('cancelJob').onclick = closeJobEditor;
$('jobSearch').oninput = render;
$('jobFilter').onchange = render;
$('add').onsubmit = event => {
  event.preventDefault();
  const job = Object.fromEntries(
    Object.entries(jobFields).map(([field, id]) => [field, String($(id).value).trim()])
  );
  job.stage ||= stages[0];
  job.rounds = Number(job.rounds);
  if (!job.company || !job.role || !job.sent) {
    $('jobError').textContent = 'Enter a company, role and submission date.';
    return;
  }
  if (job.url && state.jobs.some(item => item !== editingJob && item.url === job.url)
      && !confirm('This link is already logged. Save this entry anyway?')) return;

  if (editingJob) Object.assign(editingJob, job);
  else state.jobs.unshift(job);
  $('jobSearch').value = $('jobFilter').value = '';
  closeJobEditor();
  render();
  save();
};

// Reveal any invalid optional field so the browser can focus it and show its message.
$('add').addEventListener?.('invalid', event => {
  if (['url', 'jobRounds'].includes(event.target.id)) $('jobDetails').open = true;
}, true);

function render() {
  const list = $('records');
  list.replaceChildren();
  const query = $('jobSearch').value.trim().toLowerCase();
  const jobs = state.jobs.filter(job => {
    const matches = [job.company, job.role, job.market, job.stage].some(value => value.toLowerCase().includes(query));
    return matches && ($('jobFilter').value !== 'due' || followUpDue(job));
  });
  if (!jobs.length) {
    const empty = newEl(list, 'p', state.jobs.length ? 'No applications match your filters.' : 'No applications yet. Add your first submission to start tracking it.');
    empty.className = 'empty-state';
  }
  for (const job of jobs) {
    const row = newEl(list, 'div', '');
    row.className = 'record';
    const content = newEl(row, 'div', '');
    const title = newEl(content, 'h3', job.role);
    title.className = 'record-title';
    newEl(content, 'p', [job.company, job.market, job.sent && 'Sent ' + formatDate(job.sent)].filter(Boolean).join(' · ')).className = 'sub';
    const status = newEl(content, 'p', job.stage + (job.rounds ? ' · ' + job.rounds + ' attended' : ''));
    status.className = 'record-status';
    if (job.due) {
      const due = newEl(content, 'p', 'Follow-up ' + formatDate(job.due));
      due.className = followUpDue(job) ? 'due' : 'sub';
    }
    const actions = newEl(row, 'div', '');
    actions.className = 'row record-actions';
    if (job.url) {
      const link = newEl(actions, 'a', 'View posting');
      link.href = job.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    newEl(actions, 'button', 'Edit').onclick = () => showJobEditor(job);
    const remove = newEl(actions, 'button', 'Remove');
    remove.className = 'quiet';
    remove.onclick = () => {
      if (!confirm('Remove this application?')) return;
      if (editingJob === job) closeJobEditor();
      state.jobs.splice(state.jobs.indexOf(job), 1);
      render();
      save();
    };
  }
  $('dataJobs').textContent = state.jobs.length;
  $('summary').textContent = state.jobs.length + ' saved · ' + state.jobs.filter(followUpDue).length + ' follow-ups due';
  update();
}

function load() {
  fields.forEach(field => {
    if (field.type === 'checkbox') field.checked = state.values[field.id] === true;
    else field.value = state.values[field.id] ?? '';
    field.oninput = () => {
      state.values[field.id] = field.type === 'checkbox' ? field.checked : field.value;
      if (field.type === 'checkbox' || field.classList.contains('score')) update();
      save();
    };
  });
  render();
}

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
    if(ticket===revision){dirty=false;notice('Saved in this browser')}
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
    load();showJournal(today);showResources();showView(Boolean(location.hash));touch();notice('Unlocked · Changes save in this browser');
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
  $('dataJournal').textContent = days.length;
  const list = $('history');
  const focusedDay = document.activeElement?.dataset?.journalDay;
  list.replaceChildren();
  if (!days.length) newEl(list, 'p', 'Your first check-in will appear here.').className = 'empty-state';
  for (const day of days) {
    const entry = state.journal[day];
    const button = newEl(list, 'button', '');
    button.className = 'history-entry';
    button.dataset.journalDay = day;
    if (day === $('when').value) button.setAttribute('aria-current', 'date');
    newEl(button, 'strong', formatDate(day));
    const preview = entry.learned || entry.tomorrow || entry.blocked || '';
    const detail = [entry.minutes && entry.minutes + ' min', entry.confidence && 'Confidence ' + entry.confidence + '/5', preview].filter(Boolean);
    if (detail.length) newEl(button, 'span', detail.join(' · '));
    button.onclick = () => showJournal(day);
    if (day === focusedDay) button.focus();
  }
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
function showResourceEditor(material) {
  editing = material;
  $('resource').reset();
  $('resourceTitle').textContent = material ? 'Edit material' : 'New material';
  $('addResource').textContent = material ? 'Update material' : 'Save material';
  $('resourceError').textContent = '';
  if (material) {
    $('title').value = material.name;
    $('memo').value = material.notes;
    $('link').value = material.url;
    $('category').value = material.category;
  }
  toggleEditor('resource', 'openMaterial', true);
  $('title').focus();
}

function closeResourceEditor() {
  editing = null;
  $('resource').reset();
  toggleEditor('resource', 'openMaterial', false);
  $('openMaterial').focus();
}

$('openMaterial').onclick = () => {
  if ($('resource').hidden) showResourceEditor(null);
  else closeResourceEditor();
};
$('cancel').onclick = closeResourceEditor;
$('resource').onsubmit=async e=>{
  e.preventDefault();const f=$('attachment').files[0],old=editing;
  const name=$('title').value.trim()||f?.name;
  if(!name)return $('resourceError').textContent='Enter a title or choose a file.';
  if(f&&(f.size>20*limit||usage()-(old?.size||0)+f.size>50*limit))return $('resourceError').textContent='File exceeds the 20 MiB single file or 50 MiB total limit.';
  const m={...old,id:old?.id||crypto.randomUUID(),name,category:$('category').value,url:$('link').value.trim(),notes:$('memo').value,date:new Date().toISOString().slice(0,10)};
  $('addResource').disabled=true;
  try{
    if(f){m.file=f.name;m.size=f.size;blobs[m.id]=await Vault.seal(key,new Uint8Array(await f.arrayBuffer()),m.id)}
    state.materials=[m,...state.materials.filter(item=>item.id!==m.id)];
    closeResourceEditor();$('filter').value='';showResources();await save(Boolean(f));
  }catch{$('resourceError').textContent='Could not read or encrypt the file.'}
  finally{$('addResource').disabled=false}
};
function showResources(){
  const list=$('resources');list.replaceChildren();
  $('libraryStatus').textContent=state.materials.length+' saved · '+(usage()/limit).toFixed(2)+' MiB attached';
  $('dataMaterials').textContent = state.materials.length;
  const query = $('filter').value.trim().toLowerCase();
  const materials = state.materials.filter(m => [m.name, m.category, m.notes, m.file, m.url].join(' ').toLowerCase().includes(query));
  if (!materials.length) {
    const empty = newEl(list, 'p', state.materials.length ? 'No materials match your search.' : 'No materials yet. Add a note, link or attachment.');
    empty.className = 'empty-state';
  }
  for(const m of materials){
    const row = newEl(list, 'div', '');
    row.className = 'record';
    const content = newEl(row, 'div', '');
    newEl(content, 'h3', m.name).className = 'record-title';
    newEl(content, 'p', [m.category, m.date && formatDate(m.date)].filter(Boolean).join(' · ')).className = 'sub';
    if(m.notes)newEl(content,'p',m.notes);
    const buttons=newEl(row,'div','');buttons.className='row record-actions';
    if(m.url){const a=newEl(buttons,'a','Open link ↗');a.href=m.url;a.target='_blank';a.rel='noopener noreferrer'}
    if(m.file)newEl(buttons,'button','Download '+m.file).onclick=async()=>{
      try{const data=await Vault.open(key,blobs[m.id],m.id);download(new Blob([data],{type:'application/octet-stream'}),m.file)}
      catch{alert('Unable to verify this attachment. Restore a known good backup.')}
    };
    newEl(buttons,'button','Edit').onclick=()=>showResourceEditor(m);
    const remove = newEl(buttons,'button','Remove');
    remove.className = 'quiet';
    remove.onclick=()=>{
      if(confirm('Remove this entry and its attachment?')){
        if(editing===m)closeResourceEditor();state.materials=state.materials.filter(item=>item!==m);delete blobs[m.id];showResources();save(true)
      }
    };
  }
}
$('filter').oninput=showResources;
document.querySelectorAll('a[href^="https"]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
const idx=1+(Date.parse(today)-Date.parse('2026-12-13'))/86400000;$('cal'+idx)?.classList.add('today');
boot().catch(()=>{$('error').textContent='Use HTTPS or localhost with IndexedDB and Web Crypto enabled. Do not open index.html directly.'});
