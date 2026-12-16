// A loopback-only viewer for a prepackaged Unity player. Editing content does not run Vite.
import {createServer} from 'node:http'
import {readFile,realpath} from 'node:fs/promises'
import {resolve,extname,relative,isAbsolute} from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const types={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript',
  '.css':'text/css','.wasm':'application/wasm','.data':'application/octet-stream',
  '.ogg':'audio/ogg','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'}
const output=fileURLToPath(new URL('../dist/',import.meta.url))

export async function staticFile(root,url) {
  const name=decodeURIComponent(new URL(url,'http://127.0.0.1').pathname).slice(1)||'index.html'
  const type=types[extname(name).toLowerCase()]
  if(!type||/[\\:\0]/.test(name))throw Error('Unsupported file')
  const base=await realpath(root)
  const path=await realpath(resolve(base,name))
  const rel=relative(base,path)
  if(isAbsolute(rel)||rel.startsWith('..'))throw Error('Outside the gallery')
  return {type,body:await readFile(path)}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const host='127.0.0.1:4173'
  await staticFile(output,'/Unity/Build/Unity.loader.js')
  const server=createServer(async(req,res)=>{
    if(req.headers.host!==host || !['GET','HEAD'].includes(req.method))return res.writeHead(403).end()
    try {
      const {type,body}=await staticFile(output,req.url)
      res.writeHead(200,{'Content-Type':type,'Content-Length':body.length,'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff'})
      res.end(body)
    } catch {res.writeHead(404).end()}
  })
  server.listen(4173,'127.0.0.1',()=>{
    const url='http://'+host+'/'
    console.log('Open '+url+'   Ctrl+C to stop')
    if(process.platform==='win32')spawn('explorer.exe',[url])
  })
}
