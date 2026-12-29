const zones=['river_park','zilart','kashirka'],sourceMedium={yandex:'cpc',vk:'cpc',offline:'qr'},creative=new Set(['creative_a','creative_b','microfiber','hanger','mirror']),keyword=new Set(['kw_01','kw_02','kw_03']);
export function parseLabMarketing(search){
 if(typeof search!=='string'||search.length>1500)return null;
 const p=new URLSearchParams(search),names=['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];if(names.some(k=>p.getAll(k).length>1))return null;
 const source=p.get('utm_source'),campaign=p.get('utm_campaign'),content=p.get('utm_content'),term=p.get('utm_term');
 if(!Object.hasOwn(sourceMedium,source)||p.get('utm_medium')!==sourceMedium[source]||!zones.some(z=>campaign===z+'_'+source))return null;
 if((content!==null&&!creative.has(content))||(term!==null&&!keyword.has(term)))return null;
 return Object.freeze({campaign,creative:content,keyword:term});
}
