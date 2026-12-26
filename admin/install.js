(() => {
 const button=document.getElementById('installCrm'),help=document.getElementById('installCrmHelp');
 let invitation=null;
 function installed(){return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
 function hideIfInstalled(){if(installed()){button.hidden=true;help.hidden=true}}
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();invitation=e;button.hidden=false});
 window.addEventListener('appinstalled',()=>{invitation=null;help.textContent='Приложение установлено.';button.hidden=true;help.hidden=false});
 button.addEventListener('click',async()=>{
  if(installed()){hideIfInstalled();return}
  if(invitation){const prompt=invitation;invitation=null;try{await prompt.prompt();const choice=await prompt.userChoice;help.textContent=choice.outcome==='accepted'?'Установка подтверждена.':'Установку можно повторить из меню браузера.'}catch{help.textContent='Установите CRM через меню браузера.'}}
  else{help.textContent=/iPhone|iPad|iPod/.test(navigator.userAgent)?'Safari: Поделиться → На экран «Домой».':'В меню браузера выберите «Установить приложение» или «Добавить на главный экран».'}
  help.hidden=false;
 });
 hideIfInstalled();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
})();
