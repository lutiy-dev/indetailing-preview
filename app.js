const themeButton=document.querySelector('#theme'),installButton=document.querySelector('#install');
const system=matchMedia('(prefers-color-scheme:dark)');
function paint(dark){
 document.documentElement.classList.toggle('dark',dark);
 document.querySelector('[name=theme-color]').content=dark?'#191c19':'#f5f3ef';
 themeButton.setAttribute('aria-label',dark?'Светлая тема':'Тёмная тема');
 themeButton.innerHTML=icon(dark?'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1':'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z');
}
function sync(){paint((localStorage.getItem('indetail-theme')|| (system.matches?'dark':'light'))==='dark')}
sync();system.onchange=sync;
themeButton.onclick=()=>{
 localStorage.setItem('indetail-theme',document.documentElement.classList.contains('dark')?'light':'dark');sync()
};
let invitation;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();invitation=e});
window.addEventListener('appinstalled',()=>installButton.hidden=true);
installButton.hidden=matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
installButton.onclick=async()=>{
 if(invitation){const event=invitation;invitation=null;await event.prompt();return}
 const help=document.querySelector('#installHelp');document.querySelector('#installHelpText').textContent=(location.protocol==='file:'?'Для установки откройте сайт через локальный сервер или HTTPS.':!isSecureContext?'Для установки нужен HTTPS.':/iPhone|iPad/.test(navigator.userAgent)?'Откройте «Поделиться» → «На экран Домой».':'Откройте меню Chrome ⋮ и выберите установку приложения или добавление на главный экран. На компьютере проверьте также значок установки в адресной строке.');help.showModal()
};
if(location.protocol!=='file:'){
 const link=document.createElement('link');link.rel='manifest';link.href='app.webmanifest';document.head.append(link);
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
}
function markDock(){
 const active=document.querySelector('#calc').getBoundingClientRect().top<innerHeight*.38?
   (result.hidden?3:2):document.querySelector('#services').getBoundingClientRect().top<innerHeight*.38?1:0;
 document.querySelectorAll('#dock button').forEach((btn,i)=>{
   if(i===active)btn.parentNode.style.setProperty("--tab",i);
   if(i===active)btn.setAttribute('aria-current','location');
   else btn.removeAttribute('aria-current');
 });
}
window.addEventListener('scroll',markDock,{passive:true});
window.addEventListener('resize',markDock);
markDock();
const film=document.querySelector('#film'),motion=document.querySelector('#motion');
const hero=film.closest('article');
const portrait=matchMedia('(max-width:950px) and (orientation:portrait)');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let visible=false, manual=null, selected=null;
const failed=new Set();
const mediaSource=()=>portrait.matches?'hero-loop-v2.mp4':'hero-loop-wide-v1.mp4';
function updateFilm(){
 const source=mediaSource();
 if(source!==selected){
   film.pause();
   hero.classList.remove('wide-film-ready');
   film.hidden=false;
   if(film.getAttribute('src')){film.removeAttribute('src');film.load();}
   selected=source;
 }
 const wanted=manual??!(reduced.matches||navigator.connection?.saveData);
 motion.hidden=failed.has(source);
 if(visible && wanted && !document.hidden && !failed.has(source)){
   if(film.getAttribute('src')!==source){film.src=source;}
   film.play().catch(e=>{if(e.name!=='AbortError')showControl()});
 }else film.pause();
 showControl();
}
function showControl(){
 motion.classList.toggle('play',film.paused);
 motion.setAttribute('aria-label',film.paused?'Воспроизвести видео':'Приостановить видео');
}
function showReady(){
 if(!portrait.matches&&film.getAttribute('src')===mediaSource()&&!film.error)hero.classList.add('wide-film-ready');
}
motion.onclick=()=>{manual=film.paused;updateFilm()};
film.onplaying=()=>{showReady();showControl()};
film.onloadeddata=showReady;
film.onpause=showControl;
film.onerror=()=>{const src=film.getAttribute('src');if(!src||src!==mediaSource())return;failed.add(src);film.hidden=true;motion.hidden=true;hero.classList.remove('wide-film-ready')};
portrait.onchange=updateFilm;
reduced.onchange=()=>{manual=null;updateFilm()};
document.addEventListener('visibilitychange',updateFilm);
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;updateFilm()}).observe(hero);
else {visible=true;updateFilm()}

