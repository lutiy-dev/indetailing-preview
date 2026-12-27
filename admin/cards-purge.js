const el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x};
export async function verifySynthetic(crm,record,attest){
 if(!record?.archived_at||!record.request_id||!record.updated_at||attest!=='SYNTHETIC '+record.request_id)throw Error('Требуется подтверждение синтетической архивной заявки');
 const response=await crm.request('/rest/v1/rpc/crm_verify_synthetic_card','POST',{p_id:record.request_id,p_expected:record.updated_at,p_attest:attest});
 const result=Array.isArray(response)?(response.length===1?response[0]:null):response;
 if(result?.request_id!==record.request_id||result.synthetic_verified!==true)throw Error('Подтверждение сервером не получено');return result;
}
export async function purgeArchived(crm,record,confirmed,typed){
 if(!record?.archived_at||!record.synthetic_verified||!record.request_id||!record.updated_at||confirmed!==true||typed!=='DELETE '+record.request_id||!['NEW','CONTACTED','QUOTE','LOST'].includes(record.status))throw Error('Удаление этой заявки не разрешено');
 const response=await crm.request('/rest/v1/rpc/crm_purge_archived_card','POST',{p_id:record.request_id,p_expected:record.updated_at,p_reason:'ERRONEOUS_TEST',p_confirm:confirmed,p_confirm_text:typed});
 if(response!==record.request_id)throw Error('Удаление не подтверждено сервером');return response;
}
export function buildPurgeActions({crm,record,onSaved,onError}){
 const row=el('div');row.className='toolbar';
 if(!record.archived_at||!['NEW','CONTACTED','QUOTE','LOST'].includes(record.status))return row;
 const verify=!record.synthetic_verified;const b=el('button',verify?'Подтвердить учебную заявку':'Удалить ошибочную заявку навсегда');b.type='button';b.className='secondary';
 b.onclick=()=>{const dialog=el('dialog');dialog.className='lead';dialog.setAttribute('aria-label',b.textContent);
 const form=el('form'),code=(verify?'SYNTHETIC ':'DELETE ')+record.request_id;
 form.append(el('h2',b.textContent),el('p',verify?'Подтверждаю: данные заявки полностью вымышленные. Не подтверждайте реальные данные.':'Безвозвратно удаляется только ошибочная вымышленная заявка. Журнал и клиентская карточка сохранятся. Заказы с финансовыми связями защищены.'),el('p','Введите: '+code));
 const label=el('label','Точный код подтверждения'),inp=el('input');inp.name='code';inp.required=true;inp.autocomplete='off';label.append(inp);form.append(label);
 const check=el('input');check.type='checkbox';check.required=true;const c=el('label');c.className='check';c.append(check,document.createTextNode(verify?' Я проверил: это только вымышленные данные':' Я понимаю, что заявка будет удалена навсегда'));form.append(c);
 const submit=el('button',verify?'Подтвердить':'Удалить навсегда'),cancel=el('button','Отмена');cancel.type='button';cancel.className='secondary';form.append(submit,cancel);dialog.append(form);document.body.append(dialog);dialog.onclose=()=>dialog.remove();cancel.onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(submit.disabled)e.preventDefault()});
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=cancel.disabled=true;try{if(inp.value!==code||!check.checked)throw Error('Введите код точно и подтвердите действие');if(verify)await verifySynthetic(crm,record,inp.value);else await purgeArchived(crm,record,check.checked,inp.value);dialog.close();await onSaved()}catch(err){const p=el('p',err.message+' Проверьте статус, историю и связи заявки.');p.setAttribute('role','alert');form.append(p);onError(err)}finally{submit.disabled=cancel.disabled=false}};
 dialog.showModal();
 };row.append(b,el('small',verify?'Сначала явная проверка, затем отдельное удаление.':'Только ошибочная вымышленная заявка; требуется повторное подтверждение.'));
 return row;
}
