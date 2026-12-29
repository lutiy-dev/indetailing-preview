import {config} from './admin/config.js';
export function applyCompanyProfile(p,root=document){
 if(!p||!Number.isInteger(p.version)||p.version<1)return false;
 const visible=['brand','legalName','legalType','inn','ogrn','kpp','legalAddress','publicAddress','phone','email','hours','mapUrl'];
 if(visible.some(k=>typeof p[k]!=='string'))return false;
 if(!/^\+[1-9]\d{7,14}$/.test(p.phone)||!/^[-A-Za-z0-9._+]+@[-A-Za-z0-9.]+\.[A-Za-z]{2,}$/.test(p.email))return false;
 for(const n of root.querySelectorAll('[data-company-field]')){const k=n.dataset.companyField;if(visible.includes(k)&&k!=='mapUrl'){n.textContent=p[k];if(n.tagName==='A'&&k==='phone'){n.href='tel:'+p.phone;n.setAttribute('aria-label','Позвонить: '+p.phone)}if(n.tagName==='A'&&k==='email')n.href='mailto:'+p.email}}
 for(const b of root.querySelectorAll('[data-company-pending]'))b.hidden=true;
 for(const a of root.querySelectorAll('[data-company-map]')){a.hidden=true;if(p.mapUrl){try{const u=new URL(p.mapUrl);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&((['yandex.ru','www.yandex.ru'].includes(u.hostname)&&/^\/maps(?:\/|$)/.test(u.pathname))||(['2gis.ru','www.2gis.ru'].includes(u.hostname)&&/^\/[a-z0-9-]+(?:\/|$)/i.test(u.pathname)))){a.href=u.href;a.hidden=false}}catch{}}}
 return true;
}
export async function fetchCompanyProfile(fetcher=fetch){const r=await fetcher(config.url+'/rest/v1/rpc/crm_public_company_profile',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:'{}',credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)return null;return r.json()}
if(typeof document!=='undefined')fetchCompanyProfile().then(p=>applyCompanyProfile(p)).catch(()=>{});
