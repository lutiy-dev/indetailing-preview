/* Integration candidate: same CrmClient, no stored token or extra backend keys */
export async function mutateCard(crm,record,action,patch={}) {
 if (!record?.request_id || !record.updated_at) throw Error('Обновите карточку перед изменением');
 let response;try{response=await crm.request('/rest/v1/rpc/crm_mutate_card','POST',{p_id:record.request_id,p_expected:record.updated_at,p_action:action,p_patch:patch})}catch(e){if(e.status===409||e.status===400)throw Error('Изменение не сохранено: проверьте актуальность карточки, уникальность телефона и допустимость изменений. Обновите список.');throw e}
 const result=Array.isArray(response)?(response.length===1?response[0]:null):response;
 if(!result || result.request_id!==record.request_id) throw Error('Изменение не подтверждено');
 return result;
}
const el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x};
export function buildCardActions({crm,record,services,enhanceSelect,onSaved,onError}){
 const row=el('div');row.className='toolbar';
 function panel(title,content,onSubmit,label){
  const dialog=el('dialog');dialog.className='lead';dialog.setAttribute('aria-label',title);
  const form=el('form');form.append(el('h2',title),content);
  const buttons=el('div');buttons.className='toolbar';const submit=el('button',label),cancel=el('button','Отмена');cancel.type='button';cancel.className='secondary';buttons.append(submit,cancel);form.append(buttons);dialog.append(form);document.body.append(dialog);
  cancel.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.addEventListener('cancel',e=>{if(submit.disabled)e.preventDefault()});
  form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;cancel.disabled=true;try{await onSubmit(new FormData(form));dialog.close();await onSaved()}catch(err){onError(err);const p=el('p',err.message);p.setAttribute('role','alert');form.append(p)}finally{submit.disabled=false;cancel.disabled=false}};
  dialog.showModal();
 }
 const edit=el('button','Редактировать');edit.type='button';edit.className='secondary';
 edit.onclick=()=>{const fields=el('div');fields.className='fields';
 for(const [name,title] of [['client_name','Имя клиента'],['phone','Телефон'],['service','Услуга'],['material','Материал'],['length_cm','Длина, см'],['width_cm','Ширина, см'],['note','Комментарий']]){
  const l=el('label',title),input=el(name==='service'?'select':name==='note'?'textarea':'input');input.name=name;
  if(name==='service')for(const [v,t] of Object.entries(services)){const o=el('option',t);o.value=v;input.append(o)}
  if(name.endsWith('_cm')){input.type='number';input.min='0.1';input.max='100000';input.step='any'}
  if(name==='phone'){input.type='tel';input.maxLength=32}
  if(name==='client_name')input.maxLength=120;
  if(name==='material')input.maxLength=120;
  if(name==='note')input.maxLength=2000;
  input.required=['client_name','phone','service'].includes(name);input.value=record[name]??'';l.append(input);fields.append(l)}
 panel('Редактировать заявку',fields,async data=>{const p=Object.fromEntries(data);for(const k of ['length_cm','width_cm'])p[k]=p[k]===''?null:Number(p[k]);await mutateCard(crm,record,'edit',p)},'Сохранить');
 enhanceSelect(fields.querySelector('select'),'Услуга','service');
 };
 const archive=el('button',record.archived_at?'Восстановить':'В архив');archive.type='button';archive.className='secondary';archive.onclick=()=>{const fields=el('div');if(record.archived_at){fields.append(el('p','Вернуть заявку в активный список без изменения статуса.'));panel('Восстановить заявку',fields,()=>mutateCard(crm,record,'restore'),'Восстановить')}else{const l=el('label','Причина архивирования'),inp=el('textarea');inp.name='reason';inp.required=true;inp.maxLength=500;l.append(inp);fields.append(el('p','История и статус сохранятся.'),l);panel('Переместить в архив',fields,d=>mutateCard(crm,record,'archive',{reason:d.get('reason')}),'В архив')}};
 row.append(edit,archive);
 return row;
}
export function archiveFilter(records,mode='active'){return records.filter(r=>mode==='all'||(mode==='archived'?!!r.archived_at:!r.archived_at))}
