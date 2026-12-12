// Minimal DOM and asynchronous storage doubles. Run from repository root.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('docs/index.html','utf8');
const els={},disk=new Map();
const get=id=>els[id]??={id,value:'',checked:false,hidden:false,max:52,files:[],children:[],classList:{add(){},contains:()=>false,toggle(){}},dataset:{},style:{},reset(){},add(){},setAttribute(){},append(x){this.children.push(x)},replaceChildren(){this.children=[]},querySelectorAll(){return fields.filter(f=>f.id.startsWith('t'+id.slice(1)+'_'))}};
const fields=[...html.matchAll(/id=(t\d+_\d+)/g)].map(m=>Object.assign(get(m[1]),{type:'checkbox'}));
const document={getElementById:get,createElement:t=>get(t+Math.random()),querySelectorAll:q=>q.startsWith('article input')?fields:[],addEventListener(){}};
const db={transaction(){
 const tx={objectStore:()=>({get(k){const req={result:disk.get(k)};setImmediate(()=>{req.onsuccess();tx.oncomplete?.()});return req},put(v,k){disk.set(k,structuredClone(v))},clear(){disk.clear()}})};
 return tx;
}};
const sandbox={document,window:{isSecureContext:true,addEventListener(){}},location:{pathname:'/',hash:'',reload(){}},crypto,Vault:require('../docs/vault.js'),indexedDB:{open(){const q={result:db};setImmediate(()=>q.onsuccess());return q}},setTimeout(){},clearTimeout(){},Option:class{},confirm:()=>true};
const ctx=vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('docs/app.js','utf8'),ctx);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const submit={preventDefault(){}};
(async()=>{
 await tick();await tick();
 get('user').value='tester';get('pass').value=get('repeat').value='local test 12345';
 await get('auth').onsubmit(submit);
 assert.equal(get('gate').hidden,true,get('error').textContent);
 fields[0].checked=true;fields[0].oninput();
 get('learned').value='Learned about queues';get('learned').oninput();
 get('market').value='Germany';get('company').value='Example';get('role').value='Backend';get('add').onsubmit(submit);
 get('attachment').files=[{name:'study.txt',size:3,arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer}];
 await get('resource').onsubmit(submit);
 const stored=disk.get('meta'),v=sandbox.Vault,k=await v.derive('tester','local test 12345',stored.salt);
 const data=await v.unpack(k,stored.box);
 assert.equal(data.values[fields[0].id],true);
 assert.equal(data.jobs[0].company,'Example');
 assert.equal(Object.values(data.journal)[0].learned,'Learned about queues');
 const id=data.materials[0].id;
 assert.deepEqual([...await v.open(k,disk.get('file:'+id),id)],[1,2,3]);
 console.log('Passed: simulated first login, task, journal, job, file and encrypted persistence.');
})().catch(e=>{console.error(e);process.exitCode=1});
