import assert from 'node:assert/strict';
import {createRenderGate} from '../admin/session-render-gate.js';
let token='synthetic-A',view='leads';const g=createRenderGate(()=>token,()=>view);
const first=g.capture();assert.equal(first(),true);
g.invalidate();assert.equal(first(),false);
const second=g.capture();token=null;assert.equal(second(),false);
token='synthetic-B';const third=g.capture();view='pricing';assert.equal(third(),false);
const fourth=g.capture();assert.equal(fourth(),true);g.invalidate();assert.equal(fourth(),false);
console.log('PASS: stale protected render blocked across logout, new token, and profile change');
