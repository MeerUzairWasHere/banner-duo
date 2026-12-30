import { byteLimit, fileType, type Preset, type Format } from './catalog'
export async function encode(canvas: HTMLCanvasElement, p: Preset, format: Format) {
  if (canvas.width !== p.exportPx.width || canvas.height !== p.exportPx.height)
    throw Error('Artwork is updating. Retry the download.')
  // Keep compression retries bound to the exact pixels requested, even if the user keeps typing.
  const { width, height } = canvas
  let source = canvas
  if (p.fileLimitMB || p.targetKB) {
    source = document.createElement('canvas')
    source.width = width
    source.height = height
    const ctx = source.getContext('2d')
    if (!ctx) throw Error('Could not prepare the download. Try again.')
    ctx.drawImage(canvas, 0, 0)
  }
  let mime = 'image/' + format
  const encodeAt = (quality: number) =>
    new Promise<Blob>((resolve, reject) =>
      source.toBlob(
        (blob) => {
          if (blob && blob.type === mime && blob.size) resolve(blob)
          else reject(Error('Could not create the image. Try a different format or browser.'))
        },
        mime,
        quality,
      ),
    )
  const target = p.targetKB ? p.targetKB * 1000 : Infinity
  let blob = await encodeAt(0.96)
  const alternative = format === 'png' && blob.size > byteLimit(p)
  if (alternative) {
    format = 'jpeg'
    mime = 'image/jpeg'
    blob = await encodeAt(0.96)
  }
  if (format === 'jpeg') {
    for (
      let quality = 0.9;
      quality >= 0.58 && blob.size > Math.min(target, byteLimit(p));
      quality -= 0.06
    )
      blob = await encodeAt(quality)
  }
  if (blob.size > byteLimit(p))
    throw Error('File exceeds ' + p.fileLimitMB + ' MB even as a JPG. Choose a simpler background.')
  const name = p.id + '-' + width + 'x' + height + '.' + fileType(format).toLowerCase()
  return {
    file: new File([blob], name, { type: mime }),
    overTarget: blob.size > target,
    alternative,
    placement: p,
  }
}
export function download(file: File) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  document.body.appendChild(a)
  try {
    a.click()
  } finally {
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  }
}
