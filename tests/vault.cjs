const assert=require('node:assert/strict');
const v=require('../docs/vault.js');
async function test(){
  const salt=v.salt(),name='tester',pass='temporary-test-only';
  const k=await v.derive(name,pass,salt);
  const state={journal:{today:'আজকে interview'},jobs:[{role:'private'}],materials:[{id:'abc'}]};
  const raw=Uint8Array.from({length:110000},(_,i)=>i%256);
  const box=await v.pack(k,state),file=await v.seal(k,raw,'abc');
  const backup=JSON.stringify({salt,box,files:{abc:file}});
  assert(!backup.includes('private'));assert(!backup.includes(pass));
  const disk=JSON.parse(backup),k2=await v.derive(name,pass,disk.salt);
  assert.deepEqual(await v.unpack(k2,disk.box),state);
  assert.deepEqual(await v.open(k2,disk.files.abc,'abc'),raw);
  await assert.rejects(v.unpack(await v.derive(name,pass+'!',salt),box));
  await assert.rejects(v.unpack(await v.derive('other',pass,salt),box));
  await assert.rejects(v.open(k2,file,'wrong-file'));
  file.body=(file.body[0]==='A'?'B':'A')+file.body.slice(1);
  await assert.rejects(v.open(k2,file,'abc'));
  console.log('Passed: backup round trip, Unicode, binary file, wrong password, wrong username, file integrity.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
