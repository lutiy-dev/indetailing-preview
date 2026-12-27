export class Activation {
  constructor(config,fetcher=(...args)=>globalThis.fetch(...args)){if(!config.url.startsWith('https://')||!config.publishableKey.startsWith('sb_publishable_'))throw Error('Неверная конфигурация');this.base=config.url.replace(/\/$/,'');this.key=config.publishableKey;this.fetcher=fetcher;this.session=null;}
  async call(path,method,body,access){
    const headers={apikey:this.key,'Content-Type':'application/json'};if(access)headers.Authorization='Bearer '+access;
    return this.fetcher(this.base+'/auth/v1'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit'});
  }
  async activate(email,code,password,repeat){
    email=String(email).trim().toLowerCase();code=String(code).trim();
    if(!/^\S+@\S+\.\S+$/.test(email)||(!this.session&&!/^\d{6,10}$/.test(code)))throw Error('Проверьте почту и одноразовый код');
    if(password!==repeat||password.length<12||password.length>72)throw Error('Пароли должны совпадать и содержать 12–72 символа');
    if(this.session&&this.session.email!==email)throw Error('Завершите текущую активацию или обновите страницу');
    if(!this.session){
      const r=await this.call('/verify','POST',{email,token:code,type:'invite'});if(!r.ok)throw Error('Неверный или просроченный код. Запросите новое приглашение.');
      const data=await r.json();if(!data.access_token||data.user?.email?.toLowerCase()!==email)throw Error('Не удалось подтвердить учётную запись');
      this.session={access:data.access_token,email};
    }
    const r=await this.call('/user','PUT',{password},this.session.access);
    if(!r.ok)throw Error('Не удалось принять пароль. Выберите более надёжный и повторите без перезагрузки.');
    try{await this.call('/logout','POST',undefined,this.session.access);}catch{}finally{this.session=null;}
  }
}
