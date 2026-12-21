const themeButton=document.querySelector('#theme'),installButton=document.querySelector('#install');
const system=matchMedia('(prefers-color-scheme:dark)');
function paint(dark){
 document.documentElement.classList.toggle('dark',dark);
 document.querySelector('[name=theme-color]').content=dark?'#191c19':'#f5f3ef';
 themeButton.textContent=dark?'☀  Светлая тема':'☾  Тёмная тема';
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
