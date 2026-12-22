import type { PetPack } from '@shared/types'

export interface Texture {
  image: HTMLImageElement
  frames: number
  columns: number
  fps: number
  loop: boolean
}

function loadImage(src: string, name: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not decode sprite sheet "${name}".`))
    image.src = src
  })
}

/** Decodes every sprite sheet in the pack before the pet is shown. */
export async function loadTextures(pack: PetPack): Promise<Map<string, Texture>> {
  const entries = await Promise.all(
    Object.entries(pack.manifest.animations).map(async ([name, def]) => {
      const src = pack.images[name]
      if (!src) throw new Error(`Missing image data for animation "${name}".`)
      const image = await loadImage(src, name)
      const texture: Texture = {
        image,
        frames: Math.max(1, def.frames),
        columns: Math.max(1, def.columns),
        fps: Math.max(1, def.fps || 8),
        loop: Boolean(def.loop)
      }
      return [name, texture] as const
    })
  )
  return new Map(entries)
}
