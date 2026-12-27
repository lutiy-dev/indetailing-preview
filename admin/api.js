export const services={countertop:'Столешницы',window:'Подоконники',glass:'Стекло',furniture:'Мебель',cleaning:'Клининг',partner:'Партнёрство'};
export const statuses={NEW:'Новая',CONTACTED:'Связались',QUOTE:'Смета',APPROVED:'Согласована',IN_PROGRESS:'В работе',COMPLETE:'Завершена',LOST:'Отказ'};
export function validateLead(x){
  const txt=(v,m)=>{let s=String(v??'').trim();if(s.length>m)throw Error('Слишком длинное значение');return s};
  const client_name=txt(x.client_name,120),phone=txt(x.phone,32).replace(/[\s()-]/g,'');
  if(!client_name||!/^\+[1-9][0-9]{7,14}$/.test(phone)||!Object.hasOwn(services,x.service)||x.consent!==true)throw Error('Проверьте имя, телефон, услугу и согласие');
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x.request_id))throw Error('Некорректный ID');
  const dim=v=>{if(v===''||v==null)return null;let n=Number(v);if(!Number.isFinite(n)||n<0.1||n>100000)throw Error('Проверьте размеры');return n};
  return {request_id:x.request_id,client_name,phone,service:x.service,material:txt(x.material,120),length_cm:dim(x.length_cm),width_cm:dim(x.width_cm),consent:true,source:'LAB'};
}
export class CrmClient{
 constructor(config,fetcher=(...args)=>globalThis.fetch(...args),storage=null){if(!config.url.startsWith('https://')||!config.publishableKey.startsWith('sb_publishable_'))throw Error('Некорректная конфигурация');this.base=config.url.replace(/\/$/,'');this.key=config.publishableKey;this.fetcher=fetcher;this.storage=storage;this.token=null;this.user=null}
 clear(){this.token=null;this.user=null;try{this.storage?.removeItem('indetailing.crm.access.v1')}catch{}}
 remember(){try{this.storage?.setItem('indetailing.crm.access.v1',this.token)}catch{}}
 async verifyMember(){const rows=await this.request('/rest/v1/crm_admins?select=user_id');if(rows.length!==1||rows[0].user_id!==this.user.id)throw Error('Нет доступа администратора')}
 async restore(){let t;try{t=this.storage?.getItem('indetailing.crm.access.v1')}catch{}if(!t)return false;this.token=t;try{this.user=await this.request('/auth/v1/user');if(!this.user?.id)throw Error('Нет сессии');await this.verifyMember();return true}catch{this.clear();return false}}
 async request(path,method='GET',body,prefer,auth=true){if(auth&&!this.token)throw Error('Войдите в систему');let headers={apikey:this.key,'Content-Type':'application/json'};if(auth)headers.Authorization='Bearer '+this.token;if(prefer)headers.Prefer=prefer;const r=await this.fetcher(this.base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});if(!r.ok){if(r.status===401&&auth)this.clear();throw Error((r.status===400&&!auth&&path.startsWith('/auth/v1/token'))?'Неверная почта или пароль. Для первого входа активируйте учётную запись.':r.status===429?'Слишком много попыток. Попробуйте позже.':r.status===401?'Не удалось подтвердить вход':r.status===403?'Недостаточно прав':r.status===409?'Конфликт данных':'Ошибка сервера '+r.status)}let raw=await r.text();return raw?JSON.parse(raw):null}
 async signIn(email,password,remember=true){this.clear();const r=await this.request('/auth/v1/token?grant_type=password','POST',{email,password},null,false);if(!r?.access_token||!r?.user?.id)throw Error('Нет сессии');this.token=r.access_token;this.user=r.user;try{await this.verifyMember();if(remember)this.remember()}catch(e){this.clear();throw e}return this.user}
 async signOut(){try{if(this.token)await this.request('/auth/v1/logout','POST')}finally{this.clear()}}
 async customers(){return this.request('/rest/v1/crm_customers?select=customer_id,phone,client_name,created_at,last_contact_at&order=last_contact_at.desc&limit=200')}
 async history(phone){return this.request('/rest/v1/crm_leads?select=*&phone=eq.'+encodeURIComponent(phone)+'&order=created_at.desc&limit=200')}
 async activity(){return this.request('/rest/v1/crm_activity?select=event_id,occurred_at,actor_name,action,request_id,from_status,to_status&order=event_id.desc&limit=200')}
 async list(){return this.request('/rest/v1/crm_leads?select=*&order=created_at.desc&limit=200')}
 async create(x){const p=validateLead(x);await this.request('/rest/v1/crm_leads?on_conflict=request_id','POST',p,'resolution=ignore-duplicates,return=minimal');const rows=await this.request('/rest/v1/crm_leads?select=*&request_id=eq.'+encodeURIComponent(p.request_id));if(rows.length!==1)throw Error('Сохранение не подтверждено');for(let k of Object.keys(p))if(rows[0][k]!==p[k])throw Error('Конфликт повторной заявки');return rows[0]}
 async update(id,status,note){if(!Object.hasOwn(statuses,status)||String(note).length>2000)throw Error('Проверьте статус или комментарий');let rows=await this.request('/rest/v1/crm_leads?request_id=eq.'+encodeURIComponent(id),'PATCH',{status,note:String(note)},'return=representation');if(rows.length!==1)throw Error('Заявка не обновлена');return rows[0]}
}