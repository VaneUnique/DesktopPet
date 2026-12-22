export interface Point {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface HitArea {
  x: number
  y: number
  w: number
  h: number
}

export interface AnimationDef {
  file: string
  frames: number
  columns: number
  fps: number
  loop: boolean
}

export interface PetManifest {
  id: string
  name: string
  version: number
  placeholder?: boolean
  frame: {
    width: number
    height: number
    anchorX: number
    anchorY: number
    defaultScale: number
    minScale?: number
    maxScale?: number
  }
  bodyBounds: HitArea
  hitAreas: Record<string, HitArea>
  animations: Record<string, AnimationDef>
}

export interface PetPack {
  manifest: PetManifest
  /** Animation name -> PNG data URL. */
  images: Record<string, string>
}

export interface DisplayInfo {
  id: number
  index: number
  primary: boolean
  bounds: Rect
  workArea: Rect
  scaleFactor: number
}

export interface Settings {
  size: number
  floorMode: boolean
  pack: string
}

export type PetMode = 'stay' | 'follow'

export type PetAction = 'idle' | 'dance' | 'goto' | 'drag' | 'thrown' | 'oneShot' | 'sleep' | 'settle'

/** DIP extents from the pet's anchor (its feet) to its safe bounds. */
export interface PetMetrics {
  left: number
  right: number
  top: number
  bottom: number
}

export interface PetSnapshot {
  petName: string
  mode: PetMode
  action: PetAction
  animation: string
  size: number
  floorMode: boolean
  anchor: Point
  metrics: PetMetrics
  displayIndex: number
  displayCount: number
}

export interface PetWindowBounds {
  x: number
  y: number
  width: number
  height: number
}

export type PetDirective =
  | { type: 'set-mode'; mode: PetMode }
  | { type: 'dance'; variant: 1 | 2 }
  | { type: 'goto'; target: Point; snack: boolean }
  | { type: 'sleep' }
  | { type: 'wake' }
  | { type: 'emote'; name: 'cheer' | 'wave' }
  | { type: 'set-size'; size: number }
  | { type: 'set-floor-mode'; enabled: boolean }
  | { type: 'cancel' }

export interface CommandResult {
  ok: boolean
  message: string
}

export interface PetInit {
  pack: PetPack
  settings: Settings
  displays: DisplayInfo[]
  cursor: Point
}

export interface CursorUpdate extends Point {
  t: number
}

export interface BubbleInit {
  snapshot: PetSnapshot | null
  settings: Settings
  shortcut: string | null
  petId: string
  petName: string
  limits: { min: number; max: number; default: number }
}

export interface PlacementInit {
  display: DisplayInfo
  totalDisplays: number
  petName: string
}

export interface PlacementPick {
  displayId: number
  x: number
  y: number
}

export type PetPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center'

export interface Bridge {
  pet: {
    init(): Promise<PetInit>
    updateWindow(bounds: PetWindowBounds): void
    setInteractive(interactive: boolean): void
    snapshot(snapshot: PetSnapshot): void
    openBubble(): void
    targetReached(): void
    onCursor(cb: (update: CursorUpdate) => void): () => void
    onDisplays(cb: (displays: DisplayInfo[]) => void): () => void
    onDirective(cb: (directive: PetDirective) => void): () => void
  }
  bubble: {
    init(): Promise<BubbleInit>
    runCommand(text: string): Promise<CommandResult>
    setSize(size: number): Promise<CommandResult>
    setFloorMode(enabled: boolean): Promise<CommandResult>
    pickSpot(): void
    close(): void
    onSnapshot(cb: (snapshot: PetSnapshot) => void): () => void
    onSettings(cb: (settings: Settings) => void): () => void
  }
  placement: {
    init(): Promise<PlacementInit>
    pick(pick: PlacementPick): void
    cancel(): void
  }
}
