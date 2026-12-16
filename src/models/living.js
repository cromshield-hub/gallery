export const channels={music:'음악',ambient:'환경음',action:'동작 소리',docent:'도슨트'}

export function livingPlan(scene,score,sounds){
  const effects=new Set()
  const periods=[score.seconds]
  for(const effect of scene.effects){
    if(!effect.id || effects.has(effect.id))throw Error('중복된 효과')
    effects.add(effect.id)
    periods.push(...effect.periods)
  }
  for(const sound of sounds)if(sound.period)periods.push(sound.period)
  if(!periods.every(n=>Number.isSafeInteger(n)&&n>0))throw Error('재생 주기를 확인하세요.')
  return {scene,score,sounds,periods}
}
