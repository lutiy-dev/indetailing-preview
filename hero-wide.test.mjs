import {readFileSync} from 'node:fs';import vm from 'node:vm';import {test} from 'node:test';import assert from 'node:assert/strict';
const source=readFileSync(new URL('app.js',import.meta.url),'utf8');const code=source.slice(source.indexOf("const film=document.querySelector('#film')"),source.indexOf('\nconst paths=['));
function fixture({portrait=false,reduced=false,saveData=false}={}){
 let onVisibility;let observer;const classes=new Set(),attrs={};const hero={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
 let film={paused:true,hidden:false,error:null,closest:()=>hero,getAttribute:n=>attrs[n]??null,removeAttribute:n=>delete attrs[n],load(){this.error=null},play(){this.paused=false;this.onplaying?.();return Promise.resolve()},pause(){this.paused=true;this.onpause?.()}};
 Object.defineProperty(film,'src',{get:()=>attrs.src??'',set:v=>{attrs.src=v;film.error=null}});
 let motion={hidden:true,classList:{toggle(){}},setAttribute(){}};
 const p={matches:portrait},r={matches:reduced},doc={hidden:false,querySelector:s=>s==='#film'?film:motion,addEventListener:(t,fn)=>onVisibility=fn};
 const io=class {constructor(fn){observer=fn}observe(target){assert.equal(target,hero)}};
 vm.runInNewContext(code,{document:doc,matchMedia:q=>q.includes('portrait')?p:r,navigator:{connection:{saveData}},window:{IntersectionObserver:io},IntersectionObserver:io,Set});
 return {film,motion,p,r,doc,classes,visible:v=>observer([{isIntersecting:v}]),visibility:()=>onVisibility()};
}
test('desktop loads 16:9 only once visible',()=>{let f=fixture();assert.equal(f.film.src,'');f.visible(true);assert.equal(f.film.src,'hero-loop-wide-v1.mp4');assert.equal(f.film.paused,false);assert.ok(f.classes.has('wide-film-ready'))});
test('portrait keeps original source',()=>{let f=fixture({portrait:true});f.visible(true);assert.equal(f.film.src,'hero-loop-v2.mp4');assert.equal(f.classes.has('wide-film-ready'),false)});
test('rotation switches source',()=>{let f=fixture();f.visible(true);f.p.matches=true;f.p.onchange();assert.equal(f.film.src,'hero-loop-v2.mp4');assert.equal(f.classes.has('wide-film-ready'),false);f.p.matches=false;f.p.onchange();assert.equal(f.film.src,'hero-loop-wide-v1.mp4')});
test('reduced motion no source until user explicitly plays',()=>{let f=fixture({reduced:true});f.visible(true);assert.equal(f.film.src,'');assert.equal(f.motion.hidden,false);f.motion.onclick();assert.equal(f.film.src,'hero-loop-wide-v1.mp4')});
test('saveData prevents preload and playback',()=>{let f=fixture({saveData:true});f.visible(true);assert.equal(f.film.src,'');assert.equal(f.film.paused,true)});
test('pause preference survives rotation',()=>{let f=fixture();f.visible(true);f.motion.onclick();assert.equal(f.film.paused,true);f.p.matches=true;f.p.onchange();assert.equal(f.film.src,'');assert.equal(f.film.paused,true)});
test('hidden tab and offscreen pause',()=>{let f=fixture();f.visible(true);f.doc.hidden=true;f.visibility();assert.equal(f.film.paused,true);f.doc.hidden=false;f.visibility();assert.equal(f.film.paused,false);f.visible(false);assert.equal(f.film.paused,true)});
test('failed landscape leaves poster and recover on portrait',()=>{let f=fixture();f.visible(true);f.film.error={code:4};f.film.onerror();assert.equal(f.motion.hidden,true);assert.equal(f.classes.has('wide-film-ready'),false);f.p.matches=true;f.p.onchange();assert.equal(f.film.src,'hero-loop-v2.mp4');assert.equal(f.film.hidden,false);assert.equal(f.motion.hidden,false)});
test('PWA cache versions sync and video not pre-cached',()=>{const i=readFileSync(new URL('index.html',import.meta.url),'utf8'),s=readFileSync(new URL('sw.js',import.meta.url),'utf8');for(let v of ['app.js?v=21','atelier.css?v=27']){assert.ok(i.includes(v));assert.ok(s.includes(v))}assert.ok(s.includes('indetail-preview-v44'));assert.ok(!s.includes('hero-loop-wide-v1.mp4'))});

test('desktop landscape crop anchors the entire bottom edge; mobile layout remains in the original rules',()=>{
 const css=readFileSync(new URL('atelier.css',import.meta.url),'utf8');
 const patch=css.slice(css.indexOf('/* LAB v40:'));assert.match(patch,/@media \(min-width:951px\) and \(orientation:landscape\)/);
 assert.match(patch,/min-height:max\(480px,min\(50vw,87svh\)\)/);assert.match(patch,/object-position:center bottom/);assert.match(patch,/linear-gradient\(180deg,transparent 36%/);
 for(const [width,height] of [[2037,1030],[1920,900],[1366,650],[1440,788]]){
  const old=Math.max(480,Math.min(height*.69,850)),next=Math.max(480,Math.min(width*.5,height*.87)),frame=width*9/16;
  assert.ok(next>=old);assert.ok(Math.min(next,frame)>Math.min(old,frame));
  const topCrop=Math.max(0,frame-next);assert.equal(topCrop+Math.min(next,frame),frame);
 }
});

test('wide poster and video share crop and overlay, portrait untouched',()=>{
 const css=readFileSync(new URL('atelier.css',import.meta.url),'utf8'),sw=readFileSync(new URL('sw.js',import.meta.url),'utf8');
 const patch=css.slice(css.indexOf('/* v41:'));
 assert.match(patch,/background-image:url\(hero-wide-poster-v1.webp\)/);
 assert.match(patch,/article::before,article.wide-film-ready::before/);
 assert.match(patch,/background-position:center bottom/);
 assert.ok(sw.includes('hero-wide-poster-v1.webp'));
 assert.ok(!sw.includes('hero-loop-wide-v1.mp4'));
});
