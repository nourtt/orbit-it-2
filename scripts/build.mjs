import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
import {readFileSync, writeFileSync, mkdirSync, rmSync, cpSync} from 'node:fs'
import {resolve, basename} from 'node:path'

rmSync('dist', {force:true,recursive:true})
mkdirSync('dist')
const totals = {}
for (const mode of ['initial', 'optimized', 'window-only']) {
  for (const profile of [false,true]) {
    const control = mode === 'window-only'
    if (control && !profile) continue
    const dir = 'dist/' + (profile ? 'profile/' : '') + mode
    const result = await build({
      entryPoints:{app:'src/main.jsx'}, outdir:dir, bundle:true, minify:true,
      jsx:'automatic', format:'esm', target:'es2020', splitting:true, metafile:true,
      keepNames:profile, legalComments:'external',
      alias:{application:resolve('src/' + (control ? 'initial' : mode) + '/App.jsx'),
        ...(profile ? {'react-dom/client':'react-dom/profiling'} : {})},
      define:{WINDOW_ONLY:String(control), PROFILE:String(profile),'process.env.NODE_ENV':'"production"'}
    })
    const bridge = profile ? '<script src="../../backend.js"></script><script src="../../bridge.js"></script>' : ''
    writeFileSync(dir+'/index.html', `<!doctype html><html lang="en"><head>
      <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Orbit IT / ${mode} / Course completion</title><link rel="icon" href="data:,">
      <link rel="stylesheet" href="app.css">${bridge}</head>
      <body><div id="app"></div><script type="module" src="app.js"></script></body></html>`)
    if (!profile) {
      const outputs = result.metafile.outputs
      const initial = new Set()
      function visit(path) {
        if (initial.has(path)) return
        initial.add(path)
        for (const dep of outputs[path].imports) if (dep.kind !== 'dynamic-import' && !dep.external) visit(dep.path)
      }
      visit(dir+'/app.js')
      const chunks = Object.keys(outputs).filter(path=>path.endsWith('.js')).map(path=>({
        file:basename(path), startup:initial.has(path), bytes:outputs[path].bytes,
        gzip:gzipSync(readFileSync(path), {level:9}).length,
        luxon:Object.entries(outputs[path].inputs).reduce((n,[key,obj])=>n+(key.includes('/luxon/')?obj.bytesInOutput:0),0)
      }))
      totals[mode] = chunks
      writeFileSync('dist/'+mode+'-meta.json',JSON.stringify(result.metafile,null,2))
      console.table(chunks)
    }
  }
}
writeFileSync('dist/bundles.json',JSON.stringify(totals,null,2))
cpSync('node_modules/react-devtools-core/dist/backend.js','dist/backend.js')
cpSync('lab','dist',{recursive:true})