const paths=[
 'M3 9l5-5h13l-5 5H3v4h13l5-5V4M16 9v4M5 13v7m10-7v7m4-10v7',
 'M4 20V5q0-2 2-2h12q2 0 2 2v15H4Zm7-17v17M3 21h18M14 12l3-3m-3 7 3-3',
 'M10 21H6q-2 0-2-2V5q0-2 2-2h11q2 0 2 2v3M7 10l4-4m-3 8 3-3m6 0 5 2q0 6-5 9-5-3-5-9z',
 'M4 19V5q0-2 2-2h12q2 0 2 2v14H4ZM12 3v16m-3-9v2m6-2v2M6 19v2m12-2v2',
 'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9Zm8-2q0 4-4 5 4 0 4 4 1-4 4-4-3-1-4-5Z',
 'M9 15l6-6m-4-2 2-2a4.25 4.25 0 0 1 6 6l-2 2m-4 4-2 2a4.25 4.25 0 0 1-6-6l2-2'
];
function icon(path){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'}
const picker=document.querySelector('#picker'), trigger=document.querySelector('#pick');
const serviceImages = [
 ['marble.webp', 'Мастер ракелем разглаживает плёнку на мраморе'],
 ['windows.webp', 'Панорамные окна с тонировкой и видом на озеро'],
 ['glass.webp', 'Образец стекла с трещинами под прозрачной плёнкой'],
 ['cabinet.webp', 'Плёнка на скруглённом углу деревянного фасада'],
 ['velvet.webp', 'Чистка бордовой обивки прозрачной насадкой экстрактора']
];
const choices=services.map((name,i)=>{
 const symbol=icon(paths[i]);
 list.children[i].querySelector('summary').insertAdjacentHTML('afterbegin',symbol);
 if(serviceImages[i]){
  const [src,alt]=serviceImages[i];
  const card=list.children[i],photo=new Image(1448,1086),status=document.createElement('p');
  photo.alt=alt;
  photo.className='service-photo';
  photo.loading='eager';
  photo.decoding='async';
  photo.hidden=true;
  status.className='service-photo-status';
  status.setAttribute('role','status');
  status.hidden=true;
  let pending=false,loaded=false;
  function loadPhoto(){
   if(!card.open||pending||loaded)return;
   pending=true;status.textContent='Загружаем фотографию…';status.hidden=false;
   photo.src=src;
  }
  photo.onload=()=>{pending=false;loaded=true;status.hidden=true;photo.hidden=false};
  photo.onerror=()=>{pending=false;photo.hidden=true;status.textContent='Фото пока недоступно. Откройте карточку повторно.'};
  card.querySelector('summary').after(status,photo);
  card.addEventListener('toggle',loadPhoto);
  loadPhoto();
 }
 const btn=document.createElement('button');
 btn.innerHTML=symbol+'<span>'+name+'</span>'+icon('M5 12l5 5L20 6');
 btn.onclick=()=>{service.value=i;update();picker.close()};
 picker.append(btn);
 return btn
});
trigger.onclick=()=>{
 choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===service.selectedIndex)));
 picker.showModal(); choices[service.selectedIndex].focus()
};
picker.onclick=e=>{
 if(e.target!==picker)return;
 const r=picker.getBoundingClientRect();
 if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)picker.close()
};
const tabs=[
 'M3 11q0-1 .9-1.8l6.5-5.5q1.6-1.4 3.2 0l6.5 5.5Q21 10 21 11v7q0 3-3 3h-3v-6a3 3 0 0 0-6 0v6H6q-3 0-3-3z',
 'M5 3h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm11 0h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2V5q0-2 2-2ZM5 14h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2v-3q0-2 2-2Zm11 0h3q2 0 2 2v3q0 2-2 2h-3q-2 0-2-2v-3q0-2 2-2Z',
 'M8 2.5h8q4 0 4 4v11q0 4-4 4H8q-4 0-4-4v-11q0-4 4-4ZM8 7h8M8 12h.2M12 12h.2M16 12h.2M8 16h.2M12 16h.2M16 16h.2',
 'M12 4H8Q3 4 3 9v7q0 5 5 5h7q5 0 5-5v-4M9 15l1-4 8-8q1-1 2 0l1 1q1 1 0 2l-8 8Z'
];
document.querySelectorAll('#dock button').forEach((b,i)=>b.querySelector('svg').outerHTML=icon(tabs[i]));
document.querySelectorAll('#protection dt').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(paths[el.dataset.symbol])));
function revealControl(el){
 if(!matchMedia('(max-width:950px)').matches || !el) return;
 const vv=window.visualViewport;
 const limit=Math.min(document.getElementById('dock').getBoundingClientRect().top,vv?vv.height+vv.offsetTop:innerHeight)-14;
 const box=el.getBoundingClientRect();
 const delta=Math.min(box.bottom-limit,box.top-72);
 if(delta>0) window.scrollBy({top:delta,behavior:'instant'});
}
list.addEventListener('toggle',e=>{
 if(e.target.open) requestAnimationFrame(()=>revealControl(e.target));
},true);
function revealField(){
 const field=document.querySelector('#request :focus');
 if(field) requestAnimationFrame(()=>{ if(field.getBoundingClientRect().top < innerHeight) revealControl(field); });
}
document.getElementById('request').addEventListener('focusin',revealField);
window.visualViewport?.addEventListener('resize',revealField);

