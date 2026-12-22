// No external modules. Recompute every reported median and percentage from the saved runs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {records, summarize} from '../src/shared/model.js'
import {once} from 'node:events'
import {serve} from './serve.mjs'
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const load = read('evidence/production.json')
const profile = read('evidence/profile.json')
const js = read('evidence/bundles.json')
const modes = ['initial','optimized']
const med = a => [...a].sort((a,b)=>a-b)[Math.floor(a.length/2)]
const ref = records.filter(r=>r.course==='Database Systems')
const months = Array.from({length:12},(_,m) => ref.filter(r=>Number(r.enrolled.slice(5,7))===m+1).length)
assert.deepEqual(summarize(records),[5000,3364,1160,476])
for(const m of [...modes,'window-only']) {
  const p = profile[m]
  assert.equal(p.devtools.length,7)
  assert.equal(p.updates.length,7)
  assert.equal(p.summary.devtoolsMs,med(p.devtools.map(u=>u.duration)))
  assert.equal(p.summary.reactMs,med(p.updates.map(u=>u.actualDuration)))
  assert.equal(p.summary.rows,med(p.updates.map(u=>u.rows)))
  assert.equal(p.summary.mountMs,p.mount.actualDuration)
  assert.equal(p.summary.mounted,p.mount.rows)
  assert.ok(p.updates.every(u=>u.rows===({initial:5000,optimized:1,'window-only':11})[m]))
}
for(const m of modes) {
  const {runs,summary} = load[m]
  assert.equal(runs.length,5)
  for (const k of Object.keys(summary)) assert.equal(med(runs.map(r=>r[k])),summary[k])
  for (const r of runs) {
    assert.deepEqual(r.months,months)
    assert.equal(r.matches,ref.length)
    assert.equal(r.mounted,profile[m].summary.mounted)
    for(const [key,flag] of [['startup',true],['deferred',false]]) {
      assert.deepEqual([...r[key]].sort(),js[m].filter(f=>f.startup===flag).map(f=>f.file).sort())
    }
  }
}
const table=['metric,unit,initial,optimized,reduction_percent,samples_per_build']
function add(name,unit,fn,n) {
  const [a,b]=modes.map(fn)
  table.push([name,unit,a,b,((a-b)*100/a).toFixed(2),n].join(','))
}
for(const [key,name] of Object.entries({ready:'Navigation to React mount',save:'Save to layout',search:'Search to layout',insights:'First insights layout',elements:'DOM elements',mounted:'Rows mounted'})) {
  add(name,['elements','mounted'].includes(key)?'count':'ms',m=>load[m].summary[key],5)
}
add('React mount render','ms',m=>profile[m].summary.mountMs,1)
add('React DevTools save render','ms',m=>profile[m].summary.devtoolsMs,7)
add('RecordRow calls per save','count',m=>profile[m].summary.rows,7)
for(const [key,name] of [['bytes','Minified JS'],['gzip','Gzip JS']]) {
  for (const startup of [true,false]) {
    add(name+(startup?' at startup':' after insights'),'bytes',m=>js[m].reduce((n,f)=>n+(!startup||f.startup?f[key]:0),0),1)
  }
}
const csv=table.join('\n')+'\n'
if(process.argv.includes('--csv')) fs.writeFileSync('evidence/comparison.csv',csv)
else assert.equal(fs.readFileSync('evidence/comparison.csv','utf8'),csv)
console.log(csv)
if(fs.existsSync('dist/index.html')) {
  const app=serve(0)
  await once(app,'listening')
  const base='http://127.0.0.1:'+app.address().port
  try {
    for(const p of ['/','/initial/','/optimized/','/profile/initial/','/profile/optimized/','/profile/window-only/','/backend.js','/bridge.js','/lab.js']) {
      const r=await fetch(base+p)
      assert.equal(r.status,200,p)
      assert.ok((await r.text()).length>20)
    }
    for(const m of modes) for(const f of read('dist/bundles.json')[m]) {
      const r=await fetch(base+'/'+m+'/'+f.file)
      assert.equal((await r.arrayBuffer()).byteLength,f.bytes)
    }
    assert.equal((await fetch(base+'/package.json')).status,404)
  } finally {app.close()}
}
console.log('All checks passed.')
