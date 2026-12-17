export function modelLibrary(){
 const connection=new Promise((resolve,reject)=>{
  const open=indexedDB.open('big-radio-cast',1)
  open.onupgradeneeded=()=>{
   open.result.createObjectStore('models',{keyPath:'id'})
   open.result.createObjectStore('selection')
  }
  open.onsuccess=()=>resolve(open.result)
  open.onerror=()=>reject(open.error)
  open.onblocked=()=>reject(new Error('Model database is busy'))
 })
 async function write(fn){
  const db=await connection
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['models','selection'],'readwrite')
   const result=fn(tx.objectStore('models'),tx.objectStore('selection'))
   tx.oncomplete=()=>resolve(result.result)
   tx.onabort=()=>reject(tx.error)
  })
 }
 return {
  load(records,part){
   return write((catalog,selection)=>{
    for(const m of records)catalog.put(m)
    return selection.get(part)
   })
  },
  save(part,id){return write((catalog,selection)=>selection.put(id,part))}
 }
}
