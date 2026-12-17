// Nos Galan, arranged in seven 16-bar rounds. Durations are eighth notes.
const call=[[74,3],[72,1],[71,2],[69,2],[67,2],[69,2],[71,2],[67,2]]
const answer=[[69,1],[71,1],[72,1],[69,1],[71,3],[69,1],[67,2],[66,2],[67,4]]
const bridge=[[69,3],[71,1],[72,2],[69,2],[71,3],[72,1],[74,2],[69,2],
  [71,1],[73,1],[74,1],[76,1],[78,3],[79,1],[78,2],[76,2],[74,4]]
const close=[[76,1],[76,1],[76,1],[76,1],[74,3],[72,1],[71,2],[69,2],[67,4]]
const melody=[...call,...answer,...call,...answer,...bridge,...call,...close]
const G=[43,55,59,62],C=[36,55,60,64],D=[38,54,57,62],Em=[40,55,59,64],
  Am=[45,57,60,64],A=[45,55,61,64],Bm=[47,54,59,62],D7=[38,54,60,62]
const chords=[G,G,G,G,D,G,G,G, G,Bm,Em,G,Am,G,G,G,
  D,D,G,G,Bm,D,D,D7, G,G,G,Em,C,G,G,G]
export function deck(score,play,onChord){
  for(const [i,[start,lead]] of score.sections.entries()){
    const home=start*score.bpm/60
    const key=[0,0,2,2,0,0,2][i]
    const quiet=i===3, finale=i===6
    let beat=0
    for(const [n,eighths] of melody){
      const dur=eighths/2, echo=beat%16>=8
      const voice=echo&&i===1?'flute':echo&&i===4?'clarinet':lead
      const accent=beat%4===0?1:beat%1===0?.9:.78
      const at=home+beat
      play(voice,n+key,at,dur*(quiet?.99:.9),accent*(voice==='violin'?.44:.67),.04,'melody')
      if((i===0&&echo)||finale||i===2&&beat>=32)
        play('glock',n+key+12,at+.012,dur*.52,.13,-.28)
      if(i===5||finale)play(i===5?'piano':'violin',n+key-12,at,dur*.92,.22,.3)
      beat+=dur
    }
    for(let b=0;b<64;b+=2){
      let [root,...triad]=chords[b/2]
      if((b===6||b===22||b===54)&&i%2)triad=Em.slice(1)
      const t=home+b, end=b===62
      // Optional visual accompaniment, independent of the audio events.
      onChord?.(t,triad.map(n=>n+key))
      // The leading tone resolves on the second beat of each cadence.
      const resolve=b===12||b===28||b===60
      const low=b%4&&!end&&root===chords[b/2-1][0]?root+7:root
      play(quiet?'cello':'bass',low+key,t,quiet?1.9:.78,quiet?.16:.34,-.04,'bass')
      if(end&&finale)play('piano',31+key,t,2,.44)
      for(const [j,pitch] of triad.entries()){
        const note=(resolve?D[j+1]:pitch)+key
        if(quiet||i===4){
          play('piano',pitch+key,t+j*.5,.86,.21,-.32)
          if(j===1)play('piano',triad[0]+12+key,t+1.5,.45,.14,.32)
        }else{
          play(i===2?'piano':'pizz',note,t+1+.014*j,.5,.19,.28)
          if(finale||i===1)play('piano',pitch+key,t+.01*j,.92,.13,-.4)
        }
        if((i>=4||i===2)&&j!==1)play('viola',pitch+key-12,t,2,.092,j?.44:-.46)
      }
      if(!quiet&&!end)for(let k=0;k<4;k++){
        if(i===0&&b<8&&k%2)continue
        play('sleigh',92+(k%2)*2,t+k*.5,.13,k===2?.104:k%2?.04:.065,-.34)
      }
      if((b===14||b===30||b===46)&&!quiet){
        for(const [j,n] of (b===46?[62,66,69]:[62,67,71]).entries())
          play('celesta',n+key+12,t+.5+j*.5,.34,.23,.44)
      }
    }
  }
}
