import {galleryIndex} from './availability.mjs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export function galleryArgs(args,entries) {
  const options = args.filter(arg => arg === '--exhibition' || arg.startsWith('--exhibition='))
  if (!options.length) return args
  const preview = args[0] === 'preview'
  entries ??= galleryIndex(preview ? 'dist' : 'public')
  const ids = entries.filter(entry => !entry.pending).map(entry => entry.id)
  const id = options[0].slice('--exhibition='.length)
  if (options.length === 1 && entries.some(entry => entry.id === id && entry.pending)) {
    throw Error(id+' 전시 도판을 먼저 준비하세요. npm run prepare:art'+(preview ? ' 후 다시 빌드하세요.' : ''))
  }
  if (options.length !== 1 || !ids.includes(id)) {
    throw Error('전시 하나를 선택하세요. --exhibition=' + ids.join(' | --exhibition='))
  }
  if (args.some(arg => arg === '--open' || arg.startsWith('--open='))) {
    throw Error('--exhibition과 --open 중 하나만 지정하세요.')
  }
  return [...args.filter(arg => arg !== options[0]),'--open','/?gallery='+encodeURIComponent(id)]
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Keep Vite's native flags, keyboard shortcuts and signal handling.
  const vite = new URL('./bin/vite.js',import.meta.resolve('vite/package.json'))
  try {
    const args = galleryArgs(process.argv.slice(2))
    const command = args[0] === 'preview' ? ['preview'] : []
    process.argv = [process.execPath,fileURLToPath(vite),...command,'--host','127.0.0.1',...args.slice(command.length)]
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
  await import(vite)
}
