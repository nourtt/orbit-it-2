const $ = selector => document.querySelector(selector)
const frame = $('iframe'), result = $('#result')
const delay = ms => new Promise(resolve => setTimeout(resolve,ms))
const twoFrames = w => new Promise(resolve => w.requestAnimationFrame(() => w.requestAnimationFrame(resolve)))
const median = values => [...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]
const round = n => Math.round(n*100)/100
const num = n => round(n).toLocaleString('en-US',{maximumFractionDigits:2})
const byId = (obj,key) => obj.map(x=>x[key])
async function wait(check) {
  for (let n=0;n<500;n++) {
    if (check()) return
    await delay(20)
  }
  throw Error('Timeout while checking ' + check)
}
function size() {
  const s = Math.min(1, $('.viewer').clientWidth / 1200)
  frame.style.transform = 'scale('+s+')'
  $('.viewer').style.height = 950*s+'px'
}
window.addEventListener('resize',size)
async function openApp(path) {
  const loaded = new Promise(resolve => frame.onload = resolve)
  frame.src = path + '/?trial=' + Date.now()
  size()
  await loaded
  const w = frame.contentWindow, d = w.document
  await wait(()=>d.querySelector('.star'))
  return [w,d]
}
async function profile(mode) {
  const [w, d] = await openApp('profile/' + mode)
  const m = w.metrics
  if (!m) throw Error('Missing profiling build')
  await delay(150)
  const mounted = d.querySelectorAll('[data-row]').length
  const first = d.querySelector('.star')
  const mount = m.commits[0]
  w.recordCommit()
  for (let n=0;n<7;n++) {
    first.click()
    await twoFrames(w)
    if (first.getAttribute('aria-pressed') !== String(n%2 === 0)) throw Error('Save failed')
  }
  w.finishRecording()
  await wait(()=>!!w.devtoolsProfile)
  const commits = w.devtoolsProfile.dataForRoots[0].commitData
  const react = m.commits.slice(1)
  if (react.length !== 7 || commits.length !== 7) throw Error('Expected seven updates, got '+react.length+' / '+commits.length)
  const summary = {mounted, mountMs:mount.actualDuration, rows:median(byId(react,'rows')),
    devtoolsMs:median(byId(commits,'duration')), reactMs:median(byId(react,'actualDuration'))}
  return {summary, mount, updates:react, devtools:commits.map(c=>({
    duration:c.duration, timestamp:c.timestamp, renderedFibers:c.fiberActualDurations.length
  }))}
}
// Finish each interaction once the intended DOM change is committed and laid out.
// Polling for animation frames can instead measure host scheduling in a remote browser.
function toLayout(w, action, ready, label) {
  return new Promise((resolve,reject) => {
    const d = w.document
    const timeout = setTimeout(()=>{observer.disconnect();reject(Error('Timed out on '+label))},15000)
    const observer = new w.MutationObserver(() => {
      if (!ready()) return
      observer.disconnect()
      d.body.getBoundingClientRect()
      const entry=w.performance.measure(label,{start})
      clearTimeout(timeout)
      resolve(entry.duration)
    })
    observer.observe(d.getElementById('app'),{subtree:true,childList:true,attributes:true,characterData:true})
    const start = w.performance.now()
    action()
  })
}

