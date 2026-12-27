const palette=['#baad96','#8eabb6','#94b4a0','#dcc49e','#9e9aa9','#a4bc9b','#b89c95','#94998e'];
const labels={NEW:'Новые',CONTACTED:'Связались',QUOTE:'Смета',APPROVED:'Согласованы',IN_PROGRESS:'В работе',COMPLETE:'Завершены',LOST:'Отказ'};
const fmt=n=>new Intl.NumberFormat('ru-RU').format(n);
const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2}).format(n);
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const amount=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
const svgNS='http://www.w3.org/2000/svg';
const add=(tag,text,cls)=>{let n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const svg=(tag,attrs={})=>{let n=document.createElementNS(svgNS,tag);for(let [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
export function analyticsModel(data){
 if(!data||data.kind!=='working_lab'||!data.counts||!Array.isArray(data.days)||data.days.length!==14)throw Error('Некорректный ответ аналитики');
 const counts={total:count(data.counts.total),active:count(data.counts.active),archived:count(data.counts.archived)};
 const statuses=Object.entries(data.active_statuses??{}).map(([id,n])=>({id,label:labels[id]??id,value:count(n),color:palette[Object.keys(labels).indexOf(id)]??palette[7]})).sort((a,b)=>(Object.keys(labels).indexOf(a.id)+8)%8-(Object.keys(labels).indexOf(b.id)+8)%8);
 const quoted=count(data.preliminary_quotes?.active_requests_with_snapshot),gross=amount(data.preliminary_quotes?.gross);
 if(counts.total!==counts.active+counts.archived||statuses.reduce((n,x)=>n+x.value,0)!==counts.active||quoted>counts.active||(!quoted&&gross!==null)||(quoted&&gross===null))throw Error('Несогласованный ответ аналитики');
 return {counts,statuses,quoted,gross,days:data.days.map(d=>({day:String(d.day),created:count(d.created_leads),quoted:count(d.quoted_requests),gross:amount(d.quote_gross)})),asof:String(data.as_of??'')};
}
function donut(rows,denominator,center,heading){
 let card=add('section',null,'wa-card wa-ring-card');card.append(add('h3',heading));if(!denominator){card.append(add('p','Нет записей','wa-empty'));return card}
 const ring=svg('svg',{viewBox:'0 0 124 124',role:'img','aria-label':heading+': '+rows.map(x=>x.label+' '+x.value).join(', ')});
 const c=2*Math.PI*47;ring.append(svg('circle',{cx:62,cy:62,r:47,fill:'none',stroke:'#373b37','stroke-width':12}));
 let offset=0;
 for(const x of rows){let length=x.value/denominator*c;if(length===0)continue;ring.append(svg('circle',{cx:62,cy:62,r:47,fill:'none',stroke:x.color,'stroke-width':12,'stroke-dasharray':length+' '+(c-length),'stroke-dashoffset':-offset,transform:'rotate(-90 62 62)'}));offset+=length;}
 let n=svg('text',{x:62,y:58,'text-anchor':'middle',class:'wa-ring-number'});n.textContent=fmt(center);let title=svg('text',{x:62,y:74,'text-anchor':'middle',class:'wa-ring-sub'});title.textContent='заявок';ring.append(n,title);
 const legend=add('ul',null,'wa-legend');
 for(let x of rows){let li=add('li'),chip=svg('svg',{viewBox:'0 0 12 12','aria-hidden':'true'});chip.append(svg('circle',{cx:6,cy:6,r:5,fill:x.color}));li.append(chip,add('span',x.label),add('strong',fmt(x.value)+' · '+fmt(Math.round(x.value/denominator*1000)/10)+'%'));legend.append(li);}
 card.append(ring,legend);return card;
}
function timeline(days,key,heading,description,formatter,color){
 let card=add('section',null,'wa-card wa-line-card');card.append(add('h3',heading),add('p',description,'wa-caption'));
 const vals=days.map(x=>x[key]);if(!vals.some(x=>x!=null&&x>0)&&!(key==='gross'&&vals.some(x=>x!=null))){card.append(add('p','Нет данных за последние 14 дней','wa-empty'));return card}
 const max=Math.max(1,...vals.filter(x=>x!=null)),w=330,h=110,x=i=>14+i*(w-28)/(days.length-1),y=v=>h-13-v/max*(h-26);
 let g=svg('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':heading+'; максимум '+formatter(max)});
 for(let tick of [0,.5,1])g.append(svg('line',{x1:14,x2:w-14,y1:y(max*tick),y2:y(max*tick),stroke:'#41463f','stroke-width':1}));
 let prior=null;for(let i=0;i<vals.length;i++){let val=vals[i];if(val==null){prior=null;continue;}if(prior!=null)g.append(svg('line',{x1:x(prior),y1:y(vals[prior]),x2:x(i),y2:y(val),stroke:color,'stroke-width':2.5,'stroke-linecap':'round'}));
 let dot=svg('circle',{cx:x(i),cy:y(val),r:3,fill:color});let tooltip=svg('title');tooltip.textContent=days[i].day+': '+formatter(val);dot.append(tooltip);g.append(dot);prior=i;}
 const axis=add('div',null,'wa-axis');axis.append(add('span',days[0].day.slice(5)),add('span','макс. '+formatter(Math.max(...vals.filter(x=>x!=null)))),add('span',days.at(-1).day.slice(5)));
 const details=add('details');details.append(add('summary','Значения по дням'));const table=add('table',null,'wa-table');for(let i=0;i<vals.length;i++){let tr=add('tr');tr.append(add('td',days[i].day),add('td',vals[i]==null?'Нет сметы':formatter(vals[i])));table.append(tr);}details.append(table);card.append(g,axis,details);return card;
}
export function renderWorkAnalytics(root,data){
 const a=analyticsModel(data),box=add('div',null,'wa-grid');
 let summary=add('section',null,'wa-card wa-summary');summary.append(add('h3','Рабочий LAB · заявки'),add('p','Актуальное состояние всех сохранённых заявок (не учебная база)','wa-caption'));
 const metrics=add('div',null,'wa-metrics');for(let [title,n] of [['Всего',a.counts.total],['Активные',a.counts.active],['Архив',a.counts.archived]]){let metric=add('div');metric.append(add('strong',fmt(n)),add('span',title));metrics.append(metric);}summary.append(metrics);
 let quote=add('section',null,'wa-card wa-summary');quote.append(add('h3','Предварительные сметы'),add('strong',a.gross==null?'Нет смет':money(a.gross),'wa-amount'),add('p',fmt(a.quoted)+' активных заявок со сметой. Только последняя сохранённая смета на заявку, с НДС. Это не оплата, не выручка и не прибыль.','wa-caption'));
 box.append(summary,quote,donut([{label:'Активные',value:a.counts.active,color:palette[2]},{label:'Архив',value:a.counts.archived,color:palette[0]}],a.counts.total,a.counts.total,'Активные / архив'),donut(a.statuses,a.counts.active,a.counts.active,'Статусы активных заявок'),timeline(a.days,'created','Новые заявки · 14 дней','Сохранённые заявки по дате создания (включая архив, без окончательно удалённых).',fmt,palette[2]),timeline(a.days,'gross','Последние сметы · 14 дней','Суммы последних смет активных заявок по дате фиксации. Пропуски — нет сметы; не денежный поток.',money,palette[3]));
 box.append(add('p','План, выплаты бригадам, фактические расходы и поступления пока не подключены.','wa-caption'));
 root.replaceChildren(box);
}
export function mountWorkAnalytics({root,crm,onError=()=>{}}){
 let dead=false,epoch=0;
 const top=add('div',null,'wa-toolbar'),h=add('h2','Аналитика'),btn=add('button','Обновить','secondary'),status=add('p',null,'wa-caption'),body=add('div');btn.type='button';status.setAttribute('role','status');status.setAttribute('aria-live','polite');top.append(h,btn);root.replaceChildren(top,status,body);
 async function load(){let t=++epoch;btn.disabled=true;body.replaceChildren();status.textContent='Загрузка данных…';
  try{const data=await crm.request('/rest/v1/rpc/crm_management_analytics','POST',{});if(dead||t!==epoch)return;renderWorkAnalytics(body,data);status.textContent='Состояние на '+new Date(data.as_of).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК';}
  catch(e){if(!dead&&t===epoch){body.replaceChildren();status.textContent='Не удалось загрузить аналитику';onError(e);}}
  finally{if(!dead&&t===epoch)btn.disabled=false}
 }
 btn.onclick=load;load();return{dispose(){dead=true;epoch++;root.replaceChildren();}};
}
