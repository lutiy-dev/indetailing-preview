(function(){
 const root=document.documentElement,key='indetailing.crm.theme.v1';
 let saved;try{saved=localStorage.getItem(key)}catch{}
 const preferred=saved==='light'||saved==='dark'?saved:(globalThis.matchMedia?.('(prefers-color-scheme: light)')?.matches?'light':'dark');
 function set(theme){root.dataset.theme=theme;const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.content=theme==='dark'?'#191c19':'#4b352a';const button=document.getElementById('themeToggle');if(button){button.textContent=theme==='dark'?'☀ Светлая тема':'☾ Тёмная тема';button.setAttribute('aria-label',theme==='dark'?'Включить светлую тему':'Включить тёмную тему');button.setAttribute('aria-pressed',String(theme==='dark'))}}
 set(preferred);
 document.addEventListener('DOMContentLoaded',()=>{set(root.dataset.theme);document.getElementById('themeToggle').onclick=()=>{const theme=root.dataset.theme==='dark'?'light':'dark';set(theme);try{localStorage.setItem(key,theme)}catch{}}});
})();