async function trial(mode) {
  const [w,d] = await openApp(mode)
  const ready = w.performance.getEntriesByName('orbit-mounted')[0].startTime
  await twoFrames(w)
  const mounted = d.querySelectorAll('[data-row]').length
  const elements = d.getElementsByTagName('*').length
  const first = d.querySelector('.star')
  const save = await toLayout(w, () => first.click(), () => first.getAttribute('aria-pressed')==='true', 'orbit-save')
  const input = d.querySelector('input')
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set
  const count = () => Number(d.querySelector('[role=table]').getAttribute('aria-rowcount')) - 1
  const search = await toLayout(w, () => {
    setter.call(input,'Database Systems')
    input.dispatchEvent(new w.Event('input',{bubbles:true}))
  }, () => count()!==5000, 'orbit-search')
  const matches = count()
  if (matches!==667 || !d.querySelector('.saved').textContent.includes('(1)')) throw Error('Filter or save failed')
  const resources = () => w.performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).map(r=>r.name.split('/').pop())
  const startup = resources()
  const insights = await toLayout(w, () => d.querySelector('.primary').click(),
    () => d.querySelector('dialog[open] .hist'), 'orbit-insights')
  const months = Array.from(d.querySelectorAll('.hist div'), n=>parseInt(n.textContent,10))
  if (months.length!==12 || months.reduce((a,b)=>a+b,0)!==matches) throw Error('Monthly data mismatch')
  const deferred = resources().filter(f=>!startup.includes(f))
  return {ready, save, search, insights, elements, mounted, matches, months, startup, deferred}
}
function table(data, fields) {
  return '<table><thead><tr><th>Metric</th><th>Initial</th><th>Optimized</th><th>Reduction</th></tr></thead><tbody>' +
    fields.map(([key, label])=>{
      const a=data.initial.summary[key], b=data.optimized.summary[key]
      return '<tr><td>'+label+'</td><td>'+num(a)+'</td><td>'+num(b)+'</td><td>'+
        (a ? ((1-b/a)*100).toFixed(2)+'%' : '—')+'</td></tr>'
    }).join('')+'</tbody></table>'
}
async function run(kind) {
  const isProfile = kind === 'profile'
  const data = {test:kind, browser:navigator.userAgent, frame:[1200,950], initial:{},optimized:{}}
  const note=$('#note')
  result.innerHTML=''
  $('pre').hidden=$('#details').hidden=$('#download').hidden=true
  $('#load').disabled=$('#profile').disabled=true
  try {
    if (isProfile) {
      for (const mode of ['initial','window-only','optimized']) {
        note.textContent='React DevTools recording seven saves in the '+mode+' build…'
        data[mode]=await profile(mode)
      }
      result.innerHTML='<h2>React rendering</h2><p>React DevTools Core 6.1.5 and React Profiler 18.3.1. One mount per build, then median of seven toggles of IT-00001.</p>'+
        table(data,[['mounted','Rows mounted at the top'],['mountMs','Mount, React Profiler (ms)'],['rows','Row calls per save'],['devtoolsMs','Save, DevTools render (ms)'],['reactMs','Save, React Profiler (ms)']])+
        '<h2>Recorded commits</h2><p>DevTools render time in ms. The window-only control renders '+data['window-only'].summary.rows+' rows per save without memoization.</p>'+
        '<table><tr><th>Build</th>'+Array.from({length:7},(_,i)=>'<th>Save '+(i+1)+'</th>').join('')+'</tr>'+
        ['initial','window-only','optimized'].map(m=>'<tr><td>'+m+'</td>'+data[m].devtools.map(c=>'<td>'+num(c.duration)+'</td>').join('')+'</tr>').join('')+'</table>'
      note.textContent='Recording complete. All three builds passed seven save checks each.'
    } else {
      for (const mode of ['initial','optimized']) data[mode].runs=[]
      for(let i=0;i<5;i++) {
        for(const mode of i%2 ? ['optimized','initial'] : ['initial','optimized']) {
          note.textContent='Production trial '+(i+1)+' of 5, '+mode+' build…'
          data[mode].runs.push(await trial(mode))
        }
      }
      const fields=[['ready','Navigation to React mount (ms)'],['save','Save to layout (ms)'],['search','Search to layout (ms)'],['insights','First insights layout (ms)'],['elements','DOM elements at startup'],['mounted','Mounted data rows']]
      for(const mode of ['initial','optimized']) data[mode].summary=Object.fromEntries(fields.map(([k])=>[k,median(byId(data[mode].runs,k))]))
      const matches = data.initial.runs[0].matches
      for(const mode of ['initial','optimized']) for(const r of data[mode].runs) {
        if (r.matches!==matches || r.deferred.length !== Number(mode==='optimized')) throw Error('Different results or incorrect chunk loading')
      }
      result.innerHTML='<h2>Production timings</h2><p>Five trials per build, alternating order. Medians from the browser’s User Timing API. Layout timings exclude paint.</p>'+table(data,fields)+
        '<h2>JavaScript requests</h2><p>Resource Timing entries on the final trial of each build.</p><table><tr><th>Build</th><th>Startup</th><th>On first insights open</th></tr>'+
        ['initial','optimized'].map(m=>{const r=data[m].runs.at(-1);return '<tr><td>'+m+'</td><td>'+r.startup.join(', ')+'</td><td>'+(r.deferred.join(', ')||'None')+'</td></tr>'}).join('')+'</table>'
      note.textContent='All ten trials passed. The Database Systems search returned '+matches+' enrolments every time.'
    }
    const json=JSON.stringify(data,(_,v)=>typeof v==='number'?round(v):v,2)
    $('pre').textContent=json
    $('#download').href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
    $('#download').download='orbit-'+kind+'.json'
    $('#details').hidden=$('#download').hidden=false
  } catch(error) { note.textContent=String(error); console.error(error) }
  finally { $('#load').disabled=$('#profile').disabled=false }
}
$('#profile').onclick=()=>run('profile')
$('#load').onclick=()=>run('load')
$('#details').onclick=()=>{$('pre').hidden=!$('pre').hidden}
