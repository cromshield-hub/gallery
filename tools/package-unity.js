import {mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export function packageUnity(root,mode) {
  const stage = mode === '--stage'
  const published = mode === '--published'
  const source = join(root,published ? 'release/Unity' : 'build/Unity/Build')
  const target = join(root,stage ? 'release/Unity' : 'dist/Unity/Build')
  const files = ['loader.js','framework.js','wasm','data'].map(ext => 'Unity.'+ext)
  const hashes = {}
  const expected = published && JSON.parse(readFileSync(join(source,'sha256.json'),'utf8'))
  for (const file of files) {
    const path = join(source,file)
    if ((stage || published) && statSync(path).size > 100*1024*1024) {
      throw new Error('GitHub file limit exceeded (100 MiB): '+file)
    }
    const data = readFileSync(path)
    if (!data.length || (file.endsWith('.wasm') && !WebAssembly.validate(data))) {
      throw new Error('Invalid Unity player file: '+file)
    }
    hashes[file] = createHash('sha256').update(data).digest('hex')
    if (published && hashes[file] !== expected[file]) throw new Error('Checksum mismatch: '+file)
  }
  mkdirSync(target,{recursive:true})
  for (const file of files) writeFileSync(join(target,file),readFileSync(join(source,file)))
  if (stage) writeFileSync(join(target,'sha256.json'),JSON.stringify(hashes,null,2)+'\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  packageUnity(process.cwd(),process.argv[2])
}
