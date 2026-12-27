import test from 'node:test';import assert from 'node:assert/strict';import {fetchPublicGallery} from './public-gallery.js';
const cfg={url:'https://example.test',publishableKey:'sb_publishable_test'};
const a={id:'00000000-0000-4000-8000-000000000001',title:'Процесс',caption:'Описание',alt:'Фото',category:'interior',phase:'result',width:960,height:1280};
const bytes='/9j/2Q==';
test('public gallery uses approved RPC only, no authentication session, no local fallback',async()=>{
 const calls=[];const f=async(url,o)=>{calls.push([url,o]);return {ok:true,json:async()=>url.endsWith('public_list')?[a]:bytes}};
 const r=await fetchPublicGallery(cfg,f);assert.equal(r.length,1);assert.equal(r[0].id,a.id);assert.equal(r[0].bytes,bytes);assert.equal(calls.length,2);assert.ok(calls.every(([u,o])=>u.includes('/rpc/crm_gallery_public_')&&o.credentials==='omit'&&o.cache==='no-store'&&!o.headers.Authorization));
 const empty=await fetchPublicGallery(cfg,async()=>({ok:true,json:async()=>[]}));assert.deepEqual(empty,[]);
});
test('bad data, duplicate IDs, revoked item or invalid image fail safely',async()=>{
 await assert.rejects(fetchPublicGallery(cfg,async(url)=>({ok:true,json:async()=>url.endsWith('public_list')?[a]:null})),/GALLERY_IMAGES_UNAVAILABLE/);
 await assert.rejects(fetchPublicGallery(cfg,async()=>({ok:true,json:async()=>[a,a]})),/INVALID_GALLERY/);
 await assert.rejects(fetchPublicGallery(cfg,async()=>({ok:false,status:500})),/GALLERY_HTTP/);
});
