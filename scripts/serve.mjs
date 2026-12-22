import http from 'node:http'
import {readFileSync} from 'node:fs'
import {resolve, extname, sep} from 'node:path'
import {pathToFileURL} from 'node:url'
const types = {'.css':'text/css','.html':'text/html','.js':'text/javascript','.json':'application/json'}
export function serve(port=4173) {
  const base = resolve('dist')
  return http.createServer((req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      const file = resolve(base, '.'+path+(path.endsWith('/')?'index.html':''))
      if (!file.startsWith(base+sep)) throw Error()
      const body = readFileSync(file)
      res.writeHead(200,{'Content-Type':(types[extname(file)] || 'text/plain')+'; charset=utf-8','Cache-Control':'no-store'})
      res.end(body)
    } catch {
      res.writeHead(404).end('Not found')
    }
  }).listen(port,'127.0.0.1')
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = serve(Number(process.env.PORT) || 4173)
  server.once('listening',() => console.log('Open http://127.0.0.1:'+server.address().port+'/'))
}
