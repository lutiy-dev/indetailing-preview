import {config} from '../config.js';import {services} from '../api.js?v=3';import {enhanceSelect} from '../picker.js?v=3';import {settings} from './settings.js';
const get=id=>document.getElementById(id),form=get('requestForm'),button=get('submit'),message=get('message');let token='',widget=null,pendingId=null;
for(const [v,t] of Object.entries(services)){const o=document.createElement('option');o.value=v;o.textContent=t;get('services').append(o);}
enhanceSelect(get('services'),'Выберите услугу','service');
const clear=()=>{token='';button.disabled=true;if(widget!==null&&window.turnstile)window.turnstile.reset(widget);};
if(settings.enabled&&settings.sitekey){
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;
 script.onload=()=>{window.turnstile.ready(()=>{widget=window.turnstile.render('#captcha',{sitekey:settings.sitekey,action:'contact',theme:'light',size:'flexible',callback:value=>{token=value;button.disabled=false;message.textContent=''},'error-callback':()=>{token='';button.disabled=true;message.textContent='Проверка недоступна, попробуйте обновить страницу.'},'expired-callback':()=>{clear();message.textContent='Проверка истекла, повторите.'}});});};
 script.onerror=()=>{message.textContent='Не удалось загрузить защиту. Отправка отключена.';};document.head.append(script);
}
form.onsubmit=async e=>{e.preventDefault();if(!settings.enabled||!token)return;button.disabled=true;const x=Object.fromEntries(new FormData(form));pendingId??=crypto.randomUUID();const payload={...x,request_id:pendingId,length_cm:x.length_cm===''?null:Number(x.length_cm),width_cm:x.width_cm===''?null:Number(x.width_cm),consent:x.consent==='on',synthetic:true,turnstile_token:token};
 try{const r=await fetch(settings.endpoint,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});let result=await r.json();if(!r.ok||result.request_id!==pendingId)throw Error(result.error||'Сохранение не подтверждено');message.textContent='Тестовая заявка подтверждена: '+result.request_id;pendingId=null;form.reset();}catch(err){message.textContent=err.message;}finally{clear();}};
