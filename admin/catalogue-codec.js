const SERVICE_KEYS=["id","group","name","unit","category","status","rateGross","minGross"];
const fail=msg=>{throw Error(msg);};
const CSV_HEADERS=["schemaVersion","version","mode","source","settings_json",...SERVICE_KEYS];

const csvCell=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
export function exportCSV(c){if(!c||!Array.isArray(c.services))fail("CATALOG_SCHEMA");return [CSV_HEADERS,...c.services.map(r=>[c.schemaVersion,c.version,c.mode,c.source,JSON.stringify(c.settings),...SERVICE_KEYS.map(k=>r[k])])].map(r=>r.map(csvCell).join(",")).join("\r\n")+"\r\n";}
function csvParse(s){if(typeof s!=="string"||s.length>2e6)fail("CSV_SIZE");s=s.replace(/^\uFEFF/,"");let rows=[],row=[],cell="",state=0;
 for(let i=0;i<s.length;i++){let ch=s[i];if(state===1){if(ch==='"'){if(s[i+1]==='"'){cell+='"';i++;}else state=2;}else cell+=ch;continue;}
  if(state===2&&ch!==","&&ch!=="\r"&&ch!=="\n")fail("CSV_QUOTE");
  if(ch==='"'){if(cell.length||state===2)fail("CSV_QUOTE");state=1;continue;}
  if(ch===","||ch==="\r"||ch==="\n"){row.push(cell);cell="";state=0;if(ch!==","){rows.push(row);row=[];if(ch==="\r"&&s[i+1]==="\n")i++;}}else cell+=ch;
 }if(state===1)fail("CSV_QUOTE");if(cell.length||row.length||state===2){row.push(cell);rows.push(row);}return rows;}
const decimal=s=>{if(!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s))fail("CSV_NUMBER");return Number(s);};
export function importCSV(text){const rows=csvParse(text);if(!rows.length||JSON.stringify(rows.shift())!==JSON.stringify(CSV_HEADERS))fail("CSV_HEADER");if(!rows.length)fail("CSV_EMPTY");
 const meta=rows[0].slice(0,5),services=rows.map(r=>{if(r.length!==CSV_HEADERS.length||JSON.stringify(r.slice(0,5))!==JSON.stringify(meta))fail("CSV_METADATA");const o={};SERVICE_KEYS.forEach((k,i)=>o[k]=["rateGross","minGross"].includes(k)?r[i+5]===""?null:decimal(r[i+5]):r[i+5]);return o;});
 return {schemaVersion:decimal(meta[0]),version:decimal(meta[1]),mode:meta[2],source:meta[3],settings:JSON.parse(meta[4]),services};}
