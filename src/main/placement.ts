import { BrowserWindow } from 'electron'
import type { DisplayInfo } from '@shared/types'
import { preloadPath } from './packs'
import { loadView } from './viewLoader'

const TARGET_WINDOW_SIZE = 96

export class TargetWindow {
  win: BrowserWindow | null = null
  point = { x: 0, y: 0 }

  show(point: { x: number; y: number }): void {
    this.clear()
    this.point = { ...point }
    const win = new BrowserWindow({
      x: Math.round(point.x - TARGET_WINDOW_SIZE / 2),
      y: Math.round(point.y - TARGET_WINDOW_SIZE / 2),
      width: TARGET_WINDOW_SIZE,
      height: TARGET_WINDOW_SIZE,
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
      title: 'Snack',
      webPreferences: {
        preload: preloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    })
    this.win = win
    win.setMenu(null)
    win.setAlwaysOnTop(true, 'screen-saver')
    win.setIgnoreMouseEvents(true)
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.on('closed', () => {
      if (this.win === win) this.win = null
    })
    loadView(win, 'target')
      .then(() => {
        if (this.win === win && !win.isDestroyed()) win.showInactive()
      })
      .catch((error) => console.error('Failed to show target window:', error))
  }

  clear(): void {
    const win = this.win
    this.win = null
    if (win && !win.isDestroyed()) win.destroy()
  }
}

export class PlacementController {
  active = false
  private windows: BrowserWindow[] = []
  private closing = false
  private displayBySender = new Map<number, DisplayInfo>()
  private onPick: (display: DisplayInfo, local: { x: number; y: number }) => void

  constructor(onPick: (display: DisplayInfo, local: { x: number; y: number }) => void) {
    this.onPick = onPick
  }

  async open(displays: DisplayInfo[], preferredDisplayId?: number): Promise<void> {
    this.close()
    if (displays.length === 0) return
    this.active = true
    this.closing = false

    const created: Array<{ win: BrowserWindow; display: DisplayInfo }> = []
    for (const display of displays) {
      const { x, y, width, height } = display.bounds
      const win = new BrowserWindow({
        x,
        y,
        width,
        height,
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
        focusable: true,
        alwaysOnTop: true,
        hasShadow: false,
        title: 'Pick a spot for Grib',
        webPreferences: {
          preload: preloadPath(),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: false,
          spellcheck: false
        }
      })
      win.setMenu(null)
      win.setAlwaysOnTop(true, 'screen-saver')
      win.setBounds({ x, y, width, height }, false)
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
      const senderId = win.webContents.id
      this.windows.push(win)
      this.displayBySender.set(senderId, display)
      win.on('closed', () => {
        // webContents is already gone here, so remember the id up front.
        this.displayBySender.delete(senderId)
      })
      created.push({ win, display })
    }

    await Promise.all(
      created.map(({ win }) =>
        loadView(win, 'placement').catch((error) => console.error('Failed to load placement overlay:', error))
      )
    )

    if (!this.active) return
    const preferred =
      created.find(({ display }) => display.id === preferredDisplayId) ?? created[0]
    for (const { win } of created) {
      if (win.isDestroyed()) continue
      if (win === preferred.win) {
        win.show()
        win.focus()
      } else {
        win.showInactive()
      }
    }
  }

  displayForSender(senderId: number): DisplayInfo | null {
    return this.displayBySender.get(senderId) ?? null
  }

  hasSender(senderId: number): boolean {
    return this.displayBySender.has(senderId)
  }

  handlePick(senderId: number, localX: number, localY: number): void {
    if (!this.active) return
    const display = this.displayBySender.get(senderId)
    if (!display) return
    if (!Number.isFinite(localX) || !Number.isFinite(localY)) return

    const x = Math.min(Math.max(localX, 0), display.bounds.width - 1)
    const y = Math.min(Math.max(localY, 0), display.bounds.height - 1)
    const picked = display
    this.close()
    this.onPick(picked, { x, y })
  }

  cancel(): void {
    if (!this.active) return
    this.close()
  }

  close(): void {
    this.active = false
    this.closing = true
    const windows = this.windows
    this.windows = []
    this.displayBySender.clear()
    for (const win of windows) {
      if (!win.isDestroyed()) win.destroy()
    }
    this.closing = false
  }
}
