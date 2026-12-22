import { app } from 'electron'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Settings } from '@shared/types'

export function clampSize(size: number, min: number, max: number): number {
  if (!Number.isFinite(size)) return min
  return Math.round(Math.min(Math.max(size, min), max) * 100) / 100
}

export class SettingsStore {
  private readonly file: string
  private data: Settings
  private readonly minSize: number
  private readonly maxSize: number

  constructor(defaults: Settings, minSize: number, maxSize: number) {
    this.minSize = minSize
    this.maxSize = maxSize
    this.file = join(app.getPath('userData'), 'settings.json')
    this.data = { ...defaults, size: clampSize(defaults.size, minSize, maxSize) }
    this.load()
  }

  private load(): void {
    try {
      const parsed = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<Settings>
      if (typeof parsed.size === 'number') this.data.size = clampSize(parsed.size, this.minSize, this.maxSize)
      if (typeof parsed.floorMode === 'boolean') this.data.floorMode = parsed.floorMode
      if (typeof parsed.pack === 'string' && parsed.pack) this.data.pack = parsed.pack
    } catch {
      // First launch (or unreadable file): fall back to the defaults.
    }
  }

  get(): Settings {
    return { ...this.data }
  }

  size(value: number): Settings {
    this.data.size = clampSize(value, this.minSize, this.maxSize)
    this.persist()
    return this.get()
  }

  floorMode(enabled: boolean): Settings {
    this.data.floorMode = Boolean(enabled)
    this.persist()
    return this.get()
  }

  pack(id: string): Settings {
    this.data.pack = id
    this.persist()
    return this.get()
  }

  private persist(): void {
    try {
      mkdirSync(dirname(this.file), { recursive: true })
      writeFileSync(this.file, JSON.stringify(this.data, null, 2) + '\n', 'utf8')
    } catch (error) {
      console.error('Could not save settings:', error)
    }
  }
}
