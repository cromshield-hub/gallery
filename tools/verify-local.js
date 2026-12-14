import {preview} from 'vite'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

const engine = process.argv[2] ?? 'unity'
const host = '127.0.0.1'
const port = 4173
const server = await preview({preview:{host,port,strictPort:true}})
try {
  const child = spawn(process.execPath,['tools/check-browser.js',engine,'http://'+host+':'+port+'/'],
    {stdio:'inherit'})
  const [code] = await once(child,'exit')
  if (code !== 0) throw new Error(engine+' 브라우저 검증 실패')
} finally {
  await server.close()
}
