import {
  app,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  powerMonitor,
  screen,
  Tray,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  type MenuItemConstructorOptions,
  type NativeImage
} from 'electron'
import { appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseCommand } from '@shared/commands'
import {
  clampAnchorToDisplay,
  computeMetrics,
  displayForPoint,
  floorY,
  pointForDisplayPick,
  randomSnackTarget,
  targetForPosition
} from '@shared/geometry'
import { IPC } from '@shared/ipc'
import type {
  BubbleInit,
  CommandResult,
  CursorUpdate,
  DisplayInfo,
  PetDirective,
  PetInit,
  PetPosition,
  PetSnapshot,
  PlacementInit,
  Settings
} from '@shared/types'
import { BubbleWindow, displayForAnchor } from './bubbleWindow'
import { DEFAULT_PACK_ID, hasPack, listPacks, loadPack, resourcePath } from './packs'
import { PetWindowController } from './petWindow'
import { PlacementController, TargetWindow } from './placement'
import { SettingsStore } from './settings'

const SHORTCUT_ACCELERATOR = 'CommandOrControl+Alt+G'
const SHORTCUT_LABEL = 'Ctrl+Alt+G'
const CURSOR_INTERVAL_MS = 32
const MAX_COMMAND_LENGTH = 200

const POSITION_LABELS: Record<PetPosition, string> = {
  'top-left': 'top-left corner',
  'top-right': 'top-right corner',
  'bottom-left': 'bottom-left corner',
  'bottom-right': 'bottom-right corner',
  top: 'top edge',
  bottom: 'bottom edge',
  left: 'left edge',
  right: 'right edge',
  center: 'center'
}

/** Opt-in trace file for debugging (`GRIB_DEBUG=1`); no-op in normal runs. */
function debugLog(line: string): void {
  if (!process.env.GRIB_DEBUG) return
  try {
    appendFileSync(join(tmpdir(), 'grib-debug.log'), `${new Date().toISOString()} ${line}\n`)
  } catch {
    // Diagnostics must never break the pet.
  }
}

function isSnapshot(value: unknown): value is PetSnapshot {
  if (!value || typeof value !== 'object') return false
  const s = value as Partial<PetSnapshot>
  return (
    typeof s.petName === 'string' &&
    (s.mode === 'follow' || s.mode === 'stay') &&
    typeof s.action === 'string' &&
    typeof s.animation === 'string' &&
    typeof s.size === 'number' &&
    Number.isFinite(s.size) &&
    typeof s.floorMode === 'boolean' &&
    !!s.anchor &&
    Number.isFinite(s.anchor.x) &&
    Number.isFinite(s.anchor.y) &&
    !!s.metrics &&
    [s.metrics.left, s.metrics.right, s.metrics.top, s.metrics.bottom].every(
      (n) => typeof n === 'number' && Number.isFinite(n)
    ) &&
    typeof s.displayIndex === 'number' &&
    typeof s.displayCount === 'number'
  )
}

export class GribController {
  private pack!: ReturnType<typeof loadPack>
  private settings!: SettingsStore
  private displays: DisplayInfo[] = []
  private readonly pet = new PetWindowController()
  private readonly bubble = new BubbleWindow()
  private readonly target = new TargetWindow()
  private readonly placement: PlacementController
  private tray: Tray | null = null
  private trayIconKey = ''
  private lastSnapshot: PetSnapshot | null = null
  private shortcut: string | null = null
  private cursorTimer: NodeJS.Timeout | null = null
  private cursor = { x: 0, y: 0 }
  private trayKey = ''
  private quitting = false
  private disposed = false

  constructor() {
    this.placement = new PlacementController((display, local) => {
      this.onPlacementPick(display, local)
    })
  }

  get isQuitting(): boolean {
    return this.quitting
  }

