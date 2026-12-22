import { app } from 'electron'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { PetManifest, PetPack } from '@shared/types'

export const DEFAULT_PACK_ID = 'ravi'

export function petsRoot(): string {
  return app.isPackaged ? join(process.resourcesPath, 'pets') : join(app.getAppPath(), 'pets')
}

export function resourcePath(name: string): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'resources', name)
    : join(app.getAppPath(), 'resources', name)
}

export function preloadPath(): string {
  return join(__dirname, '../preload/index.js')
}

export function hasPack(id: string): boolean {
  return existsSync(join(petsRoot(), id, 'pet.json'))
}

/** Every installed pet pack, by folder id and display name. */
export function listPacks(): Array<{ id: string; name: string }> {
  const root = petsRoot()
  if (!existsSync(root)) return []
  const packs: Array<{ id: string; name: string }> = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const file = join(root, entry.name, 'pet.json')
    if (!existsSync(file)) continue
    try {
      const manifest = JSON.parse(readFileSync(file, 'utf8')) as PetManifest
      packs.push({ id: entry.name, name: manifest.name ?? entry.name })
    } catch {
      packs.push({ id: entry.name, name: entry.name })
    }
  }
  return packs
}

export function loadManifest(id: string = DEFAULT_PACK_ID): PetManifest {
  const file = join(petsRoot(), id, 'pet.json')
  if (!existsSync(file)) throw new Error(`Pet pack not found: ${file}`)
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as PetManifest

  if (!manifest?.frame || !manifest.animations) {
    throw new Error(`Pet pack ${id} is missing its frame or animations section.`)
  }
  if (!manifest.animations.idle) {
    throw new Error(`Pet pack ${id} needs at least an "idle" animation.`)
  }
  if (manifest.frame.width <= 0 || manifest.frame.height <= 0) {
    throw new Error(`Pet pack ${id} has an invalid frame size.`)
  }
  for (const [name, animation] of Object.entries(manifest.animations)) {
    if (!Number.isInteger(animation.frames) || animation.frames < 1) {
      throw new Error(`Animation "${name}" must have at least one frame.`)
    }
    if (!Number.isInteger(animation.columns) || animation.columns < 1) {
      throw new Error(`Animation "${name}" has an invalid column count.`)
    }
    if (!animation.file) throw new Error(`Animation "${name}" is missing its file.`)
  }
  return manifest
}

export function loadPack(id: string = DEFAULT_PACK_ID): PetPack {
  const manifest = loadManifest(id)
  const dir = join(petsRoot(), id)
  const images: Record<string, string> = {}

  for (const [name, animation] of Object.entries(manifest.animations)) {
    const file = join(dir, animation.file)
    if (!existsSync(file)) {
      throw new Error(`Missing sprite sheet for "${name}": ${file}`)
    }
    const base64 = readFileSync(file).toString('base64')
    images[name] = `data:image/png;base64,${base64}`
  }

  return { manifest, images }
}
