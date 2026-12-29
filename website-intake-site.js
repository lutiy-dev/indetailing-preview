import {parseLabMarketing} from './marketing-tags.js?v=1';
import {websiteChoices,makeWebsiteLead} from './website-intake-contract.js?v=1';
import {takeCapability,createIntake} from './website-intake-transport.js?v=2';
import {config} from './admin/config.js';
const cap=takeCapability(location,history);
if(cap){
 const attribution=parseLabMarketing(location.search);
 const byId=id=>document.getElementById(id),form=byId('request'),service=byId('service'),material=byId('material'),client=byId('client'),phone=byId('phone'),notice=byId('notice'),length=byId('lengthCm'),width=byId('widthCm'),button=form.querySelector('button:not([type="button"])'),dialog=byId('labIntakeAck'), close=byId('labIntakeClose');
 // The initial UUID also generates visible synthetic contacts; no contacts cross the boundary.
 let id=crypto.randomUUID();const makeTransport=()=>createIntake({cap,config,fetcher:fetch.bind(window),uuid:()=>id,attribution});let transport=makeTransport();
 const current=()=>({kind:Number(service.value),length:length.disabled||length.value===''?null:Number(length.value),width:width.disabled||width.value===''?null:Number(width.value)});
 function sync(){const kind=Number(service.value),c=websiteChoices[kind];if(!c)return;const sample=makeWebsiteLead({v:1,id,kind,length:null,width:null});client.value=sample.client_name;phone.value=sample.phone;material.value=sample.material;}
 [client,phone,material].forEach(x=>{x.readOnly=true});if(!length.value&&!width.value){length.value='240';width.value='90'}
 form.querySelector('.form-legal p').textContent='Закрытый тест LAB. Только вымышленные контакты. Тестовые заявки сохраняются в CRM; реальный приём не включён.';
 button.textContent='Отправить тестовую заявку';document.querySelector('#calc small').textContent='СКВОЗНОЙ ТЕСТ · LAB';
 form.addEventListener('input',sync);document.addEventListener('click',()=>queueMicrotask(sync));sync();length.dispatchEvent(new Event('input',{bubbles:true}));
 let busy=false;const message=s=>{notice.textContent=s;notice.setAttribute('role','status')};
 button.addEventListener('click',e=>{if(!transport.done||busy)return;e.preventDefault();id=crypto.randomUUID();transport=makeTransport();service.value='0';length.value=length.parentElement?.hidden?'':'240';width.value=width.parentElement?.hidden?'':'90';byId('demoConsent').checked=false;sync();length.dispatchEvent(new Event('input',{bubbles:true}));button.type='submit';button.disabled=false;button.textContent='Отправить тестовую заявку';message('Новая тестовая заявка. Подтвердите тестовый режим.');});
 close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{notice.tabIndex=-1;notice.focus()});
 form.onsubmit=async e=>{e.preventDefault();if(busy||transport.done)return;if(!byId('demoConsent').checked){message('Подтвердите тестовый режим.');return}
  sync();busy=true;button.disabled=true;form.setAttribute('aria-busy','true');message('Сохраняем тестовую заявку…');
  try{const ack=await transport.submit(current());byId('labIntakeId').textContent=ack.request_id;message('Тестовая заявка сохранена в CRM.');if(typeof dialog.showModal==='function')dialog.showModal();button.type='button';button.textContent='Новая тестовая заявка';}
  catch(err){const code=err.message;if(code==='LAB_HTTP_400'){message('Проверьте тестовые размеры и повторите. Данные не очищены.')}else if(code==='LAB_HTTP_403'){message('Ссылка LAB недействительна или истекла. Данные сохранены в форме.')}else if(code==='LAB_RETRY_CHANGED'){message('Результат предыдущей попытки неизвестен. Верните прежнюю услугу и размеры и повторите отправку, чтобы не создать дубль.')}else if(code==='LAB_HTTP_409'){message('Конфликт тестовой заявки. Не отправляйте её заново с другой ссылкой; проверьте CRM.')}else{message('Не удалось подтвердить сохранение. Данные остались в форме. Повторите без изменения полей.');}}
  finally{busy=false;button.disabled=false;form.removeAttribute('aria-busy')}
 };
}
