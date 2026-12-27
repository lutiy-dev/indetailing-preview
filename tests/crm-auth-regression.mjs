import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const load=async path=>import('data:text/javascript;base64,'+Buffer.from(await readFile(new URL(path,import.meta.url),'utf8')).toString('base64'));
const {Activation}=await load('../admin/activate/activation.js');
const {CrmClient,services,statuses}=await load('../admin/api.js');
const {recordFacts}=await load('../admin/records.js');
const conf={url:'https://audit.example.invalid',publishableKey:'sb_publishable_test'};
const fixture={id:'synthetic-admin',email:'qa@example.invalid'};
let mode='ok',requests=[],finishLogout;
const nativeFetch=globalThis.fetch;
globalThis.fetch=async function(url,options){
 assert.equal(this,globalThis,'fetch receiver must be the global browser object');
 const path=url.replace(conf.url,'');requests.push(path);
 if(mode==='network')throw Error('offline test');
 if(mode==='logoutDelay'&&path==='/auth/v1/logout')await new Promise(resolve=>{finishLogout=resolve});
 let body={};let status=200;
 if(path.includes('/verify')){if(mode==='expired')status=403;else body={access_token:'synthetic-access',user:fixture}}
 else if(path.includes('/token?'))body={access_token:'synthetic-access',refresh_token:'never-store-this',user:fixture};
 else if(path==='/auth/v1/user'){if(mode==='expired')status=401;else if(mode==='server')status=503;else body=fixture}
 else if(path.includes('crm_admins'))body=mode==='notAdmin'?[]:[{user_id:fixture.id}];
 // A successful header response may still fail while consuming the stream.
 if((mode==='bodyUser'&&path==='/auth/v1/user')||(mode==='bodyMembership'&&path.includes('crm_admins'))) {
   const stream=new ReadableStream({start(controller){controller.error(new DOMException('Timed out while reading body','TimeoutError'))}});
   return new Response(stream,{status:200});
 }
 return{ok:status===200,status,json:async()=>body,text:async()=>JSON.stringify(body)}
};
try{
 const a=new Activation(conf);
 await a.activate(fixture.email,'000000','synthetic-password','synthetic-password');
 assert.deepEqual(requests,['/auth/v1/verify','/auth/v1/user','/auth/v1/logout']);
 assert.equal(a.session,null);
 mode='expired';await assert.rejects(a.activate(fixture.email,'000000','synthetic-password','synthetic-password'),/просроченный код/);mode='ok';
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 let crm=new CrmClient(conf,undefined,storage);
 await crm.signIn(fixture.email,'synthetic-password',true);assert.equal(crm.sessionSaved,true);assert.deepEqual([...m.values()],['synthetic-access']);
 crm=new CrmClient(conf,undefined,storage);assert.equal(await crm.restore(),true);assert.equal(crm.user.id,fixture.id);
 mode='network';crm=new CrmClient(conf,undefined,storage);assert.equal(await crm.restore(),false);assert.equal(crm.restoreReason,'network');assert.equal(m.size,1);assert.equal(crm.token,null);
 mode='server';assert.equal(await crm.restore(),false);assert.equal(crm.restoreReason,'network');assert.equal(m.size,1);
 mode='ok';assert.equal(await crm.restore(),true);
 for(const failure of ['bodyUser','bodyMembership']){
   mode=failure;crm=new CrmClient(conf,undefined,storage);
   assert.equal(await crm.restore(),false);
   assert.equal(crm.restoreReason,'network',failure+' must be retryable');
   assert.deepEqual([...m.values()],['synthetic-access']);
   assert.equal(crm.token,null);assert.equal(crm.user,null);
   mode='ok';assert.equal(await crm.restore(),true);assert.equal(crm.user.id,fixture.id);
 }
 mode='notAdmin';crm=new CrmClient(conf,undefined,storage);assert.equal(await crm.restore(),false);assert.equal(crm.restoreReason,'expired');assert.equal(m.size,0);
 mode='ok';await crm.signIn(fixture.email,'synthetic-password',true);mode='expired';crm=new CrmClient(conf,undefined,storage);assert.equal(await crm.restore(),false);assert.equal(m.size,0);
 mode='ok';await crm.signIn(fixture.email,'synthetic-password',false);assert.equal(m.size,0);await crm.signIn(fixture.email,'synthetic-password',true);mode='logoutDelay';const logout=crm.signOut();assert.equal(m.size,0,'saved token must be removed before waiting for slow logout');assert.equal(crm.sessionSaved,false);finishLogout();await logout;mode='ok';assert.equal(m.size,0);assert.equal(crm.token,null);
 const facts=Object.fromEntries(recordFacts({phone:'+10000000000',service:'countertop',material:'LAB',length_cm:180,width_cm:120,status:'NEW',created_at:'2026-01-01'},services,statuses));
 assert.equal(facts['Услуга'],'Столешницы');assert.equal(facts['Площадь'],'2,16 м²');assert.match(facts['Стоимость'],/По смете/);
 const blank=Object.fromEntries(recordFacts({length_cm:null,width_cm:120},services,statuses));assert.equal(blank['Площадь'],'Нужны оба размера');assert.equal(blank['Габариты'],'— × 120 см');
 console.log('PASS: native receiver, activation, invalid OTP, sign-in, session restore, offline/503/body timeout retry, denied role, expiry, opt-out, slow logout, record fields and area');
}finally{globalThis.fetch=nativeFetch}
