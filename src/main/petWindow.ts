import { BrowserWindow } from 'electron'
import type { PetWindowBounds } from '@shared/types'
import { preloadPath } from './packs'
import { loadView } from './viewLoader'

export class PetWindowController {
  win: BrowserWindow | null = null
  interactive = false
  private shown = false
  private hiddenByUser = false
  private lastBounds = ''

  async create(): Promise<void> {
    const win = new BrowserWindow({
      width: 300,
      height: 300,
      x: 120,
      y: 120,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      focusable: false,
      alwaysOnTop: true,
      hasShadow: false,
      thickFrame: false,
      title: 'Grib',
      webPreferences: {
        preload: preloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        backgroundThrottling: false,
        spellcheck: false
      }
    })

    this.win = win
    win.setMenu(null)
    win.setAlwaysOnTop(true, 'screen-saver')
    win.setIgnoreMouseEvents(true, { forward: true })
    this.interactive = false
    this.shown = false
    this.hiddenByUser = false
    this.lastBounds = ''

    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.on('closed', () => {
      if (this.win === win) this.win = null
    })

    await loadView(win, 'pet')
  }

  send(channel: string, ...args: unknown[]): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send(channel, ...args)
    }
  }

  applyBounds(bounds: PetWindowBounds): void {
    const win = this.win
    if (!win || win.isDestroyed()) return
    if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)) return

    const next = {
      x: Math.round(bounds.x),
      y: Math.round(bounds.y),
      width: Math.round(Math.min(Math.max(bounds.width, 80), 1400)),
      height: Math.round(Math.min(Math.max(bounds.height, 80), 1400))
    }
    const key = `${next.x},${next.y},${next.width},${next.height}`
    if (key === this.lastBounds) return
    this.lastBounds = key
    win.setBounds(next, false)

    if (!this.shown && !this.hiddenByUser) {
      this.shown = true
      win.showInactive()
    }
  }

  setInteractive(interactive: boolean): void {
    const win = this.win
    if (!win || win.isDestroyed()) return
    const next = Boolean(interactive)
    if (next === this.interactive) return
    this.interactive = next
    if (next) {
      win.setIgnoreMouseEvents(false)
    } else {
      win.setIgnoreMouseEvents(true, { forward: true })
    }
  }

  hide(): void {
    const win = this.win
    if (!win || win.isDestroyed()) return
    this.hiddenByUser = true
    win.hide()
  }

  show(): void {
    const win = this.win
    if (!win || win.isDestroyed()) return
    this.hiddenByUser = false
    if (!this.shown) {
      this.shown = true
      this.lastBounds = ''
    }
    win.showInactive()
  }

  isShown(): boolean {
    return this.shown && !this.hiddenByUser
  }

  get webContentsId(): number | null {
    return this.win && !this.win.isDestroyed() ? this.win.webContents.id : null
  }
}
