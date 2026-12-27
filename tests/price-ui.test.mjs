import assert from 'node:assert/strict';
import {mountProtectedPricing} from '../admin/work-pricing.js';
class N{
 constructor(tag){this.tagName=tag;this.children=[];this.value='';this.textContent='';this.handlers={};this.hidden=false;this.checked=false;}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 addEventListener(k,f){this.handlers[k]=f}
 setAttribute(){}
 querySelectorAll(){return this.walk().filter(x=>['button','input','textarea','select'].includes(x.tagName))}
 walk(){return this.children.flatMap(n=>typeof n.walk==='function'?[n,...n.walk()]:[])}
 dispatchEvent(e){this.handlers[e.type]?.(e)}
}
globalThis.document={createElement:t=>new N(t),createTextNode:t=>new N('#'+t)};
const root=new N('div');
const calls=[];let resolve;
const c={version:1,mode:'LAB',source:'Synthetic',schemaVersion:1,settings:{vat:.22,referenceVat:.22,adjustment:0,targetMargin:.35,overhead:.12,rework:.05,acquiring:.02,taxReserve:0,waste:.15,discount:0,rounding:100,clientTransportNet:0},services:[{id:'QA-01',group:'Fixture',name:'Synthetic only',unit:'м²',category:'interior',status:'draft',rateGross:1000,minGross:1000}]};
const crm={request(path,method,args){calls.push([path,args]);if(path.endsWith('current'))return Promise.resolve({version:1,catalogue:c});if(path.endsWith('preview'))return Promise.resolve({draft_id:'fake',base_version:1,diff:{added:[],removed:[],changed:['QA-01'],settingsChanged:false}});throw Error(path);}};
const ui=mountProtectedPricing({root,crm,getLeads:async()=>[]});
await new Promise(r=>setTimeout(r,0));
assert.ok(root.walk().some(n=>n.textContent.includes('Synthetic only')));
const box=root.walk().find(n=>n.tagName==='textarea');box.value=JSON.stringify({...c,version:2});
root.walk().find(n=>n.textContent==='Проверить изменения').onclick();
await new Promise(r=>setTimeout(r,0));
assert.ok(root.walk().some(n=>n.textContent.includes('Изменено: 1 · QA-01')));
assert.equal(calls.at(-1)[1].p_expected_version,1);
ui.dispose();assert.equal(root.children.length,0);assert.equal(box.value,'');
let root2=new N('div'),ui2=mountProtectedPricing({root:root2,crm:{request(){return new Promise(r=>{resolve=r})}},getLeads:async()=>[]});
ui2.dispose();resolve({version:1,catalogue:c});await new Promise(r=>setTimeout(r,0));
assert.equal(root2.children.length,0);
console.log('PASS protected pricing: authenticated request adapter, private catalogue render, server preview, dispose state, stale async response discarded');
