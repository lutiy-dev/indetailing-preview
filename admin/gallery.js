const el=(tag,text,cls)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const cats={interior:'Детейлинг',landscape:'Озеленение',maintenance:'Обслуживание объектов'};
const phases={before:'До',after:'После',result:'Результат'};
export async function prepareGalleryPhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8000000)throw Error('JPEG, PNG или WebP до 8 МБ');
 const bmp=await createImageBitmap(file);try{
 if(bmp.width<16||bmp.height<16||bmp.width*bmp.height>36000000)throw Error('Недопустимый размер изображения');
 const ratio=Math.min(1,1600/Math.max(bmp.width,bmp.height));const canvas=document.createElement('canvas');canvas.width=Math.max(16,Math.round(bmp.width*ratio));canvas.height=Math.max(16,Math.round(bmp.height*ratio));const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Нет декодера изображения');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bmp,0,0,canvas.width,canvas.height);
 for(const q of [.82,.68,.5,.34]){const data=canvas.toDataURL('image/jpeg',q);if(data.startsWith('data:image/jpeg;base64,')&&data.length<=533359)return data.slice(23)}
 throw Error('Фото слишком большое после обработки');
 }finally{bmp.close()}
}
export const safeGalleryData=x=>typeof x==='string'&&x.length<=533336&&/^[A-Za-z0-9+/]+={0,2}$/.test(x)?'data:image/jpeg;base64,'+x:null;
export function mountGallery({root,crm,onError=()=>{},enhanceSelect}){
 let disposed=false,epoch=0,busy=false,pending=null;
 const rpc=(n,d={})=>crm.request('/rest/v1/rpc/'+n,'POST',d);
 const head=el('h2','Галерея работ'),status=el('p','Загрузка…','sub'),body=el('div');status.setAttribute('role','status');root.replaceChildren(head,el('p','Только вымышленные фотографии в LAB. Фото заявок сюда не переносятся.'),status,body);
 const say=s=>{if(!disposed)status.textContent=s};
 const run=async f=>{if(disposed||busy)return;busy=true;const e=++epoch;try{await f(()=>!disposed&&epoch===e)}catch(err){say(err.message);onError(err)}finally{busy=false}};
 const button=(s,f)=>{const b=el('button',s,'secondary');b.type='button';b.onclick=f;return b};
 function fields(v={}){const box=el('div');let inputs={};for(const [k,t,max] of [['title','Название',100],['caption','Описание',350],['alt','Альтернативный текст',180]]){const l=el('label',t),i=el(k==='caption'?'textarea':'input');i.maxLength=max;i.value=v[k]??'';l.append(i);box.append(l);inputs[k]=i}
 for(const [k,t,opts] of [['category','Категория',cats],['phase','Кадр',phases]]){const l=el('label',t),i=el('select');for(const [val,txt] of Object.entries(opts)){const o=el('option',txt);o.value=val;i.append(o)}i.value=v[k]??Object.keys(opts)[0];l.append(i);box.append(l);inputs[k]=i;if(enhanceSelect)enhanceSelect(i,t,'service')}
 return {box,data:()=>Object.fromEntries(Object.entries(inputs).map(([k,i])=>['p_'+k,i.value]))}}
 function check(text){let l=el('label'),i=el('input');i.type='checkbox';l.append(i,document.createTextNode(' '+text));return {l,i}}
 async function load(active){let d=await rpc('crm_gallery_list');if(!active())return;body.replaceChildren();say(d.public_enabled?'Публичный показ разрешён':'LAB: публичная выдача отключена');const draftId=crypto.randomUUID();const f=fields(),file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';const l=el('label','Фото работы');l.append(file);const preview=el('img');preview.alt='Предпросмотр черновика';preview.className='gallery-preview';preview.hidden=true;let bytes=null,g=0;
 file.onchange=async()=>{let idx=++g;bytes=null;preview.hidden=true;preview.removeAttribute('src');try{let b=await prepareGalleryPhoto(file.files?.[0]);if(disposed||idx!==g)return;bytes=b;preview.src=safeGalleryData(b);preview.hidden=false;say('Готово к сохранению черновика')}catch(e){if(!disposed&&idx===g)say(e.message)}};
 const ack=check('Подтверждаю, что это синтетическое фото, а не фото клиента');body.append(l,preview,f.box,ack.l,button('Сохранить черновик',()=>run(async ok=>{if(!ack.i.checked||!bytes)throw Error('Выберите фото и подтвердите учебные данные');await rpc('crm_gallery_draft',{...f.data(),p_id:draftId,p_jpeg:bytes,p_synthetic:true});if(ok())await load(ok)})));
 for(const item of d.items??[]){const c=el('article',null,'gallery-editor'),edit=fields(item),img=el('img');img.className='gallery-preview';img.hidden=true;img.alt=item.alt;
 c.append(el('h3',item.title),el('p',item.state==='approved'?'Одобрено'+(d.public_enabled?' · опубликовано':' · LAB: скрыто'):'Черновик'),button('Показать фото',()=>run(async ok=>{let b=safeGalleryData(await rpc('crm_gallery_private_image',{p_id:item.id}));if(ok()&&b){img.src=b;img.hidden=false}})),img,edit.box,button('Сохранить изменения (снять одобрение)',()=>run(async ok=>{await rpc('crm_gallery_edit',{...edit.data(),p_id:item.id,p_revision:item.revision});if(ok())await load(ok)})));
 const rights=check('Есть право на публикацию и согласие'),nonid=check('На фото и в тексте нет идентифицирующих данных'),confirm=check('Подтверждаю действие');c.append(rights.l,nonid.l,confirm.l,button(item.state==='approved'?'Снять с публикации':'Одобрить публикацию',()=>run(async ok=>{await rpc('crm_gallery_review',{p_id:item.id,p_revision:item.revision,p_approve:item.state!=='approved',p_rights:rights.i.checked,p_nonidentifying:nonid.i.checked,p_confirm:confirm.i.checked});if(ok())await load(ok)})));body.append(c)}
 }
 run(load);return {dispose(){disposed=true;epoch++;pending=null;root.replaceChildren()}}
}
