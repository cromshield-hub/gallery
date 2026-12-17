export {modelLibrary} from './library.js'
import models from './models.json' with {type:'json'}

// The catalog is portable. The browser keeps a copy of each versioned
// recipe and the last choice, without storing Three.js or source images.
export function casting(part,initial,library,restore=true){
 const options=models.filter(m=>m.roles.includes(part))
 if(part==='band.vocal')options.unshift({id:'original',label:'기존 보컬'})
 let selected=options.find(m=>m.id===initial)||options[0]
 let changed=false
 const ready=library.load(models,part).then(id=>{
  if(restore&&!changed)selected=options.find(m=>m.id===id)||selected
 }).catch(()=>{}) // Private browsing and file URLs may have no persistent storage.
 return {
  options,ready,
  get selected(){return selected},
  choose(id){
   const model=options.find(m=>m.id===id)
   if(!model)return false
   selected=model
   changed=true
   library.save(part,id).catch(()=>{})
   return true
  }
 }
}

export function showActor(root,active){
 root.visible=active
 // The CPU renderer walks a flat list rather than the Three.js scene graph.
 root.traverse(g=>{g.userData.off=!active;g.userData.performer=true})
}