  async start(): Promise<void> {
    app.setAppUserModelId('dev.grib.desktoppet')
    this.pack = loadPack(DEFAULT_PACK_ID)

    const frame = this.pack.manifest.frame
    this.settings = new SettingsStore(
      { size: frame.defaultScale, floorMode: false, pack: DEFAULT_PACK_ID },
      frame.minScale ?? 0.5,
      frame.maxScale ?? 2
    )
    const savedPack = this.settings.get().pack
    if (savedPack !== DEFAULT_PACK_ID && hasPack(savedPack)) {
      try {
        this.pack = loadPack(savedPack)
      } catch (error) {
        console.warn(`Could not load pet pack "${savedPack}"; using ${DEFAULT_PACK_ID}.`, error)
        this.settings.pack(DEFAULT_PACK_ID)
      }
    }
    this.displays = this.readDisplays()
    this.cursor = this.readCursor()

    this.registerIpc()
    this.setupScreenEvents()
    this.setupPowerEvents()

    await this.pet.create()
    this.bubble.create()
    this.setupTray()
    this.registerShortcut()
    this.startCursorPolling()
  }

  // ---------------------------------------------------------------- displays

  private readDisplays(): DisplayInfo[] {
    const primary = screen.getPrimaryDisplay()
    const rest = screen
      .getAllDisplays()
      .filter((d) => d.id !== primary.id)
      .sort((a, b) => a.bounds.x - b.bounds.x || a.bounds.y - b.bounds.y)
    return [primary, ...rest].map((d, i) => ({
      id: d.id,
      index: i + 1,
      primary: d.id === primary.id,
      bounds: { ...d.bounds },
      workArea: { ...d.workArea },
      scaleFactor: d.scaleFactor
    }))
  }

  private setupScreenEvents(): void {
    const refresh = (): void => {
      this.displays = this.readDisplays()
      this.pet.send(IPC.petDisplays, this.displays)
      if (this.placement.active) {
        this.placement.cancel()
        void this.openBubble()
      }
    }
    screen.on('display-added', refresh)
    screen.on('display-removed', refresh)
    screen.on('display-metrics-changed', refresh)
  }

  private metrics() {
    return computeMetrics(this.pack.manifest, this.settings.get().size)
  }

  // ---------------------------------------------------------------- cursor

  private readCursor(): { x: number; y: number } {
    const point = screen.getCursorScreenPoint()
    return { x: point.x, y: point.y }
  }

  private startCursorPolling(): void {
    if (this.cursorTimer) clearInterval(this.cursorTimer)
    this.cursorTimer = setInterval(() => {
      const point = this.readCursor()
      this.cursor = point
      const update: CursorUpdate = { x: point.x, y: point.y, t: Date.now() }
      this.pet.send(IPC.petCursor, update)
    }, CURSOR_INTERVAL_MS)
  }

  private stopCursorPolling(): void {
    if (this.cursorTimer) clearInterval(this.cursorTimer)
    this.cursorTimer = null
  }

  private setupPowerEvents(): void {
    powerMonitor.on('suspend', () => this.stopCursorPolling())
    powerMonitor.on('resume', () => {
      this.displays = this.readDisplays()
      this.startCursorPolling()
      this.pet.send(IPC.petDisplays, this.displays)
    })
  }

  // ---------------------------------------------------------------- IPC guards

  private isPet(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
    const id = this.pet.webContentsId
    return id !== null && event.sender.id === id
  }

  private isBubble(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
    const id = this.bubble.webContentsId
    return id !== null && event.sender.id === id
  }

  // ---------------------------------------------------------------- IPC