function setupBrands(){
 const block=document.querySelector('#brands'), control=document.querySelector('#brand-motion');
 let paused=reduced.matches, visible=false, frame=0, last=0, drag=null, resume=0, optIn=false, wasWide=null;
 const desktop=matchMedia('(min-width:951px)');
 const canMove=()=>!reduced.matches||(desktop.matches&&optIn);
 const tracks=Array.from(block.querySelectorAll('.rail'),(rail,i)=>({
  rail, list:rail.firstElementChild, direction:i?1:-1, offset:i?-125:0
 }));
 const secondItems=Array.from(tracks[1].list.children);
 const activeTracks=()=>desktop.matches?[tracks[0]]:tracks;
 function draw(t){
  if(!t.width)return;
  t.offset=((t.offset%t.width)-t.width)%t.width;
  t.rail.querySelectorAll('ul').forEach(el=>el.style.transform='translate3d('+(Math.round(t.offset*devicePixelRatio)/devicePixelRatio)+'px,0,0)');
 }
 function layout(){
  const wide=desktop.matches;
  for(const t of tracks){
   t.rail.querySelectorAll('ul[aria-hidden]').forEach(el=>el.remove());
   t.list.style.transform='';
   t.width=0;
  }
  if(wide!==wasWide){
   secondItems.forEach(el=>(wide?tracks[0].list:tracks[1].list).append(el));
   tracks[1].rail.hidden=wide;
   block.classList.toggle('single-brand-row',wide);
   wasWide=wide;
  }
  block.classList.toggle('moving',canMove());
  control.hidden=reduced.matches&&!wide;
  refreshControl();
  for(const t of activeTracks()){
   if(!canMove())continue;
   t.width=t.list.getBoundingClientRect().width;
   if(!t.width)continue;
   for(let i=0;i<Math.ceil(t.rail.clientWidth/t.width);i++){
    const copy=t.list.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    t.rail.append(copy);
   }
   draw(t);
  }
  syncMotion();
 }
 function refreshControl(){
  control.setAttribute('aria-label',paused?'Запустить движение логотипов':'Остановить движение логотипов');
  control.querySelector('path').setAttribute('d',paused?'M7 5l11 7-11 7Z':'M9 6v12m6-12v12');
 }
 function tick(now){
  const dt=Math.min(100,now-last);last=now;
  if(now>=resume) for(const t of activeTracks()){
   t.offset+=t.direction*dt*.019;
   draw(t);
  }
  frame=requestAnimationFrame(tick);
 }
 function syncMotion(){
  cancelAnimationFrame(frame);
  if(!paused && !drag && visible && !document.hidden && canMove()){
   last=performance.now();frame=requestAnimationFrame(tick);
  }
 }
 control.onclick=()=>{
  if(reduced.matches&&desktop.matches&&!optIn){optIn=true;paused=false;layout();return}
  paused=!paused;resume=0;refreshControl();syncMotion();
 };
 for(const t of tracks){
  t.rail.onpointerdown=e=>{
   if(!canMove()||!e.isPrimary||e.button!==0||drag)return;
   t.rail.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX};syncMotion();
  };
  t.rail.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   t.offset+=e.clientX-drag.x;drag.x=e.clientX;draw(t);
  };
  t.rail.onlostpointercapture=e=>{
   if(drag?.id!==e.pointerId)return;
   drag=null;resume=performance.now()+1400;syncMotion();
  };
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncMotion()}).observe(block);
 document.addEventListener('visibilitychange',syncMotion);
 reduced.addEventListener('change',()=>{optIn=false;if(reduced.matches)paused=true;layout()});
 desktop.addEventListener('change',()=>{if(!desktop.matches&&reduced.matches){optIn=false;paused=true}layout()});
 new ResizeObserver(layout).observe(block);
 layout();
}
setupBrands();

