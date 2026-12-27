import assert from 'node:assert/strict';
import {exportCSV,importCSV} from '../admin/catalogue-codec.js';
let c={schemaVersion:1,version:1,mode:'LAB',source:'Synthetic',settings:{vat:.22},services:[{id:'QA-01',group:'Учебный, пример',name:'Кавычки "да"',unit:'м²',category:'interior',status:'draft',rateGross:1000,minGross:null},{id:'QA-02',group:'Учебный',name:'Смета',unit:'шт.',category:'maintenance',status:'estimate',rateGross:null,minGross:0}]};
assert.deepEqual(importCSV('\uFEFF'+exportCSV(c)),c);assert.throws(()=>importCSV('a,b\n1,2'),/CSV_HEADER/);assert.throws(()=>importCSV(exportCSV(c).replace('"1000"','"=1+1"')),/CSV_NUMBER/);
console.log('PASS CSV roundtrip, BOM, quoted fields, null vs zero, unsafe tariff rejected');