  private registerIpc(): void {
    ipcMain.handle(IPC.petInit, (event): PetInit => {
      if (!this.isPet(event)) throw new Error('Unexpected sender for pet:init')
      return {
        pack: this.pack,
        settings: this.settings.get(),
        displays: this.displays,
        cursor: this.cursor
      }
    })

    ipcMain.on(IPC.petUpdateWindow, (event, bounds: unknown) => {
      if (!this.isPet(event) || !bounds || typeof bounds !== 'object') return
      this.pet.applyBounds(bounds as Parameters<PetWindowController['applyBounds']>[0])
    })
    ipcMain.on(IPC.petSetInteractive, (event, interactive: unknown) => {
      if (!this.isPet(event)) return
      this.pet.setInteractive(Boolean(interactive))
    })
    ipcMain.on(IPC.petSnapshot, (event, snapshot: unknown) => {
      if (!this.isPet(event) || !isSnapshot(snapshot)) return
      this.onSnapshot(snapshot)
    })
    ipcMain.on(IPC.petOpenBubble, (event) => {
      if (!this.isPet(event)) return
      void this.openBubble()
    })
    ipcMain.on(IPC.petTargetReached, (event) => {
      if (!this.isPet(event)) return
      this.target.clear()
    })

    ipcMain.handle(IPC.bubbleInit, (event): BubbleInit => {
      if (!this.isBubble(event)) throw new Error('Unexpected sender for bubble:init')
      const frame = this.pack.manifest.frame
      return {
        snapshot: this.lastSnapshot,
        settings: this.settings.get(),
        shortcut: this.shortcut,
        petId: this.pack.manifest.id,
        petName: this.pack.manifest.name,
        limits: {
          min: frame.minScale ?? 0.5,
          max: frame.maxScale ?? 2,
          default: frame.defaultScale || 0.72
        }
      }
    })
    ipcMain.handle(IPC.bubbleCommand, (event, text: unknown): CommandResult => {
      if (!this.isBubble(event)) return { ok: false, message: 'That request did not come from the console.' }
      if (typeof text !== 'string') return { ok: false, message: 'Type a command first.' }
      return this.handleCommand(text.slice(0, MAX_COMMAND_LENGTH))
    })
    ipcMain.handle(IPC.bubbleSetSize, (event, size: unknown): CommandResult => {
      if (!this.isBubble(event)) return { ok: false, message: 'That request did not come from the console.' }
      return this.applySize(Number(size))
    })
    ipcMain.handle(IPC.bubbleSetFloorMode, (event, enabled: unknown): CommandResult => {
      if (!this.isBubble(event)) return { ok: false, message: 'That request did not come from the console.' }
      return this.applyFloorMode(Boolean(enabled))
    })
    ipcMain.on(IPC.bubblePickSpot, (event) => {
      if (!this.isBubble(event)) return
      this.openPlacement()
    })
    ipcMain.on(IPC.bubbleClose, (event) => {
      if (!this.isBubble(event)) return
      this.bubble.hide()
    })

    ipcMain.handle(IPC.placementInit, (event): PlacementInit => {
      const display = this.placement.displayForSender(event.sender.id)
      if (!display) throw new Error('No placement overlay for this window')
      return {
        display,
        totalDisplays: this.displays.length,
        petName: this.pack.manifest.name
      }
    })
    ipcMain.on(IPC.placementPick, (event, pick: unknown) => {
      if (!pick || typeof pick !== 'object') return
      const { x, y } = pick as { x?: unknown; y?: unknown }
      if (typeof x !== 'number' || typeof y !== 'number') return
      if (!this.placement.hasSender(event.sender.id)) return
      this.placement.handlePick(event.sender.id, x, y)
    })
    ipcMain.on(IPC.placementCancel, (event) => {
      if (!this.placement.hasSender(event.sender.id)) return
      this.placement.cancel()
    })
  }

  private onSnapshot(snapshot: PetSnapshot): void {
    this.lastSnapshot = snapshot
    if (this.target.win && snapshot.action !== 'goto') {
      // Safety net: never leave a snack marker behind if the pet was interrupted.
      this.target.clear()
    }
    this.bubble.send(IPC.bubbleSnapshot, snapshot)
    this.refreshTray()
  }

  // ---------------------------------------------------------------- actions

  private sendDirective(directive: PetDirective): void {
    debugLog(`directive: ${JSON.stringify(directive)}`)
    this.pet.send(IPC.petDirective, directive)
  }

  private async openBubble(): Promise<void> {
    if (this.placement.active) {
      this.placement.cancel()
      this.bubble.hide()
    }
    const settings = this.settings.get()
    const metrics = computeMetrics(this.pack.manifest, settings.size)
    const anchor = this.lastSnapshot?.anchor ?? { ...this.cursor }
    const display = displayForAnchor(this.displays, anchor)
    if (!display) return
    await this.bubble.toggle(anchor, metrics, settings.size, display)
  }

