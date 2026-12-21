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
 alert(location.protocol==='file:'?'Для установки откройте сайт через локальный сервер или HTTPS.':!isSecureContext?'Для установки нужен HTTPS.':/iPhone|iPad/.test(navigator.userAgent)?'Откройте «Поделиться» → «На экран Домой».':'Откройте меню Chrome ⋮ и выберите установку приложения или добавление на главный экран. На компьютере проверьте также значок установки в адресной строке.')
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
const portrait=matchMedia('(max-width:950px) and (orientation:portrait)');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let visible=false, manual=null;
function updateFilm(){
 const wanted=manual??!(reduced.matches||navigator.connection?.saveData);
 motion.hidden=!portrait.matches||!!film.error;
 if(visible && portrait.matches && wanted && !document.hidden && !film.error){
   if(!film.src) film.src='hero.mp4';
   film.play().catch(e=>{if(e.name!=='AbortError') showControl()});
 }else film.pause();
 showControl();
}
function showControl(){
 motion.classList.toggle('play',film.paused);
 motion.setAttribute('aria-label',film.paused?'Воспроизвести видео':'Приостановить видео');
}
motion.onclick=()=>{manual=film.paused;updateFilm()};
film.onplaying=film.onpause=showControl;
film.onerror=()=>{film.hidden=true;motion.hidden=true};
portrait.onchange=updateFilm;
reduced.onchange=()=>{manual=null;updateFilm()};
document.addEventListener('visibilitychange',updateFilm);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;updateFilm()}).observe(film);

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
const choices=services.map((name,i)=>{
 const symbol=icon(paths[i]);
 list.children[i].querySelector('summary').insertAdjacentHTML('afterbegin',symbol);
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
list.querySelector("details p").insertAdjacentHTML("afterend",`<figure class="layers">
<figcaption>Как устроена защита</figcaption>
<svg viewBox="0 0 320 158" role="img" aria-label="Схема слоёв покрытия над камнем">
<defs>
<pattern id="stone" patternUnits="userSpaceOnUse" width="160" height="100"><image href="hero.jpg" width="160" height="100" preserveAspectRatio="xMidYMid slice"/></pattern>
<linearGradient id="foil" x2="1" y2=".3"><stop stop-color="#ace4f5" stop-opacity=".17"/><stop offset=".44" stop-color="#fff" stop-opacity=".63"/><stop offset=".62" stop-color="#edfaff" stop-opacity=".12"/><stop offset="1" stop-color="#ddd" stop-opacity=".34"/></linearGradient>
</defs>
<g stroke-width=".7">
<path fill="#947862" stroke="none" d="M12 109l95 19 67-28v15l-67 29-95-20z"/>
<path fill="url(#stone)" stroke="#d3b890" d="M12 109l66-28 96 19-67 28z"/>
<path fill="#d2b474" fill-opacity=".4" stroke="#dab97e" d="M12 76l66-28 96 19-67 28z"/>
<path fill="url(#foil)" d="M12 43l66-28 96 19-67 28q-48-21-95-19z"/>
<path d="M150 40h48m-48 33h48m-48 33h48" opacity=".65"/>
</g>
<g fill="currentColor" stroke="none" font-size="13"><text x="205" y="44">Плёнка</text><text x="205" y="77">Клеевой слой</text><text x="205" y="110">Камень</text></g>
</svg>
Прозрачная плёнка повторяет форму столешницы. Через неё виден рисунок камня. Слои на схеме показаны без масштаба.
</figure>
`);