const diagram=document.querySelector('.film-art');
const note=document.querySelector('#layer-note');
const hint=note.textContent;
const pins=diagram.querySelectorAll('button');
// Overlap all variants in a single grid cell so the tallest sets the height.
const message=document.createElement('span');
message.textContent=hint;
note.replaceChildren(message);
for(const text of [hint,...Array.from(pins,pin=>pin.dataset.note)]){
 const measure=document.createElement('span');
 measure.setAttribute('aria-hidden','true');
 measure.textContent=text;
 note.append(measure);
}
pins.forEach(pin=>pin.onclick=()=>{
 const select=pin.getAttribute('aria-pressed')!=='true';
 pins.forEach(other=>other.setAttribute('aria-pressed',String(select&&other===pin)));
 message.textContent=select?pin.dataset.note:hint;
 if(select) requestAnimationFrame(()=>revealControl(note));
});
new IntersectionObserver(([entry],observer)=>{
 if(entry.isIntersecting){
  diagram.classList.add('reveal-layers');
  observer.disconnect();
 }
},{threshold:.32}).observe(diagram);

// Calculator-only decorative light; one passive scroll listener, one RAF only while visible.
(() => {
 const layers = [{el:document.querySelector('#calc'),amp:24}].filter(x=>x.el);
 if(!layers.length||!('IntersectionObserver' in window))return;
 let raf=0;
 const enabled=()=>!reduced.matches&&!navigator.connection?.saveData&&!document.hidden;
 const clear=()=>{if(raf)cancelAnimationFrame(raf);raf=0;layers.forEach(({el})=>el.style.removeProperty('--indetail-glow'))};
 const update=()=>{raf=0;if(!enabled()){clear();return}const view=window.innerHeight||1;
  for(const item of layers){if(!item.visible)continue;const rect=item.el.getBoundingClientRect();
   const progress=Math.max(-1,Math.min(1,(view/2-rect.top-rect.height/2)/view));
   item.el.style.setProperty('--indetail-glow',`${Math.round(progress*item.amp)}px`);
  }
 };
 const schedule=()=>{if(!enabled()){clear();return}if(!raf&&layers.some(x=>x.visible))raf=requestAnimationFrame(update)};
 const observer=new IntersectionObserver(entries=>{for(const entry of entries){const item=layers.find(x=>x.el===entry.target);if(item){item.visible=entry.isIntersecting;if(!item.visible)item.el.style.removeProperty('--indetail-glow')}}schedule()});
 layers.forEach(({el})=>observer.observe(el));
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule,{passive:true});
 reduced.addEventListener('change',schedule);
 document.addEventListener('visibilitychange',schedule);
 navigator.connection?.addEventListener?.('change',schedule);
})();