  private openPlacement(): void {
    if (this.displays.length === 0) return
    this.bubble.hide()
    const anchor = this.lastSnapshot?.anchor ?? { ...this.cursor }
    // Dev aid: GRIB_TEST_MONITOR=2 limits overlays to one monitor while testing.
    const testMonitor = app.isPackaged ? 0 : Number(process.env.GRIB_TEST_MONITOR ?? 0)
    const displays =
      Number.isInteger(testMonitor) && testMonitor > 0
        ? this.displays.filter((d) => d.index === testMonitor)
        : this.displays
    if (displays.length === 0) return
    const preferred = displayForAnchor(displays, anchor)
    void this.placement.open(displays, preferred?.id)
  }

  private onPlacementPick(display: DisplayInfo, local: { x: number; y: number }): void {
    const settings = this.settings.get()
    const metrics = computeMetrics(this.pack.manifest, settings.size)
    const point = pointForDisplayPick({ displayId: display.id, x: local.x, y: local.y }, display)
    const target = clampAnchorToDisplay(display, point, metrics)
    if (settings.floorMode) target.y = floorY(display, metrics)

    this.target.show(target)
    this.sendDirective({ type: 'goto', target, snack: true })
  }

  private applySize(size: number): CommandResult {
    const frame = this.pack.manifest.frame
    const min = frame.minScale ?? 0.5
    const max = frame.maxScale ?? 2
    if (!Number.isFinite(size)) return { ok: false, message: 'Size has to be a number.' }
    const before = this.settings.get().size
    const next = this.settings.size(Math.min(Math.max(size, min), max))
    if (next.size !== before) {
      this.sendDirective({ type: 'set-size', size: next.size })
      this.bubble.send(IPC.bubbleSettings, next)
      this.refreshTray()
    }
    return { ok: true, message: `Size set to ${next.size.toFixed(2)}×.` }
  }

  private applyFloorMode(enabled: boolean): CommandResult {
    const before = this.settings.get().floorMode
    const next = this.settings.floorMode(enabled)
    if (next.floorMode !== before) {
      this.sendDirective({ type: 'set-floor-mode', enabled: next.floorMode })
      this.bubble.send(IPC.bubbleSettings, next)
      this.refreshTray()
    }
    return {
      ok: true,
      message: next.floorMode
        ? `Floor mode on. ${this.pack.manifest.name} walks the taskbar now.`
        : `Floor mode off. ${this.pack.manifest.name} floats free again.`
    }
  }

