/* Private request attachment UI — synthetic LAB only, no live adapter. */
export const LIMITS=Object.freeze({count:5,inputBytes:8*1024*1024,outputBytes:400000,pixels:12_000_000,edge:4096,outputEdge:1600});
const fail=message=>{throw Error(message)};
const get16=(a,i)=>a[i]*256+a[i+1];
const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
export function inspectImage(a,mime){
 if(!(a instanceof Uint8Array)||a.length<24||a.length>LIMITS.inputBytes)fail('Допустимо до 8 МБ на изображение');
 let width,height;
 if(mime==='image/png'){
  if(![137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v)||get16(a,8)!==0||get16(a,10)!==13||String.fromCharCode(...a.slice(12,16))!=='IHDR')fail('Неверная сигнатура PNG');
  const view=new DataView(a.buffer,a.byteOffset,a.byteLength);width=view.getUint32(16);height=view.getUint32(20);
 }else if(mime==='image/jpeg'){
  if(a[0]!==255||a[1]!==216||a[2]!==255)fail('Неверная сигнатура JPEG');
  let i=2;
  while(i<a.length){
   if(a[i++]!==255)fail('Неверная структура JPEG');
   while(i<a.length&&a[i]===255)i++;
   const mark=a[i++];if(mark===0xd9||mark===0xda)break;
   if(mark===0x01||mark>=0xd0&&mark<=0xd7)continue;
   if(i+1>=a.length)break;
   const length=get16(a,i);if(length<2||i+length>a.length)fail('Неверная структура JPEG');
   if(sof.has(mark)){if(length<8)fail('Неверные размеры JPEG');height=get16(a,i+3);width=get16(a,i+5);break}
   i+=length;
  }
 }else fail('Только JPEG или PNG');
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width>LIMITS.edge||height>LIMITS.edge||width*height>LIMITS.pixels)fail('Разрешение до 4096 px и 12 млн пикселей');
 return {width,height};
}
export async function normalizeLocal(file){
 if(!file||file.size>LIMITS.inputBytes)fail('Допустимо до 8 МБ');
 inspectImage(new Uint8Array(await file.arrayBuffer()),file.type);
 if(typeof createImageBitmap!=='function')fail('Браузер не поддерживает безопасную подготовку изображения');
 let bitmap;
 try{
  bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>LIMITS.pixels||Math.max(bitmap.width,bitmap.height)>LIMITS.edge)fail('Неверные размеры изображения');
  const factor=Math.min(1,LIMITS.outputEdge/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
  const context=canvas.getContext('2d',{alpha:false});if(!context)fail('Невозможно подготовить изображение');
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  let blob=null;
  for(const quality of [.84,.68,.5,.34]){blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));if(blob?.type==='image/jpeg'&&blob.size<=LIMITS.outputBytes)break}
  if(!blob||blob.type!=='image/jpeg'||blob.size>LIMITS.outputBytes)fail('Не удалось уложить фото в 400 КБ');
  // New canvas JPEG only; no filename, original bytes or metadata are passed to adapter.
  return blob;
 }finally{bitmap?.close()}
}
export const isCanonicalSynthetic=r=>r?.source==='LAB'&&!r.archived_at&&/^LAB (клиент|тест|вымышленный клиент)( [0-9]{1,3})?$/iu.test(r.client_name??'')&&/^\+10000000[0-9]{3}$/.test(r.phone??'');
const element=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
export function buildPhotoPanel({record,adapter=null,normalize=normalizeLocal,onError=()=>{}}){
 let previews=[],remote=[],loading=false,disposed=false,epoch=0;const eligible=isCanonicalSynthetic(record);
 const root=element('section'),title=element('h3','Фото заявки · LAB'),help=element('p','Только вымышленные фотографии. Не загружайте фото клиентов, людей, документов и адресов. До 5 изображений JPEG/PNG, по 8 МБ; отправка только с отдельным подтверждением.');
 const list=element('div'),status=element('p');status.setAttribute('role','status');
 const check=element('input');check.type='checkbox';const label=element('label');label.className='check';label.append(check,document.createTextNode(' Я подтверждаю, что изображения полностью вымышленные и согласен на обработку для учебной заявки'));
 const input=element('input');input.type='file';input.accept='image/jpeg,image/png';input.multiple=true;input.disabled=true;input.setAttribute('aria-label','Выберите вымышленные фото');
 const camera=element('input');camera.type='file';camera.accept='image/jpeg,image/png';camera.setAttribute('capture','environment');camera.setAttribute('aria-label','Снять вымышленный предмет камерой');camera.disabled=true;const cameraLabel=element('label','Камера (если поддерживается)');cameraLabel.append(camera);
 const save=element('button','Прикрепить выбранные фото');save.type='button';save.disabled=true;
 const reload=element('button','Обновить прикреплённые фото');reload.type='button';reload.className='secondary';reload.disabled=!adapter;
 const clearUrls=items=>{for(const p of items)URL.revokeObjectURL(p.url)};
 const err=e=>{status.textContent=e.message;onError(e)};
 function sync(){input.disabled=disposed||loading||!eligible||!check.checked||previews.length+remote.length>=LIMITS.count;camera.disabled=input.disabled;check.disabled=disposed||loading||!eligible;save.disabled=disposed||loading||!eligible||!adapter||!check.checked||!previews.length;reload.disabled=disposed||loading||!adapter;list.replaceChildren();for(const [i,p] of [...remote,...previews].entries()){
  const entry=element('article'),img=element('img');img.src=p.url;img.alt='Учебное фото '+(i+1);img.loading='lazy';img.className='crm-photo-thumb';
  const del=element('button',p.remote?'Удалить прикреплённое фото':'Убрать из выбора');del.type='button';del.className='secondary';del.disabled=loading||(p.remote&&!p.own);
  if(p.remote){let typed=null;del.onclick=async()=>{if(!typed){const hint=element('label','Введите DELETE '+p.id);typed=element('input');typed.autocomplete='off';hint.append(typed);entry.append(hint);del.textContent='Подтвердить удаление фотографии';typed.focus();return}if(typed.value!=='DELETE '+p.id){err(Error('Введите код точно'));return}loading=true;sync();try{await adapter.delete(record.request_id,p.id,typed.value);await refresh()}catch(e){err(e)}finally{loading=false;sync()}}}
  else del.onclick=()=>{URL.revokeObjectURL(p.url);previews=previews.filter(x=>x!==p);sync()};
  entry.append(img,del);list.append(entry);
 }}
 async function refresh(){if(!adapter||disposed)return;const op=++epoch,items=await adapter.list(record.request_id);if(disposed||op!==epoch)return;if(!Array.isArray(items)||items.length>LIMITS.count)fail('Неверный список фото');
  const next=[];try{for(const item of items){const blob=await adapter.read(record.request_id,item.id);if(disposed||op!==epoch)return;if(!(blob instanceof Blob)||blob.type!=='image/jpeg'||blob.size>LIMITS.outputBytes)fail('Неверный ответ изображения');next.push({id:item.id,url:URL.createObjectURL(blob),remote:true,own:item.own===true})}
  clearUrls(remote);remote=next.splice(0);sync()}finally{clearUrls(next)}}
 check.onchange=()=>{if(!check.checked){clearUrls(previews);previews=[]}sync()};
 const choose=async source=>{const files=Array.from(source.files??[]);source.value='';if(!eligible||!check.checked||disposed)return;if(files.length+previews.length+remote.length>LIMITS.count){err(Error('Не более 5 изображений'));return}loading=true;sync();try{for(const file of files){const blob=await normalize(file);if(disposed||!check.checked)break;previews.push({blob,url:URL.createObjectURL(blob),id:crypto.randomUUID()})}}catch(e){err(e)}finally{loading=false;sync()}};
 input.onchange=()=>choose(input);camera.onchange=()=>choose(camera);
 save.onclick=async()=>{if(!adapter||!check.checked||disposed)return;loading=true;sync();try{for(const p of [...previews]){if(disposed||!check.checked)break;await adapter.upload(record.request_id,p.id,p.blob,{synthetic:true,consent:true});URL.revokeObjectURL(p.url);previews=previews.filter(x=>x!==p)}await refresh();status.textContent='Фотографии подтверждены сервером'}catch(e){err(e)}finally{loading=false;sync()}};
 reload.onclick=async()=>{loading=true;sync();try{await refresh()}catch(e){err(e)}finally{loading=false;sync()}};
 root.append(title,help,label,input,cameraLabel,list,save,reload,status);if(!eligible)root.append(element('p','Для загрузки создайте отдельную вымышленную заявку: имя LAB клиент, телефон +10000000000 (или другой зарезервированный учебный номер), активный статус. Реальные карточки не изменяются.'));if(!adapter)status.textContent='Локальный предварительный просмотр. Отправка отключена.';
 root.dispose=()=>{disposed=true;epoch++;clearUrls(previews);clearUrls(remote);previews=[];remote=[]};
 sync();return root;
}

