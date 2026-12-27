// Public LAB contract. No names, phones, address, notes, prices or tokens cross the website/CRM boundary.
const choices=Object.freeze([
 {label:'Защита столешниц',service:'countertop',material:'Мрамор · LAB сайт',tariff:'ST-01',unit:'м²'},
 {label:'Тонирование окон',service:'glass',material:'Оконное стекло, тонирование · LAB сайт',tariff:'WN-01',unit:'м²'},
 {label:'Защитная плёнка для стекла',service:'glass',material:'Стекло, защитная плёнка · LAB сайт',tariff:'GL-01',unit:'м²'},
 {label:'Оклейка мебели',service:'furniture',material:'Гладкий фасад · LAB сайт',tariff:'FM-01',unit:'м²'},
 {label:'Уход и клининг',service:'cleaning',material:'Текстильный диван, 2 места · LAB сайт',tariff:'CL-01',unit:'шт.'},
 {label:'Партнёрство',service:'partner',material:'Демонстрационное партнёрство · LAB сайт',tariff:'PT-01',unit:'проект'}
].map(Object.freeze));
export const websiteChoices=choices;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const dim=x=>x===null?null:typeof x==='number'&&Number.isFinite(x)&&x>=1&&x<=50000?x:(()=>{throw Error('Проверьте тестовые размеры');})();
export function validateWebsiteDraft(x){
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='id,kind,length,v,width'||x.v!==1||typeof x.id!=='string'||!uuid.test(x.id)||!Number.isInteger(x.kind)||!choices[x.kind])throw Error('Некорректная тестовая заявка');
 const length=dim(x.length),width=dim(x.width);if((length===null)!==(width===null)||x.kind===5&&length!==null)throw Error('Укажите оба размера или оставьте оба пустыми');
 return Object.freeze({v:1,id:x.id.toLowerCase(),kind:x.kind,length,width});
}
export function encodeWebsiteDraft(x){return '#lab-intake='+encodeURIComponent(JSON.stringify(validateWebsiteDraft(x)));}
export function readWebsiteDraft(hash){
 if(!hash.startsWith('#lab-intake='))return null;if(hash.length>700)throw Error('Некорректная тестовая заявка');
 try{return validateWebsiteDraft(JSON.parse(decodeURIComponent(hash.slice(12))))}catch{throw Error('Некорректная тестовая заявка')}
}
export function makeWebsiteLead(raw){
 const x=validateWebsiteDraft(raw),c=choices[x.kind],suffix=String(parseInt(x.id.slice(0,8),16)%1000).padStart(3,'0');
 return Object.freeze({request_id:x.id,client_name:'LAB клиент '+suffix,phone:'+10000000'+suffix,service:c.service,material:c.material,length_cm:x.length,width_cm:x.width,consent:true});
}
export function suggestWebsiteTariff(lead){
 if(!lead||lead.archived_at||!uuid.test(lead.request_id??''))return null;
 const c=choices.find(x=>x.service===lead.service&&x.material===lead.material);if(!c)return null;
 const suffix=String(parseInt(lead.request_id.slice(0,8),16)%1000).padStart(3,'0');
 if(lead.client_name!=='LAB клиент '+suffix||lead.phone!=='+10000000'+suffix)return null;
 let quantity=null;if(c.unit==='шт.')quantity=1;
 if(c.unit==='м²'&&Number(lead.length_cm)>0&&Number(lead.width_cm)>0)quantity=Math.round(Number(lead.length_cm)*Number(lead.width_cm)*100)/1e6;
 return {tariff:c.tariff,unit:c.unit,quantity,label:c.label};
}
