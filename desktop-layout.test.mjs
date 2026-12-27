import {readFileSync} from 'node:fs';import vm from 'node:vm';import {test} from 'node:test';import assert from 'node:assert/strict';
const app=readFileSync(new URL('app.js',import.meta.url),'utf8'),html=readFileSync(new URL('index.html',import.meta.url),'utf8'),css=readFileSync(new URL('atelier.css',import.meta.url),'utf8');
function fixture(wide,reducedMotion){
 let raf=0;
 class E{constructor(name){this.name=name;this.children=[];this.style={};this.hidden=false;this.attrs={};this.clientWidth=900;this.classes=new Set();this.classList={toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)}}
 append(ch){if(ch.parent)ch.remove();ch.parent=this;this.children.push(ch)}
 remove(){const p=this.parent;if(p)p.children.splice(p.children.indexOf(this),1);this.parent=null}
 get firstElementChild(){return this.children[0]}
 setAttribute(n,v){this.attrs[n]=v}
 querySelectorAll(q){if(q==='ul')return this.children.filter(e=>e.name==='ul');if(q==='ul[aria-hidden]')return this.children.filter(e=>e.name==='ul'&&e.attrs['aria-hidden']);return []}
 cloneNode(){const c=new E(this.name);this.children.forEach(x=>c.append(x.cloneNode()));return c}
 getBoundingClientRect(){return{width:this.children.length*160}}
 }
 let rails=[new E('rail'),new E('rail')],lists=rails.map((r,i)=>{let l=new E('ul');for(let j=0;j<(i?6:7);j++)l.append(new E('li'));r.append(l);return l});
 let block=new E('block');block.querySelectorAll=()=>rails;let control=new E('button'),path=new E('path');control.querySelector=()=>path;
 let desktop={matches:wide,addEventListener(t,f){this.change=f}},reduced={matches:reducedMotion,addEventListener(t,f){this.change=f}};
 let doc={hidden:false,querySelector:s=>s==='#brands'?block:control,addEventListener(){}};
 let cb;class IO{constructor(f){cb=f}observe(){}}class RO{constructor(f){this.f=f}observe(){}}
 let start=app.indexOf('function setupBrands()'),end=app.indexOf('const diagram=',start);
 vm.runInNewContext(app.slice(start,end),{document:doc,matchMedia:()=>desktop,reduced,IntersectionObserver:IO,ResizeObserver:RO,devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame:()=>++raf,cancelAnimationFrame(){}});
 return {desktop,reduced,rails,lists,block,control,visible:()=>cb([{isIntersecting:true}]),get raf(){return raf}};
}
test('desktop: all 13 unique brand items form one track and second rail is hidden',()=>{let f=fixture(true,false);assert.equal(f.lists[0].children.length,13);assert.equal(f.lists[1].children.length,0);assert.equal(f.rails[1].hidden,true);assert.ok(f.block.classes.has('single-brand-row'));assert.ok(f.rails[0].children.length>1)});
test('resizing: original 7+6 items are restored on phone, repeatedly without duplication',()=>{let f=fixture(false,false);assert.deepEqual(f.lists.map(x=>x.children.length),[7,6]);for(let i=0;i<3;i++){f.desktop.matches=true;f.desktop.change();assert.deepEqual(f.lists.map(x=>x.children.length),[13,0]);f.desktop.matches=false;f.desktop.change();assert.deepEqual(f.lists.map(x=>x.children.length),[7,6]);assert.equal(f.rails[1].hidden,false)}});
test('reduced-motion: static desktop row, explicit play opt-in, next narrow viewport restores static mobile',()=>{let f=fixture(true,true);f.visible();assert.equal(f.raf,0);assert.equal(f.control.hidden,false);assert.ok(!f.block.classes.has('moving'));f.control.onclick();assert.ok(f.raf>0);assert.ok(f.block.classes.has('moving'));f.desktop.matches=false;f.desktop.change();assert.equal(f.control.hidden,true);assert.ok(!f.block.classes.has('moving'));assert.deepEqual(f.lists.map(x=>x.children.length),[7,6])});
test('desktop layout rules scoped and form/legal fields retained',()=>{let patch=css.slice(css.indexOf('/* LAB v40 — shared'));assert.match(patch,/@media\(min-width:951px\)/);assert.match(patch,/left:50%;top:50%;transform:translate\(-50%,-50%\)/);assert.match(patch,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);for(let id of ['service','material','lengthCm','widthCm','result','client','phone','demoConsent','notice'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);assert.ok(html.includes('noindex,nofollow'));assert.equal((html.match(/data-demo-repeat="true"/g)||[]).length,4)});
test('inline scripts compile, footer legal links and gallery manual play remain',()=>{let n=0;for(let m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){if(/src=|type="application\/ld\+json"/.test(m[1]))continue;new vm.Script(m[2]);n++}assert.ok(n>0);assert.ok(html.includes('legal/privacy.html'));assert.ok(html.includes('legal/consent.html'));assert.ok(html.includes('else if(!reduced.matches||desktop.matches){playing=true'));});

test('wide portfolio fills the outer grid, displays short captions, preserves all links and honest demo labels',()=>{
 const patch=css.slice(css.indexOf('/* v42:'));
 assert.match(patch,/@media\(min-width:951px\)/);assert.match(patch,/grid-column:1\/-1/);assert.match(patch,/figcaption\{display:flex/);
 assert.equal((html.match(/data-demo-repeat="true"/g)||[]).length,4);
 assert.equal((html.match(/aria-haspopup="dialog" href="portfolio\//g)||[]).length,6);
 assert.equal((html.match(/<span>Демо · LAB<\/span>/g)||[]).length,4);
 assert.ok(html.includes('works-toggle')&&html.includes('works-prev')&&html.includes('works-next'));
});

test('calculator guidance is optional, mode-aware and does not alter estimate formulas',()=>{
 assert.ok(html.includes('<h2>Узнать стоимость</h2>'));assert.equal((html.match(/aria-describedby="measureHint"/g)||[]).length,2);
 assert.ok(html.includes("document.getElementById('measureHint').hidden=partner||lengthCm.parentElement.hidden"));
 assert.ok(html.includes("lengthCm.value*widthCm.value/10000"));
 assert.ok(html.includes("Можно оставить заявку без размеров"));
 assert.ok(html.includes("quick?'Оставить заявку':'Узнать стоимость'"));
});

test('service photos request only on expanded card, then recover from network error',()=>{
 let photo,status,handler;class Img{constructor(){photo=this}set src(x){this.request=x}};const card={open:false,querySelector:()=>({after:(s)=>{status=s}}),addEventListener:(type,fn)=>{assert.equal(type,'toggle');handler=fn}};
 const snippet=app.slice(app.indexOf('if(serviceImages[i]){'),app.indexOf(' const btn=document.createElement',app.indexOf('if(serviceImages[i]){')));
 vm.runInNewContext(snippet,{serviceImages:[['marble.webp','photo']],i:0,list:{children:[card]},Image:Img,document:{createElement:()=>({setAttribute(){}})}});
 assert.equal(photo.request,undefined);assert.equal(photo.hidden,true);card.open=true;handler();assert.equal(photo.request,'marble.webp');assert.equal(photo.loading,'eager');assert.equal(status.hidden,false);
 photo.onerror();assert.equal(photo.hidden,true);assert.match(status.textContent,/недоступно/);card.open=false;handler();card.open=true;handler();photo.onload();assert.equal(photo.hidden,false);assert.equal(status.hidden,true);
});

test('light theme matches page surface for both static and moving hero, dark keeps its existing fade',()=>{
 const patch=css.slice(css.indexOf('/* v43:'));
 assert.match(patch,/html:not\(\.dark\) article::before,html:not\(\.dark\) article.wide-film-ready::before/);
 assert.match(patch,/var\(--milk\) 100%/);assert.match(patch,/article section\{color:var\(--ink\)/);
 assert.ok(css.includes('.dark article::before,.dark article.wide-film-ready::before'));assert.ok(css.includes('#191c19 100%'));
});

test('light hero retains more of the cleaning detail and still fades fully into page background',()=>{
 const patch=css.slice(css.indexOf('/* v43:'));
 const gradient=patch.match(/background:linear-gradient\(180deg,transparent (\d+)%,#f5f3ef([\da-f]{2}) 47%,#f5f3ef([\da-f]{2}) 65%,#f5f3ef([\da-f]{2}) 85%,var\(--milk\) 100%\)/i);
 assert.ok(gradient,'same light background endpoint and continuous stops');
 assert.ok(Number(gradient[1])>=35,'keep the middle of the frame clearer');
 assert.ok(parseInt(gradient[2],16)<=64,'at 47% no more than 25% white tint');
 assert.ok(parseInt(gradient[3],16)<=153,'at 65% no more than 60% white tint');
 assert.ok(parseInt(gradient[4],16)>=217,'strong blending near the bottom');
});

test('polished carbon is scoped to protection, with dark surface tokens and readable film in either theme',()=>{
 const patch=css.slice(css.indexOf('/* v45:'));
 assert.match(patch,/#protection\{[^}]*color:var\(--ink\)[^}]*background:[^;]*url\(carbon-polished\.webp\)/);
 assert.match(patch,/#protection\{[^}]*--ink:#efe6d6[^}]*--accent:#ebd5ad/);
 assert.match(patch,/#protection \.film-art:before\{filter:none;mix-blend-mode:screen\}/);
 assert.doesNotMatch(patch,/(?:#calc|#brands|article|#services)\s*\{/);
});