export function createByteaAdapter(crm){
 const call=(name,body)=>crm.request('/rest/v1/rpc/'+name,'POST',body);
 const base64=async blob=>{let s='',a=new Uint8Array(await blob.arrayBuffer());for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
 return {
 list:rid=>call('crm_request_photo_list',{p_request:rid}),
 read:async(rid,id)=>{let b=await call('crm_request_photo_image',{p_request:rid,p_id:id});if(typeof b!=='string'||b.length>533336||!/^[A-Za-z0-9+/]+={0,2}$/.test(b))fail('Фото недоступно');let a=Uint8Array.from(atob(b),c=>c.charCodeAt(0));if(a.length>LIMITS.outputBytes)fail('Фото недоступно');return new Blob([a],{type:'image/jpeg'})},
 upload:async(rid,id,blob,flags)=>{if(flags?.synthetic!==true||flags?.consent!==true||blob.type!=='image/jpeg'||blob.size>LIMITS.outputBytes)fail('Требуется подтверждение');let out=await call('crm_request_photo_add',{p_request:rid,p_id:id,p_jpeg:await base64(blob),p_synthetic:true,p_consent:true});if(out!==id)fail('Фото не подтверждено')},
 delete:async(rid,id,typed)=>{if(typed!=='DELETE '+id)fail('Требуется точное подтверждение');let out=await call('crm_request_photo_remove',{p_request:rid,p_id:id,p_confirm:true,p_typed:typed});if(out!==id)fail('Удаление не подтверждено')}
 };
}
