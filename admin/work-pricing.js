import {protectedPricing} from './tariffs-api.js?v=7';
import {importCSV,exportCSV} from './catalogue-codec.js?v=7';
/** Protected current-catalogue panel: do not mount until admin session confirmed.
 * root: dedicated element inside dashboard; crm: CrmClient; getLeads: async () => active lead array,
 * enhanceSelect: optional branded select enhancer; onError: optional auth/session reset callback.
 * Call dispose() BEFORE logout, switching to training or resetting dashboard.
 */
export function mountProtectedPricing({root,crm,getLeads,initialLead=null,enhanceSelect,onError=()=>{}}){
 const api=protectedPricing(crm), state={catalogue:null,version:0,preview:null,quote:null,operation:null,importOrigin:null};
 let epoch=0,dead=false,busy=false;
 const el=(tag,txt,cls)=>{let n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
 const label=(title,node)=>{let l=el('label');l.append(document.createTextNode(title),node);return l};
 const button=(title,fn)=>{let b=el('button',title,'secondary');b.type='button';b.onclick=fn;return b};
 const number=(v,min,max,step='any')=>{let i=el('input');i.type='number';i.min=String(min);i.max=String(max);i.step=step;if(v!=null)i.value=String(v);return i};
 const select=(pairs,title)=>{let s=el('select');s.setAttribute('aria-label',title);for(let [value,txt] of pairs){let o=el('option',txt);o.value=value;s.append(o)}return s};
 const text=(v)=>{let i=el('input');i.type='text';i.maxLength=300;i.value=v??'';return i};
 const readN=i=>i.value===''?null:Number(i.value);
 const status=el('p',null,'sub');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const body=el('div'), head=el('h2','Рабочий прайс · закрытый LAB');
 root.replaceChildren(head,el('p','Предварительный внутренний тариф. Не является опубликованной ценой; неизвестные затраты оставляйте пустыми.'),status,body);
 const say=value=>{if(!dead)status.textContent=value};
 const active=t=>!dead&&epoch===t;
 const lock=value=>{busy=value;for(let n of root.querySelectorAll('button,input,textarea,select')) n.disabled=value};
 async function run(fn){
  if(dead||busy)return;let t=epoch;lock(true);
  try{await fn(t)}catch(e){if(active(t)){say('Ошибка: '+String(e.message??e));onError(e)}}
  finally{if(active(t))lock(false)}
 }
 async function load(t){const current=await api.current();if(!active(t))return;state.version=current.version;state.catalogue=current.catalogue;state.preview=null;state.quote=null;state.operation=null;state.importOrigin=null;render();say(state.version?'Прайс загружен из защищённой базы.':'Прайс ещё не загружен. Импортируйте приватный JSON или CSV версии 1.');}
 const importBox=el('textarea');importBox.rows=5;importBox.placeholder='JSON или CSV тарифа';importBox.autocomplete='off';importBox.spellcheck=false;
 const file=el('input');file.type='file';file.accept='.json,.csv,application/json,text/csv';
 let fileGeneration=0;
 file.onchange=async()=>{let t=epoch,g=++fileGeneration,f=file.files?.[0];if(!f)return;if(f.size>2000000){say('Файл больше 2 МБ');file.value='';return}let raw=await f.text();if(active(t)&&g===fileGeneration)importBox.value=raw;file.value='';};
 async function preview(cat,t){
   let p=await api.preview(cat,state.version);if(!active(t))return;state.preview=p;renderPreview();
 }
 const previewPanel=el('section');previewPanel.className='card';
 function renderPreview(){
   previewPanel.replaceChildren();let p=state.preview;if(!p)return;
   previewPanel.append(el('h3','Проверка черновика — версия '+(p.base_version+1)));if(state.importOrigin!=null)previewPanel.append(el('p','Импорт исходной версии '+state.importOrigin+' как новая версия '+(p.base_version+1)+'. Проверьте отличия.'));
   for(let [key,title] of [['added','Добавлено'],['removed','Удалено'],['changed','Изменено']]){
    let ids=p.diff[key]??[];previewPanel.append(el('p',title+': '+ids.length+(ids.length?' · '+ids.join(', '):'')));
   }
   previewPanel.append(el('p',p.diff.settingsChanged?'Настройки изменяются':'Настройки без изменений'));
   const confirm=el('input');confirm.type='checkbox';
   previewPanel.append(label('Подтверждаю предварительный внутренний тариф; старые сметы не пересчитывать',confirm));
   previewPanel.append(button('Активировать версию',()=>run(async t=>{
      if(!confirm.checked)throw Error('Отметьте подтверждение');
      await api.activate(p.draft_id,p.base_version,true);if(active(t))await load(t);
   })),button('Отменить просмотр',()=>{state.preview=null;state.importOrigin=null;renderPreview();say('Черновик не активирован')}));
 }
 const settingTitles={vat:'НДС',referenceVat:'НДС исходного тарифа',adjustment:'Общая корректировка',targetMargin:'Целевая маржа',overhead:'Накладные',rework:'Резерв переделок',acquiring:'Эквайринг',taxReserve:'Налоговый резерв',waste:'Потери материала',discount:'Скидка',rounding:'Шаг округления ₽',clientTransportNet:'Логистика без НДС ₽'};
 const costTitles={materialPerUnit:'Материал на единицу ₽',laborHoursPerUnit:'Собственные трудозатраты ч/ед.',laborRate:'Стоимость собственного часа ₽',consumablesPerUnit:'Расходники на единицу ₽',otherDirectPerUnit:'Прочие прямые на единицу ₽',transport:'Транспорт ₽',crewPayout:'Вознаграждение бригаде ₽'};
 function render(){
  if(dead)return;body.replaceChildren();
  const toolbar=el('div',null,'toolbar');
  toolbar.append(button('Обновить прайс',()=>run(load)));
  if(state.catalogue)toolbar.append(button('Выгрузить CSV',()=>{const blob=new Blob(['\uFEFF',exportCSV(state.catalogue)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='InDetailing-private-tariff-v'+state.version+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}),button('Выгрузить JSON',()=>{
    const blob=new Blob([JSON.stringify(state.catalogue,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='InDetailing-private-tariff-v'+state.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }));
  body.append(toolbar);
  const imp=el('details');imp.append(el('summary','Импорт новой версии JSON / CSV (внутренний файл)'),label('Загрузить с устройства',file),label('Или вставить JSON / CSV',importBox),button('Проверить изменения',()=>run(async t=>{
    const raw=importBox.value.trim();if(raw.length>2000000)throw Error('Файл больше 2 МБ');const v=raw.startsWith('{')?JSON.parse(raw):importCSV(raw);if(!Number.isSafeInteger(v.version)||v.version<1)throw Error('Неверная версия файла');state.importOrigin=v.version;v.version=state.version+1;await preview(v,t);
  })));body.append(imp);
  if(!state.catalogue){body.append(previewPanel);renderPreview();return}
  const working=JSON.parse(JSON.stringify(state.catalogue));const settings=el('details');settings.append(el('summary','Настройки · коэффициенты, НДС, расходы'));
  const editors={};
  for(let [k,title] of Object.entries(settingTitles)){let pct=!['rounding','clientTransportNet'].includes(k),n=number(pct?working.settings[k]*100:working.settings[k],k==='adjustment'?-99:0,pct?1000:1e9);editors[k]={n,pct};settings.append(label(title+(pct?' %':''),n));}
  body.append(settings);
  const rateBox=el('details');rateBox.append(el('summary','Услуги и ставки · '+working.services.length+' позиций'));let rowEdits=[];
  for(let r of working.services){
    let box=el('div',null,'tariff-record');const categoryLabels={interior:'Детейлинг',landscape:'Озеленение',maintenance:'Обслуживание объектов'};let badge=el('small',categoryLabels[r.category]??'Другое','tariff-category');if(Object.hasOwn(categoryLabels,r.category))badge.setAttribute('data-category',r.category);box.append(badge,el('strong',r.id+' · '+r.name),el('p',r.group+' / '+r.unit));
    let rate=number(r.rateGross,0,1e9),min=number(r.minGross,0,1e9);rate.placeholder='По смете';min.placeholder='Не задано';
    box.append(label('Базовый тариф с НДС ₽',rate),label('Минимальный заказ ₽',min));rowEdits.push({r,rate,min});rateBox.append(box);
  }
  body.append(rateBox,button('Проверить изменения ставок и настроек',()=>run(async t=>{
    let next=JSON.parse(JSON.stringify(working));next.version=state.version+1;state.importOrigin=null;
    for(let [key,{n,pct}] of Object.entries(editors)){let v=readN(n);if(v===null)throw Error('Заполните '+settingTitles[key]);next.settings[key]=pct?v/100:v;}
    rowEdits.forEach(({rate,min},i)=>{let val=readN(rate);next.services[i].rateGross=val;next.services[i].minGross=readN(min);next.services[i].status=val===null?'estimate':'draft';});
    await preview(next,t);
  })),previewPanel);renderPreview();
  const qbox=el('section',null,'card');qbox.append(el('h3','Рассчитать смету по действующей версии'));
  const service=select([['','Выберите услугу'],...working.services.map(r=>[r.id,r.id+' · '+r.name+' / '+r.unit])],'Услуга');
  let qty=number(null,.000001,1e6),complexity=number(1,1,100),urgency=number(1,1,100),discount=number(null,0,99),gross=number(null,0,1e12);
  for(let [title,n] of [['Услуга',service],['Объём',qty],['Сложность',complexity],['Срочность',urgency],['Скидка % (пусто = настройка)',discount],['Цена клиенту вручную ₽ (необязательно)',gross]])qbox.append(label(title,n));
  let costs={},detail=el('details');detail.append(el('summary','Прямые затраты и выплаты (пусто = неизвестно)'));
  for(let [key,title] of Object.entries(costTitles)){let n=number(null,0,1e9);n.placeholder='Неизвестно';costs[key]=n;detail.append(label(title,n));}
  qbox.append(detail);
  let resultBox=el('div'),historyBox=el('div'),lead=select([['','Выберите заявку']],'Заявка для фиксации сметы');let selectedLead=initialLead;let leadRows=initialLead?[initialLead]:[];if(initialLead&&!initialLead.archived_at){let o=el('option',String(initialLead.client_name??'Заявка')+' · '+initialLead.request_id.slice(0,8));o.value=initialLead.request_id;lead.append(o);lead.value=o.value;}let confirm=el('input');confirm.type='checkbox';let snapButton=button('Зафиксировать смету',()=>run(async t=>{
    let q=state.quote;if(!q||q.result.quoteBlocked||!lead.value||!confirm.checked||q.leadId!==lead.value||!q.leadUpdatedAt)throw Error('Нужны полная смета, актуальная заявка и подтверждение');
    let key=JSON.stringify([lead.value,q.input,q.version,q.leadUpdatedAt]);
    if(state.operation&&state.operation.key!==key)throw Error('Есть незавершённая попытка. Проверьте прежнюю смету.');
    state.operation??={key,id:crypto.randomUUID()};
    let result=await api.snapshot(state.operation.id,lead.value,q.input,q.version,q.leadUpdatedAt,true);if(!active(t))return;
    say('Смета сохранена в истории · '+result.snapshot_id);resultBox.append(el('p','Снимок: '+result.snapshot_id));confirm.checked=false;
  }));
  snapButton.hidden=true;
  const invalidate=()=>{state.quote=null;state.operation=null;resultBox.replaceChildren();snapButton.hidden=true;confirm.checked=false;};
  for(let n of [service,qty,complexity,urgency,discount,gross,...Object.values(costs)])n.addEventListener('change',()=>{
   if(state.operation){say('Предыдущая фиксация может быть уже сохранена. Проверьте историю заявки перед новым расчётом.');}invalidate();
  });
  lead.addEventListener('change',()=>{selectedLead=leadRows.find(x=>x.request_id===lead.value)??null;historyBox.replaceChildren();if(state.operation)say('Смена заявки: проверьте историю предыдущей фиксации.');invalidate();});
  let quoteButton=button('Рассчитать на сервере',()=>run(async t=>{
    if(!service.value)throw Error('Выберите услугу');
    let input={serviceId:service.value,quantity:readN(qty),complexity:readN(complexity),urgency:readN(urgency),costs:Object.fromEntries(Object.entries(costs).map(([k,n])=>[k,readN(n)]))};
    if(input.quantity===null)throw Error('Укажите объём работ');
    const dv=readN(discount),gv=readN(gross);if(dv!==null)input.discount=dv/100;if(gv!==null)input.customerGross=gv;
    const r=await api.quote(input,state.version);if(!active(t))return;
    state.quote={input,result:r,version:state.version,leadId:selectedLead?.request_id??null,leadUpdatedAt:selectedLead?.updated_at??null};state.operation=null;resultBox.replaceChildren();
    for(let [title,val] of [['Цена с НДС',r.customer.gross],['Цена без НДС',r.customer.net],['НДС',r.customer.vat],['Затраты',r.economics.fullCost],['Бригада',r.economics.crewPayout],['Прибыль',r.economics.profit]])resultBox.append(el('p',title+': '+(val==null?'Неизвестно':new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format(val))));
    if(r.quoteBlocked)resultBox.append(el('p','Нельзя фиксировать: отсутствуют затраты или цена ниже допустимой границы. '+r.economics.missing.map(k=>costTitles[k]??k).join(', '),'warning'));
    snapButton.hidden=r.quoteBlocked||!state.quote.leadUpdatedAt;
  }));
  qbox.append(button('Взять площадь из заявки (м²)',()=>{let row=working.services.find(x=>x.id===service.value);const area=Number(selectedLead?.length_cm)*Number(selectedLead?.width_cm)/10000;if(row?.unit!=='м²'||!Number.isFinite(area)||area<=0){say('Выберите тариф за м² и заявку с обоими размерами');return}qty.value=String(Math.round(area*1000000)/1000000);invalidate();say('Площадь перенесена: '+qty.value+' м². Проверьте объём перед расчётом.')}),quoteButton,resultBox,label('Активная заявка',lead),button('Загрузить заявки',()=>run(async t=>{
   let rows=await getLeads();if(!active(t))return;leadRows=rows??[];const previous=lead.value;
   lead.replaceChildren();let blank=el('option','Выберите заявку');blank.value='';lead.append(blank);
   for(let x of rows??[]){if(x.archived_at||!x.request_id)continue;let o=el('option',String(x.client_name??'Заявка')+' · '+x.request_id.slice(0,8));o.value=x.request_id;lead.append(o);}
   if(leadRows.some(x=>x.request_id===previous&&!x.archived_at))lead.value=previous;lead.dispatchEvent(new Event('change'));
  })),button('История смет заявки',()=>run(async t=>{
   if(!lead.value)throw Error('Выберите заявку');
   const history=await api.snapshots(lead.value);if(!active(t))return;historyBox.replaceChildren();
   for(let h of history??[])historyBox.append(el('p',h.id+' · версия '+h.version+' · '+(h.result?.customer?.gross??'—')+' ₽ · '+h.created_at));
   if(!history?.length)historyBox.append(el('p','Зафиксированных смет пока нет.'));
  })),historyBox,label('Подтверждаю фиксацию расчёта без оплаты или отправки клиенту',confirm),snapButton);
  body.append(qbox);
  if(enhanceSelect){enhanceSelect(service,'Услуга','service');enhanceSelect(lead,'Заявка','status');}
 }
 run(load);
 return {dispose(){dead=true;epoch++;fileGeneration++;state.catalogue=null;state.preview=null;state.quote=null;state.operation=null;state.importOrigin=null;importBox.value='';file.value='';root.replaceChildren();}};
}
