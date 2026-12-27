export function leadSearchParams({text='',from='',to='',status='',archive='active',offset=0,limit=30}={}){
 text=String(text).trim();if(text.length>120||from&&to&&from>to)throw Error('Проверьте поиск и период');
 if(!['active','archived','all'].includes(archive)||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('Некорректный фильтр');
 return {p_text:text,p_from:from||null,p_to:to||null,p_status:status,p_archive:archive,p_offset:offset,p_limit:limit};
}
export function paging({total,offset,limit}){
 if(![total,offset,limit].every(Number.isSafeInteger)||total<0||offset<0||limit<1)throw Error('Некорректная страница');
 return {text:total?offset+1+'–'+Math.min(total,offset+limit)+' из '+total:'Нет заявок',prev:offset>0,next:offset+limit<total,prevOffset:Math.max(0,offset-limit),nextOffset:offset+limit};
}
