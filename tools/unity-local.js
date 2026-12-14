import {spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, rmSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'

const project = resolve('unity')
const version = readFileSync(join(project,'ProjectSettings/ProjectVersion.txt'),'utf8')
  .match(/^m_EditorVersion:\s*(\S+)/m)[1]
const editor = process.env.UNITY_EDITOR || join(process.env.ProgramFiles || 'C:\\Program Files',
  'Unity','Hub','Editor',version,'Editor','Unity.exe')
if (!existsSync(editor)) throw new Error('Unity '+version+' 실행 파일의 전체 경로를 UNITY_EDITOR에 지정하세요. 현재 경로 '+editor)
if (!existsSync(join(dirname(editor),'Data/PlaybackEngines/WebGLSupport/BuildTools'))) {
  throw new Error('Unity Hub에서 해당 Editor에 Web Build Support를 추가하세요.')
}

function run(name, method, quit) {
  const log = resolve('build',name+'.log')
  console.log(name,log)
  const args = ['-batchmode','-projectPath',project,'-buildTarget','WebGL',
    '-executeMethod','Gallery.Editor.'+method,'-logFile',log]
  if (quit) args.push('-quit')
  const result = spawnSync(editor,args,{stdio:'inherit'})
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(name+' 실패. 로그 확인 '+log)
}

mkdirSync('build',{recursive:true})
const report = 'build/PlayCheck.txt'
rmSync(report,{force:true})
run('Play','GalleryPlayCheck.Run',false)
const summary = readFileSync(report,'utf8')
if (!summary.startsWith('Unity '+version+' ')) throw new Error('Editor 버전 확인 필요. '+summary)
console.log(summary)
run('Build','GalleryBuild.Web',true)
