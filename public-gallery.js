const categories={interior:'Детейлинг',landscape:'Озеленение',maintenance:'Обслуживание объектов'};
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const isText=(s,m)=>typeof s==='string'&&s.length<=m;
const isJpeg=s=>typeof s==='string'&&s.length>=8&&s.length<=533336&&s.startsWith('/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
export async function fetchPublicGallery(config,fetcher=(...args)=>fetch(...args)){
 const rpc=async(name,body={})=>{const signal=AbortSignal.timeout(12000);let r=await fetcher(config.url.replace(/\/$/,'')+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',signal});if(!r.ok)throw Error('GALLERY_HTTP_'+r.status);return r.json()};
 const rows=await rpc('crm_gallery_public_list');if(!Array.isArray(rows)||rows.length>24||new Set(rows.map(x=>x?.id)).size!==rows.length)throw Error('INVALID_GALLERY');
 const clean=rows.filter(x=>x&&uuid.test(x.id)&&Object.hasOwn(categories,x.category)&&isText(x.title,100)&&isText(x.caption,350)&&isText(x.alt,180)&&Number.isInteger(x.width)&&Number.isInteger(x.height)&&x.width>=16&&x.height>=16&&x.width<=1600&&x.height<=1600);
 if(clean.length!==rows.length)throw Error('INVALID_GALLERY');
 const result=[];for(let i=0;i<clean.length;i+=3){const queue=await Promise.allSettled(clean.slice(i,i+3).map(async x=>({...x,bytes:await rpc('crm_gallery_public_image',{p_id:x.id})})));for(const q of queue)if(q.status==='fulfilled'&&isJpeg(q.value.bytes))result.push(q.value)}
 if(clean.length&&!result.length)throw Error('GALLERY_IMAGES_UNAVAILABLE');return result;
}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
export async function mountPublicGallery(root,config){
 const track=root.querySelector('.works-grid'),status=root.querySelector('.works-demo-note');
 if(!track||!status)return 0;
 status.textContent='Загружаем опубликованные работы…';track.replaceChildren();
 try{const rows=await fetchPublicGallery(config);
  if(!rows.length){status.textContent='Скоро здесь появятся наши работы.';return 0}
  for(const r of rows){const f=el('figure',null,'work-card'),frame=el('div',null,'work-image'),a=el('a'),img=el('img'),fc=el('figcaption');const raw=Uint8Array.from(atob(r.bytes),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([raw],{type:'image/jpeg'}));img.src=url;img.alt=r.alt;img.loading='lazy';img.decoding='async';img.width=r.width;img.height=r.height;a.href=url;a.target='_blank';a.rel='noopener';a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-label','Открыть фотографию полностью: '+r.alt);a.append(img);frame.append(a);fc.append(el('span',categories[r.category]),el('strong',r.title),el('p',r.caption));f.append(frame,fc);track.append(f);}
  status.textContent='';status.hidden=true;return rows.length;
 }catch(e){status.textContent='Не удалось загрузить работы. Обновите страницу.';return 0}
}
