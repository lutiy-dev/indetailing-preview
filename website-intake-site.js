import {websiteChoices,encodeWebsiteDraft,makeWebsiteLead} from './website-intake-contract.js?v=1';
if(new URLSearchParams(location.search).get('lab-intake')==='1'){
 const byId=id=>document.getElementById(id),form=byId('request'),service=byId('service'),material=byId('material'),client=byId('client'),phone=byId('phone'),notice=byId('notice'),length=byId('lengthCm'),width=byId('widthCm'),button=form.querySelector('button:not([type="button"])');
 const id=crypto.randomUUID();
 const current=()=>({v:1,id,kind:Number(service.value),length:length.disabled||length.value===''?null:Number(length.value),width:width.disabled||width.value===''?null:Number(width.value)});
 function sync(){
  const kind=Number(service.value),c=websiteChoices[kind];if(!c)return;
  const sample=makeWebsiteLead({v:1,id,kind,length:null,width:null});
  client.value=sample.client_name;phone.value=sample.phone;material.value=sample.material;
 }
 [client,phone,material].forEach(x=>{x.readOnly=true});
 if(length.value===''&&width.value===''){length.value='240';width.value='90'}
 const legal=form.querySelector('.form-legal p');legal.textContent='LAB: только фиксированные вымышленные контакты. Заявка попадёт в тестовую CRM после входа и подтверждения администратором. Реальный приём не включён.';
 button.textContent='Передать тестовую заявку в CRM';
 document.querySelector('#calc small').textContent='СКВОЗНОЙ ТЕСТ · LAB';
 form.addEventListener('input',sync);document.addEventListener('click',()=>queueMicrotask(sync));sync();length.dispatchEvent(new Event('input',{bubbles:true}));
 form.onsubmit=e=>{
  e.preventDefault();try{
   if(!byId('demoConsent').checked)throw Error('Подтвердите тестовый режим');
   sync();const hash=encodeWebsiteDraft(current());
   const target=new URL('/indetailing-crm-preview/',location.origin);target.hash=hash.slice(1);
   location.assign(target.href);
  }catch(err){notice.textContent=err.message;}
 };
}