  private handleCommand(input: string): CommandResult {
    debugLog(`command: ${JSON.stringify(input)}`)
    const parsed = parseCommand(input)
    if (!parsed.ok) return { ok: false, message: parsed.message }

    const command = parsed.command
    const settings = this.settings.get()
    const petName = this.pack.manifest.name
    const metrics = computeMetrics(this.pack.manifest, settings.size)
    const anchor = this.lastSnapshot?.anchor ?? { ...this.cursor }
    const currentDisplay = displayForAnchor(this.displays, anchor)

    switch (command.kind) {
      case 'follow':
        this.sendDirective({ type: 'set-mode', mode: 'follow' })
        return { ok: true, message: 'Following your cursor. Try not to lose me.' }
      case 'stay':
        this.sendDirective({ type: 'set-mode', mode: 'stay' })
        return { ok: true, message: 'Staying right here. Probably.' }
      case 'dance':
        this.sendDirective({ type: 'dance', variant: command.variant })
        return {
          ok: true,
          message: command.variant === 2 ? 'Dance two: full chaos mode.' : 'Dance one: the wobbly shuffle.'
        }
      case 'cheer':
        this.sendDirective({ type: 'emote', name: 'cheer' })
        return { ok: true, message: `Woo! ${petName} believes in you.` }
      case 'sleep':
        this.sendDirective({ type: 'sleep' })
        return { ok: true, message: "Zzz… say 'wake up' when you miss me." }
      case 'wake':
        this.sendDirective({ type: 'wake' })
        return { ok: true, message: `${petName} is awake! What did I miss?` }
      case 'floor':
        return this.applyFloorMode(command.enabled)
      case 'pack': {
        const packs = listPacks()
        const wanted = packs.find(
          (pack) =>
            pack.id.toLowerCase() === command.id || pack.name.toLowerCase() === command.id
        )
        if (!wanted) {
          const available = packs.map((pack) => pack.name).join(', ') || 'none'
          return { ok: false, message: `No pet named “${command.id}”. Available pets: ${available}.` }
        }
        if (wanted.id === settings.pack) {
          return { ok: true, message: `${wanted.name} is already hanging out.` }
        }
        // Give the reply time to render before both windows reload.
        setTimeout(() => this.switchPack(wanted.id), 300)
        return { ok: true, message: `Switching to ${wanted.name}…` }
      }
      case 'snack': {
        if (!currentDisplay) return { ok: false, message: `${petName} could not find a screen to put the snack on.` }
        const target = randomSnackTarget(currentDisplay, metrics, settings.floorMode)
        this.target.show(target)
        this.sendDirective({ type: 'goto', target, snack: true })
        return { ok: true, message: 'Snack spotted! On it.' }
      }
      case 'come': {
        const display = displayForPoint(this.displays, this.cursor)
        if (!display) return { ok: false, message: `${petName} cannot see your cursor right now.` }
        const raw = { x: this.cursor.x - 20, y: this.cursor.y + 74 }
        const target = clampAnchorToDisplay(display, raw, metrics)
        if (settings.floorMode) target.y = floorY(display, metrics)
        this.sendDirective({ type: 'goto', target, snack: false })
        return { ok: true, message: 'Coming over to your cursor!' }
      }
      case 'goto': {
        let display: DisplayInfo | null = null
        if (command.monitor === undefined) {
          display = currentDisplay ?? null
        } else if (command.monitor === 'primary') {
          display = this.displays.find((d) => d.primary) ?? this.displays[0] ?? null
        } else {
          display = this.displays.find((d) => d.index === command.monitor) ?? null
        }
        if (!display) {
          const count = this.displays.length
          const asked = command.monitor === 'primary' ? 'main monitor' : `monitor ${String(command.monitor)}`
          return {
            ok: false,
            message: `${petName} only sees ${count} monitor${count === 1 ? '' : 's'}, so there is no ${asked}.`
          }
        }
        const target = targetForPosition(command.position, display, metrics, settings.floorMode)
        // An explicit destination should stick; otherwise follow mode would drag Grib straight back.
        this.sendDirective({ type: 'set-mode', mode: 'stay' })
        this.sendDirective({ type: 'goto', target, snack: false })
        return {
          ok: true,
          message: `On my way to the ${POSITION_LABELS[command.position]} of monitor ${display.index}. Staying put there.`
        }
      }
    }
  }

  private togglePet(): void {
    if (this.pet.isShown()) this.pet.hide()
    else this.pet.show()
    this.refreshTray()
  }

  private switchPack(id: string): void {
    if (id === this.settings.get().pack) return
    try {
      this.pack = loadPack(id)
    } catch (error) {
      console.error(`Could not switch to pet pack "${id}":`, error)
      return
    }
    this.settings.pack(id)
    this.lastSnapshot = null
    this.trayKey = ''
    // Both windows re-run their init IPC on reload and pick up the new pack.
    this.pet.win?.webContents.reload()
    this.bubble.win?.webContents.reload()
    this.refreshTray()
  }

  // ---------------------------------------------------------------- tray & shortcut

  private setupTray(): void {
    const image = this.trayIcon(this.pack.manifest.id)
    if (image.isEmpty()) console.warn('Tray icon could not be loaded.')
    this.trayIconKey = this.pack.manifest.id

    const tray = new Tray(image)
    tray.setToolTip('Grib — desktop pet')
    tray.on('click', () => {
      void this.openBubble()
    })
    tray.on('double-click', () => {
      void this.openBubble()
    })
    this.tray = tray
    this.refreshTray()
  }

  private trayIcon(packId: string): NativeImage {
    const preferred = nativeImage.createFromPath(resourcePath(`tray-${packId}.png`))
    return preferred.isEmpty() ? nativeImage.createFromPath(resourcePath('tray.png')) : preferred
  }

