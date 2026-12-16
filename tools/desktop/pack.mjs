// Prepare reproducible voice packs from the repository's original Korean scripts only.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const works=Object.entries(JSON.parse(readFileSync('tools/data/private/chagall/docent.ko.json','utf8')))
  .map(([id,work])=>({id,...work}))
const root=resolve('build/docent')
mkdirSync(root,{recursive:true})
const engine=resolve('build/speech.mjs')
copyFileSync('tools/desktop/speech.mjs',engine)
for(const style of ['F1','M1']) {
  const dir=resolve(root,style)
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/plan.json',JSON.stringify({works}))
  execFileSync(process.execPath,[engine,dir,style],{cwd:resolve('build'),stdio:'inherit'})
  const audio=[]
  for(const work of works)
    for(const track of ['guide','story','answer'])
      for(const [index,line] of work[track].entries()) {
        const bytes=readFileSync(dir+'/'+work.id+'-'+track+'-'+index+'.pcm')
        const seconds=bytes.length/44100
        if(seconds<line.length*.037 || seconds>line.length*.45+3) throw Error('Unexpected speech duration for '+line)
        if(work===works[0] && track==='guide') audio.push(bytes,Buffer.alloc(15434))
      }
  const pcm=Buffer.concat(audio)
  const header=Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(pcm.length+36,4)
  header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16)
  header.writeUInt16LE(1,20)
  header.writeUInt16LE(1,22)
  header.writeUInt32LE(22050,24)
  header.writeUInt32LE(44100,28)
  header.writeUInt16LE(2,32)
  header.writeUInt16LE(16,34)
  header.write('data',36)
  header.writeUInt32LE(pcm.length,40)
  writeFileSync(root+'/Preview-'+style+'.wav',Buffer.concat([header,pcm]))
  copyFileSync('tools/desktop/install-voice.ps1',root+'/install-voice.ps1')
  writeFileSync(root+'/Apply-'+style+'.cmd',[
    '@echo off','cd /d "%LOCALAPPDATA%"',
    'powershell.exe -NoProfile -File "%~dp0install-voice.ps1" -Style '+style,
    'pause',''].join('\r\n'))
}
