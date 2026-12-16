export async function picture(art) {
  const image = new Image()
  image.src = art.image
  try { await image.decode() }
  catch { throw Error('그림을 읽지 못했습니다 — '+art.title+' · 전시 폴더의 이미지 파일을 확인하세요.') }
  const canvas = document.createElement('canvas')
  const width = art.panel == null ? image.width : image.width / 3
  canvas.width = width
  canvas.height = image.height
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',art.alt||art.title)
  canvas.getContext('2d').drawImage(image, -(art.panel ?? 0)*width, 0)
  return [art.id,canvas]
}

export function copy(canvas,limit = Infinity) {
  const clone = canvas.cloneNode()
  const ratio = Math.min(1,limit/Math.max(canvas.width,canvas.height))
  clone.width = Math.max(1,Math.round(canvas.width*ratio))
  clone.height = Math.max(1,Math.round(canvas.height*ratio))
  clone.getContext('2d').drawImage(canvas,0,0,clone.width,clone.height)
  return clone
}
