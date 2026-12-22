import { BrowserWindow } from 'electron'
import type { DisplayInfo, PetMetrics, Point } from '@shared/types'
import { preloadPath } from './packs'
import { loadView } from './viewLoader'

export const BUBBLE_WIDTH = 408
export const BUBBLE_HEIGHT = 656

export class BubbleWindow {
  win: BrowserWindow | null = null
  private ready: Promise<void> | null = null
  private destroying = false
  private blurTimer: NodeJS.Timeout | null = null

  create(): void {
    const win = new BrowserWindow({
      width: BUBBLE_WIDTH,
      height: BUBBLE_HEIGHT,
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      resizable: false,
      movable: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      title: 'Grib console',
      webPreferences: {
        preload: preloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        spellcheck: false
      }
    })

    this.win = win
    win.setMenu(null)
    win.setAlwaysOnTop(true, 'screen-saver')
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

    win.on('blur', () => {
      if (!win.isVisible()) return
      if (this.blurTimer) clearTimeout(this.blurTimer)
      this.blurTimer = setTimeout(() => {
        if (this.destroying || win.isDestroyed()) return
        if (win.isVisible() && !win.webContents.isDevToolsOpened()) win.hide()
      }, 90)
    })
    win.on('focus', () => {
      if (this.blurTimer) clearTimeout(this.blurTimer)
      this.blurTimer = null
    })
    win.on('close', (event) => {
      if (!this.destroying) {
        event.preventDefault()
        win.hide()
      }
    })
    win.on('closed', () => {
      if (this.win === win) this.win = null
    })

    this.ready = loadView(win, 'bubble').catch((error) => {
      console.error('Failed to load bubble window:', error)
    })
  }

  async open(anchor: Point, metrics: PetMetrics, size: number, display: DisplayInfo): Promise<void> {
    if (!this.win || this.win.isDestroyed()) this.create()
    if (this.ready) await this.ready
    const win = this.win
    if (!win || win.isDestroyed()) return

    const work = display.workArea
    const gap = 18
    let x = anchor.x + metrics.right + gap
    if (x + BUBBLE_WIDTH > work.x + work.width - 8) {
      x = anchor.x - metrics.left - BUBBLE_WIDTH - gap
    }
    if (x < work.x + 8) x = work.x + 8
    if (x + BUBBLE_WIDTH > work.x + work.width - 8) {
      x = work.x + work.width - BUBBLE_WIDTH - 8
    }

    let y = anchor.y + 60 * Math.max(size, 0.6) - BUBBLE_HEIGHT
    if (y < work.y + 8) y = work.y + 8
    if (y + BUBBLE_HEIGHT > work.y + work.height - 8) {
      y = work.y + work.height - BUBBLE_HEIGHT - 8
    }
    y = Math.max(work.y + 8, y)

    win.setBounds(
      {
        x: Math.round(x),
        y: Math.round(y),
        width: BUBBLE_WIDTH,
        height: BUBBLE_HEIGHT
      },
      false
    )
    if (this.blurTimer) clearTimeout(this.blurTimer)
    this.blurTimer = null
    win.show()
    win.focus()
  }

  hide(): void {
    if (this.blurTimer) clearTimeout(this.blurTimer)
    this.blurTimer = null
    const win = this.win
    if (win && !win.isDestroyed() && win.isVisible()) win.hide()
  }

  toggle(anchor: Point, metrics: PetMetrics, size: number, display: DisplayInfo): Promise<void> | void {
    if (this.isOpen()) {
      this.hide()
      return
    }
    return this.open(anchor, metrics, size, display)
  }

  isOpen(): boolean {
    return Boolean(this.win && !this.win.isDestroyed() && this.win.isVisible())
  }

  send(channel: string, ...args: unknown[]): void {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send(channel, ...args)
    }
  }

  get webContentsId(): number | null {
    return this.win && !this.win.isDestroyed() ? this.win.webContents.id : null
  }

  destroy(): void {
    this.destroying = true
    if (this.blurTimer) clearTimeout(this.blurTimer)
    this.blurTimer = null
    if (this.win && !this.win.isDestroyed()) this.win.destroy()
    this.win = null
  }
}

export function displayForAnchor(displays: DisplayInfo[], anchor: Point): DisplayInfo {
  return displays.find(
    (d) =>
      anchor.x >= d.bounds.x &&
      anchor.x < d.bounds.x + d.bounds.width &&
      anchor.y >= d.bounds.y &&
      anchor.y < d.bounds.y + d.bounds.height
  ) ?? displays.find((d) => d.primary) ?? displays[0]
}
