export function recordFacts(r,services,statuses){
 const n=x=>x!==null&&x!==''&&x!==undefined&&Number.isFinite(Number(x))&&Number(x)>0?Number(x):null;
 const fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:4});
 const l=n(r.length_cm),w=n(r.width_cm);
 const d=r.created_at?new Date(r.created_at):null;
 return [['Телефон',r.phone||'—'],['Услуга',services[r.service]??r.service??'—'],['Материал',r.material||'Не указан'],['Габариты',l!==null||w!==null?(l===null?'—':fmt(l))+' × '+(w===null?'—':fmt(w))+' см':'Не указаны'],['Площадь',l!==null&&w!==null?fmt(l*w/10000)+' м²':'Нужны оба размера'],['Стоимость','По смете · тарифы LAB не утверждены'],['Статус',statuses[r.status]??r.status??'—'],['Обращение',d&&!Number.isNaN(d.getTime())?d.toLocaleString('ru-RU'):'—']];
}
