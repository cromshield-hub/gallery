import {Transport} from '../logic/transport.js'
import {timeTable} from '../logic/living.js'

export class Playback extends Transport {
  constructor(plan,now,reduced=false,levels={music:.72,ambient:.62,action:.76,docent:1}){
    const events=timeTable(plan)
    super([...plan.periods,...events.map(e=>e.period)],now,reduced)
    this.plan=plan
    this.levels=levels
    this.on=Object.fromEntries(plan.scene.effects.map(e=>[e.id,e.enabled]))
    this.events=events
  }
}
