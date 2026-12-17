import {mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const files = ['loader.js','framework.js','wasm','data'].map(ext => 'Unity.'+ext)
const limit = 100*1024*1024
const sha256 = data => createHash('sha256').update(data).digest('hex')

async function download(tag,file,request) {
  const url = 'https://github.com/cromshield-hub/gallery/releases/download/'+tag+'/'+file
  const response = await request(url,{signal:AbortSignal.timeout(120000)})
  if (!response.ok) throw Error('Unity download failed: '+file+' (HTTP '+response.status+')')
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > limit) throw Error('Unity file exceeds 100 MiB: '+file)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export async function packageUnity(root,mode,request=fetch) {
  const stage = mode === '--stage'
  const published = mode === '--published'
  const source = join(root,published ? 'release/Unity' : 'build/Unity/Build')
  const target = join(root,stage ? 'build/release/Unity' : 'dist/Unity/Build')
  const expected = published ? JSON.parse(readFileSync(join(source,'sha256.json'),'utf8')) : {}
  if ('tag' in expected && (typeof expected.tag !== 'string' || !/^unity-[a-f0-9]{16}$/.test(expected.tag))) {
    throw Error('Invalid Unity release tag')
  }
  const hashes = {}
  const player = new Map()
  for (const file of files) {
    let data
    if (expected.tag) {
      data = await download(expected.tag,file,request)
    } else {
      const path = join(source,file)
      if ((stage || published) && statSync(path).size > limit) throw Error('Unity file exceeds 100 MiB: '+file)
      data = readFileSync(path)
    }
    if (!data.length || (file.endsWith('.wasm') && !WebAssembly.validate(data))) {
      throw Error('Invalid Unity player file: '+file)
    }
    hashes[file] = sha256(data)
    if (published && hashes[file] !== expected[file]) throw Error('Checksum mismatch: '+file)
    player.set(file,data)
  }
  // The uncompressed WebGL player includes the Editor version in the UnityFS header.
  const stamp = readFileSync(join(root,'unity/ProjectSettings/ProjectVersion.txt'),'utf8')
  const version = stamp.match(/^m_EditorVersion:\s*(\S+)/m)?.[1]
  const data = player.get('Unity.data')
  const offset = data.indexOf('UnityFS\0')
  const header = offset < 0 ? '' : data.subarray(offset,offset+128).toString('latin1')
  const built = header.match(/UnityFS\x00.{4}[^\x00]*\x00([^\x00]+)\x00/s)?.[1]
  if (!version || built !== version) throw Error('Expected Unity '+version+', found '+(built || 'unknown')+' in Unity.data')
  mkdirSync(target,{recursive:true})
  for (const [file,data] of player) writeFileSync(join(target,file),data)
  if (stage) {
    const tag = 'unity-'+sha256(JSON.stringify(hashes)).slice(0,16)
    writeFileSync(join(target,'sha256.json'),JSON.stringify({tag,...hashes},null,2)+'\n')
    console.log('Unity release candidate:',tag,target)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await packageUnity(process.cwd(),process.argv[2])
}
