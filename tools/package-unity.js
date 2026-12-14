import {accessSync,cpSync} from 'node:fs'
for (const ext of ['loader.js','framework.js','wasm','data']) {
  accessSync('build/Unity/Build/Unity.'+ext)
}
cpSync('build/Unity/Build','dist/Unity/Build',{recursive:true})
