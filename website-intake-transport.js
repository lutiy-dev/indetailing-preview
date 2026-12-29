import {validateWebsiteDraft} from './website-intake-contract.js?v=1';
export const CAP=/^[0-9a-f]{64}$/;
export function takeCapability(location,history){
 const hash=location.hash;if(!hash.startsWith('#lab-intake='))return null;
 const cap=hash.slice(12);history.replaceState(history.state,'',location.pathname+location.search+'#calc');
 return CAP.test(cap)?cap:null;
}
export function createIntake({cap,config,fetcher,uuid,timeoutMs=15000,attribution=null}){
 if(!CAP.test(cap)||!config?.publishableKey||config.url!=='https://wawzvgvevuclnwlxfibg.supabase.co')throw Error('LAB_CONFIG');
 let pending=null,busy=false,done=false;
 return {get pending(){return pending},get done(){return done},async submit(fields){
  if(busy||done)throw Error('LAB_BUSY_OR_DONE');
  const draft=validateWebsiteDraft({v:1,id:pending?.id??uuid(),kind:fields.kind,length:fields.length,width:fields.width});
  if(pending&&JSON.stringify(pending)!==JSON.stringify(draft))throw Error('LAB_RETRY_CHANGED');
  pending=draft;busy=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   const response=await fetcher(config.url+'/rest/v1/rpc/'+(attribution?'crm_lab_website_marketing_intake':'crm_lab_website_intake'),{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(attribution?{p_capability:cap,p_draft:draft,p_attribution:attribution}:{p_capability:cap,p_draft:draft}),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!response.ok){if(response.status===400)pending=null;throw Error('LAB_HTTP_'+response.status)}
   const ack=await response.json();
   if(!ack||Object.keys(ack).sort().join(',')!=='kind,length,ok,request_id,v,width'||ack.ok!==true||ack.v!==1||ack.request_id!==draft.id||ack.kind!==draft.kind||ack.length!==draft.length||ack.width!==draft.width)throw Error('LAB_ACK_MISMATCH');
   done=true;return Object.freeze(ack);
  }finally{clearTimeout(timer);busy=false}
 }};
}
