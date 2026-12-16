import plan from '../data/animations/violin.json' with {type:'json'}

// Omit an entry from the plan to remove it, or set enabled to false for opt-in.
export const effects=plan.effects.map(({id,label,enabled,parent})=>[id,label,enabled,parent])

export function settings(saved={}) {
  return Object.fromEntries(effects.map(([id,,on])=>[id,typeof saved?.[id]==='boolean'?saved[id]:on]))
}

export function enabledEffects(selected) {
  return Object.fromEntries(effects.map(([id,,,parent])=>[id,selected[id]&&(!parent||selected[parent])]))
}
