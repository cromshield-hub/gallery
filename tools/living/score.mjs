import {commonPeriod} from '../../src/logic/transport.js'
import plan from '../data/animations/violin.json' with {type:'json'}

export const {notes,bass,periods}=plan
export const chimes=plan.chimes.map(({time,hz,gain})=>[time,hz,gain])
export const runs=plan.runs.map(({start,count,step,endX,jump})=>[start,count,step,endX,jump])
export const cycle = commonPeriod(Object.values(periods).flat())

// Strongest gusts pass through the branches before the quieter second swell.
export function gust(phase) {
  return .46 + .28*Math.sin(phase) + .17*Math.sin(2*phase-.9) + .08*Math.sin(5*phase+1)
}
