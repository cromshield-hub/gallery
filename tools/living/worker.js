// Reconstruct short solo notes and render the four synchronized loops off the UI thread.
self.onmessage=async({data})=>{
  try {
    const recordings=await Promise.all(data.map(async({pitch,fundamental,packed})=>{
      const raw=atob(packed)
      const bytes=new Uint8Array(raw.length)
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const samples=new Int16Array(await new Response(stream).arrayBuffer())
      return {pitch,fundamental,samples}
    }))
    const audio=tracks(recordings)
    self.postMessage({audio},audio.map(x=>x.pcm.buffer))
  } catch(err) {self.postMessage({error:err.message})}
}
