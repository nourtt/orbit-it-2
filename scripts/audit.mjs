// Optional local Lighthouse run. No app rebuild or global package installation.
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {resolve, join} from 'node:path'
import {serve} from './serve.mjs'

const target = resolve('local-audits',new Date().toISOString().replaceAll(':','-'))
const runs = Number(process.env.RUNS || 3)
if (![1,3,5,7].includes(runs)) throw Error('Set RUNS to 1, 3, 5, or 7.')
for (const mode of ['initial','optimized']) {
  if (!existsSync('dist/'+mode+'/app.js')) throw Error('Build the project first with npm run build.')
}
const server = serve(0)
await once(server,'listening')
const url = 'http://127.0.0.1:'+server.address().port+'/'
const series = {initial:[], optimized:[]}
function runCLI(args) {
  return new Promise((accept,reject) => {
    const child = spawn(process.platform==='win32'?'npx.cmd':'npx',['--yes','lighthouse@12.8.2', ...args],
      {stdio:'inherit',shell:process.platform==='win32'})
    child.once('error',reject)
    child.once('exit',code=>code===0?accept():reject(Error('Lighthouse stopped with code '+code)))
  })
}
const median = nums => [...nums].sort((a,b)=>a-b)[Math.floor(nums.length/2)]
const fields = ['first-contentful-paint','largest-contentful-paint','total-blocking-time','speed-index','cumulative-layout-shift']
try {
  for(let i=0;i<runs;i++) for(const mode of (i%2===0?['initial','optimized']:['optimized','initial'])) {
    const dir=join(target,mode+'-'+(i+1))
    mkdirSync(dir,{recursive:true})
    console.log('Auditing',mode,i+1,'of',runs)
    await runCLI([url+mode+'/', '--preset=desktop','--only-categories=performance','--quiet',
      '--chrome-flags=--headless','--no-enable-error-reporting','--save-assets',
      '--output=html','--output=json','--output-path='+join(dir,'audit')])
    const json=readdirSync(dir).find(name=>name.endsWith('.report.json')) || 'audit.json'
    const lhr=JSON.parse(readFileSync(join(dir,json)))
    if (lhr.runtimeError || lhr.categories.performance.score==null) throw Error(lhr.runtimeError?.message || 'Missing performance score')
    const capture=lhr.audits['final-screenshot']?.details?.data
    if (capture) writeFileSync(join(dir,capture.includes('image/png')?'screen.png':'screen.jpg'),Buffer.from(capture.split(',')[1],'base64'))
    const entry={score:Math.round(lhr.categories.performance.score*100)}
    for(const key of fields) {
      const value=lhr.audits[key].numericValue
      if(!Number.isFinite(value)) throw Error('Missing metric '+key)
      entry[key]=value
    }
    series[mode].push(entry)
    console.table([entry])
  }
  const table=['metric,unit,initial_median,optimized_median,reduction_pct,score_gain_points']
  for(const key of ['score',...fields]) {
    const [a,b]=['initial','optimized'].map(m=>median(series[m].map(e=>e[key])))
    const score=key==='score'
    table.push([key,score?'points':key==='cumulative-layout-shift'?'ratio':'ms',a,b,
      score || !a ? '' : ((1-b/a)*100).toFixed(2),score?b-a:''].join(','))
  }
  writeFileSync(join(target,'comparison.csv'),table.join('\n')+'\n')
  writeFileSync(join(target,'measurements.json'),JSON.stringify(series,null,2))
  console.log('Lighthouse reports and DevTools traces saved in',target)
  console.log(table.join('\n'))
} finally {
  server.close()
}