  private refreshTray(): void {
    if (!this.tray) return
    const settings = this.settings.get()
    const frame = this.pack.manifest.frame
    const petName = this.pack.manifest.name
    const snapshot = this.lastSnapshot
    const mode = snapshot?.mode ?? 'follow'
    const asleep = snapshot?.action === 'sleep'
    const shown = this.pet.isShown()
    const key = [mode, settings.floorMode, settings.size, shown, asleep, this.shortcut, settings.pack].join('|')
    if (key === this.trayKey) return
    this.trayKey = key
    this.tray.setToolTip(`${petName} — desktop pet`)

    if (this.trayIconKey !== this.pack.manifest.id) {
      const image = this.trayIcon(this.pack.manifest.id)
      if (!image.isEmpty()) {
        this.tray.setImage(image)
        this.trayIconKey = this.pack.manifest.id
      }
    }

    const min = frame.minScale ?? 0.5
    const max = frame.maxScale ?? 2
    const template: MenuItemConstructorOptions[] = [
      {
        label: `Open ${petName} console`,
        accelerator: this.shortcut ?? undefined,
        click: () => {
          void this.openBubble()
        }
      },
      {
        label: 'Pet',
        submenu: listPacks().map((pack) => ({
          label: pack.name,
          type: 'radio' as const,
          checked: pack.id === settings.pack,
          click: () => this.switchPack(pack.id)
        }))
      },
      { type: 'separator' },
      {
        label: 'Follow cursor',
        type: 'radio',
        checked: mode === 'follow',
        click: () => this.sendDirective({ type: 'set-mode', mode: 'follow' })
      },
      {
        label: 'Stay put',
        type: 'radio',
        checked: mode === 'stay',
        click: () => this.sendDirective({ type: 'set-mode', mode: 'stay' })
      },
      { type: 'separator' },
      { label: 'Dance', click: () => this.sendDirective({ type: 'dance', variant: 1 }) },
      { label: 'Cheer', click: () => this.sendDirective({ type: 'emote', name: 'cheer' }) },
      {
        label: 'Snack time',
        click: () => {
          this.handleCommand('snack')
        }
      },
      {
        label: asleep ? 'Wake up' : 'Take a nap',
        click: () => this.sendDirective(asleep ? { type: 'wake' } : { type: 'sleep' })
      },
      { label: 'Pick a snack spot…', click: () => this.openPlacement() },
      { type: 'separator' },
      {
        label: 'Floor mode',
        type: 'checkbox',
        checked: settings.floorMode,
        click: (item) => {
          this.applyFloorMode(item.checked)
        }
      },
      {
        label: 'Smaller',
        enabled: settings.size > min + 0.001,
        click: () => {
          this.applySize(settings.size - 0.1)
        }
      },
      {
        label: 'Bigger',
        enabled: settings.size < max - 0.001,
        click: () => {
          this.applySize(settings.size + 0.1)
        }
      },
      { type: 'separator' },
      {
        label: shown ? `Hide ${petName}` : `Show ${petName}`,
        click: () => this.togglePet()
      },
      {
        label: 'Quit Grib',
        click: () => {
          this.quitting = true
          app.quit()
        }
      }
    ]
    this.tray.setContextMenu(Menu.buildFromTemplate(template))
  }

  private registerShortcut(): void {
    try {
      const ok = globalShortcut.register(SHORTCUT_ACCELERATOR, () => {
        void this.openBubble()
      })
      this.shortcut = ok ? SHORTCUT_LABEL : null
      if (!ok) console.warn(`Could not register ${SHORTCUT_LABEL}. Use the tray icon instead.`)
    } catch (error) {
      this.shortcut = null
      console.warn('Global shortcut registration failed:', error)
    }
  }

  // ---------------------------------------------------------------- lifecycle

  /** Called from second-instance. */
  focus(): void {
    void this.openBubble()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.quitting = true
    this.stopCursorPolling()
    globalShortcut.unregisterAll()
    this.placement.close()
    this.target.clear()
    this.bubble.destroy()
    this.tray?.destroy()
    this.tray = null
    this.pet.win?.destroy()
  }
}
