/** Existing authoritative v05 RPC adapter. No demo data or credentials. */
export function createOperationsApi(crm){
 if(typeof crm?.request!=='function')throw Error('CRM_REQUIRED');
 return Object.freeze({call:(action,p={})=>crm.request('/rest/v1/rpc/crm_v05_call','POST',{action,p})});
}
const stateNames={DRAFT:'Черновик',AVAILABLE:'Доступен',RESERVED:'Резерв',ASSIGNED:'Назначен',IN_PROGRESS:'В работе',REPORT:'Отчёт',COMPLETE:'Завершён',CANCELLED:'Отменён'};
const roleNames={admin:'Администратор',dispatcher:'Диспетчер',brigadier:'Бригадир'};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fmt=x=>x==null?'—':new Intl.NumberFormat('ru-RU').format(x);
const money=x=>x==null?'Не задано':new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format(x);
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const el=(tag,txt,cls)=>{let n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const label=(title,node)=>{let l=el('label');l.append(document.createTextNode(title),node);return l};
const input=(type='text',value='',placeholder='')=>{let i=el('input');i.type=type;i.value=value;i.placeholder=placeholder;return i};
const number=(value,min,max,step='any')=>{let n=input('number',String(value??''));n.min=String(min);n.max=String(max);n.step=step;return n};
const select=(pairs,title)=>{let s=el('select');s.setAttribute('aria-label',title);for(let [v,t] of pairs){let o=el('option',t);o.value=v;s.append(o);}return s};
const check=()=>{let x=input('checkbox');x.checked=false;return x};
const textArea=()=>el('textarea');
const detail=(title,...nodes)=>{let d=el('details');d.append(el('summary',title),...nodes);return d;};
const btn=(title,fn)=>{let b=el('button',title,'secondary');b.type='button';b.onclick=fn;return b};
const card=title=>{let c=el('article',null,'ops-card');c.append(el('h3',title));return c};
const pairs=rows=>{let d=el('dl',null,'ops-facts');for(let [k,v] of rows)d.append(el('dt',k),el('dd',v==null?'—':String(v)));return d};
export function validSyntheticLead(x){return !x.archived_at&&x.source==='LAB'&&/^LAB .+/.test(x.client_name)&&/^\+1000[0-9]{7}$/.test(x.phone)&&uuid.test(x.request_id)}
export function permittedActions(o){
 if(o.state==='AVAILABLE')return ['assign','cancel'];
 if(o.state==='RESERVED')return ['confirm','release','cancel'];
 if(o.state==='ASSIGNED')return ['start','release','cancel'];
 if(o.state==='IN_PROGRESS')return ['report','cancel'];
 if(o.state==='REPORT')return ['complete','cancel'];
 if(o.state==='DRAFT')return ['cancel'];
 return [];
}
export function mountWorkOperations({root,crm,getLeads,enhanceSelect,onError=()=>{}}){
 const api=createOperationsApi(crm);let dead=false,epoch=0,busy=false,tab='orders',staff=[],crews=[],specs=[],offset=0;
 const filters={search:'',spec:'',district:'',from:'',to:''};
 const bar=el('nav',null,'ops-tabs'),status=el('p',null,'ops-caption');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const body=el('section');
 root.replaceChildren(el('h2','Управление заказами · рабочий LAB'),el('p','Рабочие записи из базы. Пока разрешены только синтетические LAB-контакты; учебная база не используется.','ops-caption'),bar,status,body);
 const say=t=>{if(!dead)status.textContent=t};
 const active=t=>!dead&&epoch===t;
 const lock=v=>{busy=v;for(let n of root.querySelectorAll('button,input,textarea,select')) n.disabled=v;};
 async function run(fn){if(dead||busy)return;let t=epoch;lock(true);
 try{if(await authorized(t))await fn(t)}catch(e){if(active(t)){say('Не удалось выполнить операцию. Обновите список перед повтором.');onError(e);}}
 finally{if(active(t))lock(false)}}
 function picker(s,title){enhanceSelect?.(s,title,'status');return s}
 const call=(action,p={})=>api.call(action,p);
 async function authorized(t){let ses=await call('session');if(!active(t))return false;if(ses?.role!=='admin'||ses.lab!==true){staff=[];crews=[];specs=[];body.replaceChildren();say('Требуется роль администратора рабочего LAB.');return false}return true}
 const menu=[['orders','Заказы'],['crews','Бригады'],['staff','Персонал'],['summary','Статистика']];
 for(let [key,title] of menu)bar.append(btn(title,()=>run(async t=>{tab=key;offset=0;await refresh(t)})));
 async function refresh(t){
 if(!(await authorized(t)))return;
 if(tab==='orders'||tab==='crews'||tab==='staff'){
  let data=await Promise.all([call('crew.list'),call('staff.list'),call('specialization.list')]);if(!active(t))return;
  [crews,staff,specs]=data;
 }
 if(tab==='orders')await renderOrders(t);else if(tab==='crews')renderCrews();else if(tab==='staff')renderStaff();else renderSummary();
 if(active(t))say('Данные рабочего LAB обновлены.');
 }
 const validDates=()=>!filters.from||!filters.to||filters.from<=filters.to;
 function optionsSpec(empty=false){return [...(empty?[['','Все направления']]:[['','Выберите направление']]),...specs.map(s=>[s.code,s.label])]}
 function transition(o,action,extra={}){return run(async t=>{
  await call('order.'+action,{id:o.id,...extra});if(active(t))await refresh(t)
 })}
 function buildOrder(o){
  let c=card(o.summary);let labelSpec=specs.find(s=>s.code===o.spec)?.label??o.spec;
  c.append(el('p',(stateNames[o.state]??o.state)+' · '+o.due_on+' · Приоритет '+o.priority,'ops-caption'),pairs([['Направление',labelSpec],['Район',o.district],['Бригада',crews.find(x=>x.id===o.crew_id)?.label??'Не назначена'],['ID',o.id]]));
  if(o.contact)c.append(detail('Контакт · только LAB',pairs([['Имя',o.contact.name],['Телефон',o.contact.phone],['Адрес',o.contact.address]])));
  let ul=el('ul');for(let line of o.lines??[])ul.append(el('li',line.label+' · '+fmt(line.qty)+' '+line.unit));c.append(ul);
  if(o.finance)c.append(detail('Операционная смета (отдельна от рабочего прайса)',pairs([['Цена клиента с НДС',money(o.gross)],['План выплаты',money(o.plan_payout)],['Фиксированная выплата',money(o.contract_payout)],['Плановая прибыль',money(o.plan_profit)],['Факт оплаты без НДС',money(o.actual?.customer_paid_net)],['Факт выплаты',money(o.actual?.crew_paid)]])));
  if(o.report)c.append(el('p','Отчёт: '+o.report));
  if(o.state==='DRAFT')c.append(el('p','Публикация операционной сметы пока отключена: нет подтверждённой связки с защищённой версией клиентского прайса.','ops-warning'));
  let actions=permittedActions(o),row=el('div',null,'ops-actions');
  if(actions.includes('assign')){
   let eligible=crews.filter(x=>x.available&&x.specs?.includes(o.spec));
   let s=select([['','Выберите бригаду'],...eligible.map(x=>[x.id,x.label+' · '+x.lead])],'Бригада');row.append(label('Назначить',s),btn('Назначить бригаду',()=>{if(!s.value){say('Выберите бригаду');return;}transition(o,'assign',{crew_id:s.value})}));picker(s,'Бригада');
   if(!eligible.length)row.append(el('p','Нет доступных бригад по направлению.','ops-caption'));
  }
  for(const [action,title] of [['confirm','Подтвердить резерв'],['start','Начать работу'],['complete','Завершить по отчёту']])if(actions.includes(action)){let confirm=check();row.append(label('Подтверждаю: '+title,confirm),btn(title,()=>{if(confirm.checked)transition(o,action);else say('Отметьте подтверждение.')}));}
  for(const [action,title] of [['release','Снять назначение/резерв'],['cancel','Отменить заказ'],['report','Передать отчёт']])if(actions.includes(action)){
   let note=textArea(),confirm=check();note.maxLength=action==='report'?1500:500;row.append(detail(title,label(action==='report'?'Текст отчёта':'Причина',note),label('Подтверждаю',confirm),btn(title,()=>{if(!confirm.checked||!note.value.trim()){say('Заполните текст и отметьте подтверждение.');return;}transition(o,action,action==='report'?{report:note.value.trim()}:{reason:note.value.trim()})})));
  }
  c.append(row);return c;
 }
 async function renderOrders(t){
  if(!validDates()){say('Дата начала позже даты окончания.');return;}
  const params={limit:50,offset,...Object.fromEntries(Object.entries(filters).filter(([,v])=>v))};
  const rows=await call('order.list',params);if(!active(t))return;body.replaceChildren();
  let s=select(optionsSpec(true),'Направление');s.value=filters.spec;let q=input('search',filters.search,'Номер, клиент, описание'),d=input('text',filters.district),f=input('date',filters.from),to=input('date',filters.to);q.maxLength=120;
  const filterBox=el('div',null,'ops-filter');filterBox.append(label('Поиск по базе',q),label('Направление',s),label('Район (точное значение)',d),label('Срок с',f),label('Срок по',to),btn('Найти',()=>run(async t=>{
   Object.assign(filters,{search:q.value.trim(),spec:s.value,district:d.value.trim(),from:f.value,to:to.value});offset=0;await renderOrders(t)
  })),btn('Сбросить',()=>run(async t=>{for(let k of Object.keys(filters))filters[k]='';offset=0;await renderOrders(t)})));
  body.append(filterBox);picker(s,'Направление');
  body.append(btn('Создать заказ из заявки',()=>run(async t=>{
   const leads=(await getLeads()).filter(validSyntheticLead);if(active(t))showCreate(leads)
  })));
  body.append(el('p','Страница '+(Math.floor(offset/50)+1)+' · '+rows.length+' записей','ops-caption'));
  if(!rows.length)body.append(el('p','Нет заказов по условиям поиска.','ops-caption'));
  for(let o of rows)body.append(buildOrder(o));
  let pager=el('div',null,'ops-actions');
  if(offset>0)pager.append(btn('Назад',()=>run(async t=>{offset=Math.max(0,offset-50);await renderOrders(t)})));
  if(rows.length===50)pager.append(btn('Дальше',()=>run(async t=>{offset+=50;await renderOrders(t)})));
  body.append(pager);
 }
 function showCreate(leads){
  let box=card('Новый заказ · только активная синтетическая заявка'),ls=select([['','Выберите заявку'],...leads.map(x=>[x.request_id,x.client_name+' · '+x.request_id.slice(0,8)])],'Заявка');
  let s=select(optionsSpec(),'Направление'),district=input(),summary=input(),date=input('date',day()),priority=select([['1','Обычный'],['2','Высокий'],['3','Срочно']],'Приоритет'),address=input('text','','LAB Учебный адрес'),items=el('div'),lineEdits=[];
  const appendLine=()=>{if(lineEdits.length>=50)return;let x=el('div',null,'ops-filter'),title=input(),qty=number(1,.001,1e6),unit=input('text','','м²');const row={title,qty,unit};lineEdits.push(row);x.append(label('Работа',title),label('Количество',qty),label('Ед.',unit),btn('Убрать',()=>{if(lineEdits.length===1)return;lineEdits=lineEdits.filter(y=>y!==row);x.remove()}));items.append(x);};appendLine();
  let confirm=check();box.append(label('Заявка',ls),label('Направление',s),label('Район',district),label('Описание без контактов',summary),label('Срок',date),label('Приоритет',priority),label('Вымышленный адрес, начинается LAB ',address),items,btn('Добавить строку',appendLine),label('Подтверждаю тестовые данные и создание черновика',confirm),btn('Создать черновик',()=>run(async t=>{
    let l=leads.find(x=>x.request_id===ls.value);
    if(!confirm.checked||!l||!validSyntheticLead(l)||!s.value||!district.value.trim()||!summary.value.trim()||!date.value||!/^LAB .+/.test(address.value))throw Error('INVALID_FIELDS');
    const lines=lineEdits.map(x=>({label:x.title.value.trim(),qty:Number(x.qty.value),unit:x.unit.value.trim()}));
    if(lines.some(x=>!x.label||!x.unit||!Number.isFinite(x.qty)||x.qty<.001||x.qty>1e6))throw Error('INVALID_LINES');
    const result=await call('order.create',{lead_id:l.request_id,spec:s.value,district:district.value.trim(),summary:summary.value.trim(),due_on:date.value,priority:Number(priority.value),contact_name:l.client_name,contact_phone:l.phone,address:address.value.trim(),lines});
    if(active(t)){offset=0;await refresh(t);say('Создан черновик заказа '+result.id);}
  })));
  if(!leads.length)box.append(el('p','Нет подходящих активных LAB-заявок. Создайте синтетическую заявку в разделе заявок.','ops-caption'));
  body.prepend(box);picker(ls,'Заявка');picker(s,'Направление');picker(priority,'Приоритет');
 }
 function renderCrews(){
  body.replaceChildren();const create=card('Создать бригаду'),name=input(),brig=select([['','Выберите бригадира'],...staff.filter(x=>x.active&&x.role==='brigadier'&&!crews.some(c=>c.lead_id===x.user_id)).map(x=>[x.user_id,x.label])],'Бригадир'),spec=select(optionsSpec(),'Направление'),factor=number(1,.25,4),members=textArea(),confirm=check();
  create.append(label('Название',name),label('Бригадир (существующая учётная запись)',brig),label('Направление',spec),label('Коэффициент',factor),label('Состав (по одному имени в строке, без персональных данных в LAB)',members),label('Подтверждаю создание',confirm),btn('Создать',()=>run(async t=>{
   if(!confirm.checked||!name.value.trim()||!brig.value||!spec.value||Number(factor.value)<.25||Number(factor.value)>4)throw Error('INVALID_FIELDS');
   await call('crew.create',{label:name.value.trim(),lead_id:brig.value,available:true,specs:[{spec:spec.value,factor:Number(factor.value)}],members:members.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)});if(active(t))await refresh(t)
  })));body.append(create);picker(brig,'Бригадир');picker(spec,'Направление');
  if(!staff.some(x=>x.active&&x.role==='brigadier'))body.append(el('p','Сначала добавьте существующего бригадира в персонал.','ops-caption'));
  if(!crews.length)body.append(el('p','Пока нет бригад.','ops-caption'));
  for(let c of crews){let box=card(c.label);box.append(pairs([['Бригадир',c.lead],['Доступность',c.available?'Доступна':'Недоступна'],['Направления',c.specs.join(', ')],['Состав',c.members.join(', ')||'Не заполнен']]));
   let selected=select(optionsSpec(),'Направление'),coef=number(1,.25,4),available=check();available.checked=c.available;let newName=input('text',c.label),newMembers=textArea();newMembers.value=c.members.join('\n');let ack=check();
   box.append(label('Название',newName),label('Доступна',available),label('Состав',newMembers),label('Подтверждаю изменение',ack),btn('Сохранить бригаду',()=>run(async t=>{if(!ack.checked||!newName.value.trim())throw Error('CONFIRM_REQUIRED');await call('crew.set',{id:c.id,label:newName.value.trim(),available:available.checked,members:newMembers.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)});if(active(t))await refresh(t)})));
   box.append(detail('Коэффициент направления',label('Направление',selected),label('Коэффициент',coef),btn('Сохранить коэффициент',()=>run(async t=>{if(!selected.value||Number(coef.value)<.25||Number(coef.value)>4)throw Error('INVALID_FACTOR');await call('crew.set',{id:c.id,spec:selected.value,factor:Number(coef.value)});if(active(t))await refresh(t)}))));body.append(box);picker(selected,'Направление');}
 }
 function renderStaff(){
  body.replaceChildren();let c=card('Сотрудники · существующие Auth-учётки');c.append(el('p','Доступны диспетчер и бригадир. Персональные задачи участников и отправка приглашений пока не подключены.','ops-caption'));
  for(let x of staff)c.append(pairs([['Имя',x.label],['Роль',roleNames[x.role]??x.role],['Доступ',x.active?'Активен':'Отключён'],['UUID учётки',x.user_id]]));
  let uid=input(),name=input(),role=select([['dispatcher','Диспетчер'],['brigadier','Бригадир']],'Роль'),enabled=check(),ack=check();enabled.checked=true;
  c.append(label('UUID существующего пользователя',uid),label('Имя',name),label('Роль',role),label('Активен',enabled),label('Подтверждаю изменение прав указанного пользователя',ack),btn('Сохранить сотрудника',()=>run(async t=>{
   if(!ack.checked||!uuid.test(uid.value.trim())||!name.value.trim())throw Error('INVALID_FIELDS');await call('staff.set',{user_id:uid.value.trim(),label:name.value.trim(),role:role.value,active:enabled.checked});if(active(t))await refresh(t)
  })));body.append(c);picker(role,'Роль');
  let sp=card('Направления обслуживания');for(let x of specs)sp.append(el('p',x.label+' · '+x.code));
  let code=input(),title=input(),color=select([['neutral','Графит'],['bronze','Бронза'],['muted_green','Зелёный'],['graphite_blue','Серо-голубой']],'Цвет');
  sp.append(label('Код направления (латиница)',code),label('Название',title),label('Цвет',color),btn('Создать или обновить',()=>run(async t=>{
   if(!/^[a-z][a-z0-9_]{1,39}$/.test(code.value)||!title.value.trim())throw Error('INVALID_SPEC');await call('specialization.set',{code:code.value,label:title.value.trim(),active:true,color:color.value});if(active(t))await refresh(t)
  })));body.append(sp);picker(color,'Цвет');
 }
 function renderSummary(){
  body.replaceChildren();let c=card('Заказы по срокам · статистика рабочего LAB'),from=input('date',day().slice(0,8)+'01'),to=input('date',day()),report=el('section');c.append(label('Срок с',from),label('Срок по',to),btn('Рассчитать',()=>run(async t=>{
   if(!from.value||!to.value||from.value>to.value)throw Error('INVALID_FILTER');let p=await call('analytics.get',{from:from.value,to:to.value,scope:'all',metric:'orders',unit:''});if(!active(t))return;
   report.replaceChildren(pairs([['План',fmt(p.plan)],['Завершены',fmt(p.done)],['В работе',fmt(p.in_work)],['Выполнение плана',p.done_pct==null?'План не задан':fmt(p.done_pct)+'%']]));
   let loads=el('ul');for(let row of p.loads??[])loads.append(el('li',row.crew+': '+fmt(row.active)+' активных'));if(!loads.children.length)loads.append(el('li','Нет бригад'));report.append(el('h3','Загрузка бригад'),loads,el('p','Фактические суммы не подменяются черновиками.','ops-caption'));
   for(let r of p.money_series??[])report.append(pairs([['Дата завершения',r.day],['Оплата без НДС',money(r.revenue)],['Прибыль по внесённым фактам',money(r.profit)],['Записей без факта',fmt(r.actual_missing)]]));
  })),report);body.append(c);
 }
 run(refresh);
 return {dispose(){dead=true;epoch++;staff=[];crews=[];specs=[];for(let k of Object.keys(filters))filters[k]='';root.replaceChildren();}};
}
