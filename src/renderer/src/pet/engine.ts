// The pet's brain: physics, behavior state machine, input and rendering.
// Coordinates are DIPs on the virtual desktop; `anchor` is the gremlin's feet.

import { clampAnchorToDisplay, computeMetrics, displayForPoint, floorY } from '@shared/geometry'
import type {
  DisplayInfo,
  PetDirective,
  PetInit,
  PetMetrics,
  PetMode,
  PetSnapshot,
  Point
} from '@shared/types'
import { Particles } from './particles'
import { loadTextures, type Texture } from './textures'

interface PressState {
  pointerId: number
  startCursor: Point
  /** Time (seconds) when the press started. */
  startedAt: number
  zone: string
  grabbed: boolean
}

type Behavior =
  | { kind: 'idle' }
  | { kind: 'chase' }
  | { kind: 'goto'; target: Point; snack: boolean; speed: number }
  | { kind: 'dance'; variant: 1 | 2; until: number }
  | { kind: 'oneShot'; name: string; duration: number }
  | { kind: 'drag'; offset: Point }
  | { kind: 'thrown' }
  | { kind: 'sleep' }

const CHASE_START = 140
const CHASE_STOP = 46
const CHASE_TAU = 0.085
const GRAVITY = 2400
const DRAG_THRESHOLD = 4
const SNAPSHOT_INTERVAL = 0.1
const LIME = '#d8ff4f'

const rand = (min: number, max: number): number => min + Math.random() * (max - min)
const ease = (dt: number, tau: number): number => 1 - Math.exp(-dt / tau)
const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

export async function createPetEngine(init: PetInit, canvas: HTMLCanvasElement): Promise<PetEngine> {
  const textures = await loadTextures(init.pack)
  return new PetEngine(init, textures, canvas)
}

export class PetEngine {
  private readonly init: PetInit
  private readonly textures: Map<string, Texture>
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly hitCanvas: HTMLCanvasElement
  private readonly hitCtx: CanvasRenderingContext2D
  private readonly hitCache = new Map<string, Uint8Array | null>()
  private readonly particles = new Particles()
  private readonly reducedMotion: boolean

  private size: number
  private metrics: PetMetrics
  private displays: DisplayInfo[]
  private mode: PetMode = 'follow'
  private floorMode: boolean
  private cursor: Point
  private anchor: Point
  private vx = 0
  private vy = 0

  private behavior: Behavior = { kind: 'idle' }
  private facing: 1 | -1 = 1
  private animName = 'idle'
  private animTime = 0
  private frameIndex = 0

  private pressed: PressState | null = null
  private overPet = false
  private interactive = false
  private cursorClass = ''

  private now = 0
  private lastTs = 0
  private raf = 0
  private disposed = false
  private nextFidgetAt = 0
  private effectTimer = 0
  private zTimer = 0
  private thrownAt = 0

  private lastBoundsKey = ''
  private lastSnapKey = ''
  private lastSnapAt = -1
  private lastSnapAnchor: Point = { x: Number.NaN, y: Number.NaN }

  constructor(init: PetInit, textures: Map<string, Texture>, canvas: HTMLCanvasElement) {
    this.init = init
    this.textures = textures
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D is not available in this window.')
    this.ctx = ctx
    this.hitCanvas = document.createElement('canvas')
    const hitCtx = this.hitCanvas.getContext('2d', { willReadFrequently: true })
    if (!hitCtx) throw new Error('Canvas 2D is not available in this window.')
    this.hitCtx = hitCtx

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.size = clamp(init.settings.size, this.manifest.frame.minScale ?? 0.5, this.manifest.frame.maxScale ?? 2)
    this.metrics = computeMetrics(this.manifest, this.size)
    this.displays = init.displays.length > 0 ? init.displays : []
    this.floorMode = init.settings.floorMode
    this.cursor = { ...init.cursor }
    this.anchor = this.initialAnchor()
    this.now = performance.now() / 1000
    this.startOneShot(this.resolve('spawn', ['idle']))
    this.resetFidget()
  }

  private get manifest() {
    return this.init.pack.manifest
  }

  private initialAnchor(): Point {
    const frame = this.manifest.frame
    const ratio = this.size / (frame.defaultScale || 0.72)
    const display = displayForPoint(this.displays, this.cursor) ?? this.displays[0] ?? null
    const raw = { x: this.cursor.x - 92 * ratio, y: this.cursor.y + 84 * ratio }
    if (!display) return raw
    const clamped = clampAnchorToDisplay(display, raw, this.metrics)
    if (this.floorMode) clamped.y = floorY(display, this.metrics)
    return clamped
  }

  // ---------------------------------------------------------------- lifecycle

  start(): void {
    window.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointerup', this.onPointerUp)
    window.addEventListener('pointercancel', this.onPointerCancel)
    window.addEventListener('lostpointercapture', this.onLostCapture)
    window.addEventListener('contextmenu', this.onContextMenu)
    window.addEventListener('blur', this.onWindowBlur)
    this.raf = requestAnimationFrame(this.frame)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.raf)
    window.removeEventListener('pointerdown', this.onPointerDown)
    window.removeEventListener('pointerup', this.onPointerUp)
    window.removeEventListener('pointercancel', this.onPointerCancel)
    window.removeEventListener('lostpointercapture', this.onLostCapture)
    window.removeEventListener('contextmenu', this.onContextMenu)
    window.removeEventListener('blur', this.onWindowBlur)
    if (this.interactive) {
      this.interactive = false
      window.grib.pet.setInteractive(false)
    }
    this.particles.clear()
  }

  onCursor(point: Point): void {
    this.cursor.x = point.x
    this.cursor.y = point.y
  }

  onDisplays(displays: DisplayInfo[]): void {
    if (displays.length === 0) return
    this.displays = displays
    const display = this.displayForAnchor()
    if (!display) return
    const kind = this.behavior.kind
    if (kind === 'idle' || kind === 'oneShot' || kind === 'dance' || kind === 'sleep' || kind === 'chase') {
      const clamped = clampAnchorToDisplay(display, this.anchor, this.metrics)
      this.anchor.x = clamped.x
      this.anchor.y = clamped.y
      if (this.floorMode) this.anchor.y = floorY(display, this.metrics)
    }
  }

  applyDirective(directive: PetDirective): void {
    const now = performance.now() / 1000
    this.now = now
    switch (directive.type) {
      case 'set-mode':
        this.mode = directive.mode
        if (directive.mode === 'stay' && this.behavior.kind === 'chase') this.toIdle(now)
        break
      case 'dance': {
        this.cancelMarker()
        this.vx = 0
        this.vy = 0
        const variant: 1 | 2 = directive.variant === 2 ? 2 : 1
        const name = this.resolve(variant === 2 ? 'dance_2' : 'dance_1', ['dance_2', 'dance_1', 'idle'])
        if (name === 'idle') {
          this.toIdle(now)
          break
        }
        this.behavior = {
          kind: 'dance',
          variant,
          until: now + (variant === 2 ? rand(6.5, 8) : rand(5.5, 7))
        }
        this.facing = 1
        this.effectTimer = 0
        break
      }
      case 'goto': {
        this.cancelMarker()
        const display = displayForPoint(this.displays, directive.target) ?? this.displayForAnchor()
        const target = display
          ? clampAnchorToDisplay(display, directive.target, this.metrics)
          : { ...directive.target }
        this.behavior = {
          kind: 'goto',
          target,
          snack: Boolean(directive.snack),
          speed: directive.snack ? 330 : 290
        }
        this.facing = 1
        break
      }
      case 'sleep':
        if (this.behavior.kind === 'drag' || this.behavior.kind === 'thrown') break
        this.cancelMarker()
        this.vx = 0
        this.vy = 0
        this.behavior = { kind: 'sleep' }
        this.zTimer = 0.4
        break
      case 'wake':
        if (this.behavior.kind === 'sleep') {
          this.toIdle(now)
          this.setAnim('idle')
        }
        break
      case 'emote':
        if (this.behavior.kind === 'drag' || this.behavior.kind === 'thrown') break
        this.cancelMarker()
        this.startEmote(directive.name)
        break
      case 'set-size':
        this.applySize(directive.size)
        break
      case 'set-floor-mode':
        this.applyFloorMode(directive.enabled)
        break
      case 'cancel':
        if (this.behavior.kind === 'drag' || this.behavior.kind === 'thrown') break
        this.toIdle(now)
        this.setAnim('idle')
        break
    }
  }

  // ---------------------------------------------------------------- helpers

  private resolve(name: string, fallbacks: string[] = []): string {
    if (this.textures.has(name)) return name
    for (const fallback of fallbacks) {
      if (this.textures.has(fallback)) return fallback
    }
    return this.textures.has('idle') ? 'idle' : name
  }

  private displayForAnchor(): DisplayInfo | null {
    return displayForPoint(this.displays, this.anchor) ?? this.displays[0] ?? null
  }

  private setAnim(name: string): void {
    if (this.animName === name) return
    this.animName = name
    this.animTime = 0
    this.effectTimer = 0
  }

  private resetFidget(now = this.now): void {
    this.nextFidgetAt = now + rand(8, 16)
  }

  private worldToLocal(point: Point): Point {
    return {
      x: point.x - (this.anchor.x - this.manifest.frame.anchorX * this.size),
      y: point.y - (this.anchor.y - this.manifest.frame.anchorY * this.size)
    }
  }

  /** Local pixel position for a point given in sprite units relative to the anchor. */
  private spritePoint(dx: number, dy: number): Point {
    return {
      x: (this.manifest.frame.anchorX + dx) * this.size,
      y: (this.manifest.frame.anchorY + dy) * this.size
    }
  }

  private cancelMarker(): void {
    if (this.behavior.kind === 'goto' && this.behavior.snack) {
      window.grib.pet.targetReached()
    }
  }

  private toIdle(now = this.now): void {
    this.cancelMarker()
    this.vx = 0
    this.vy = 0
    this.behavior = { kind: 'idle' }
    this.setAnim('idle')
    this.resetFidget(now)
  }

  private actionFor(behavior: Behavior): PetSnapshot['action'] {
    switch (behavior.kind) {
      case 'idle':
        return 'idle'
      case 'chase':
        return 'settle'
      case 'goto':
        return 'goto'
      case 'dance':
        return 'dance'
      case 'oneShot':
        return 'oneShot'
      case 'drag':
        return 'drag'
      case 'thrown':
        return 'thrown'
      case 'sleep':
        return 'sleep'
    }
  }

  // ---------------------------------------------------------------- frame loop

  private frame = (ts: number): void => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.frame)
    const now = ts / 1000
    let dt = this.lastTs === 0 ? 1 / 60 : now - this.lastTs
    if (!Number.isFinite(dt) || dt <= 0) dt = 1 / 240
    dt = Math.min(dt, 0.05)
    this.lastTs = now

    this.update(dt, now)
    this.render()
    this.syncInteractive()
    this.syncWindow()
    this.publishSnapshot(now)
  }

  private update(dt: number, now: number): void {
    this.now = now
    this.particles.update(dt)

    if (this.pressed && !this.pressed.grabbed) {
      const moved = Math.hypot(
        this.cursor.x - this.pressed.startCursor.x,
        this.cursor.y - this.pressed.startCursor.y
      )
      if (moved > DRAG_THRESHOLD) this.beginDrag(this.pressed)
    }

    const local = this.worldToLocal(this.cursor)
    this.overPet = this.alphaAt(local.x, local.y) || this.pressed !== null

    switch (this.behavior.kind) {
      case 'idle':
        this.updateIdle(dt, now)
        break
      case 'chase':
        this.updateChase(dt, now)
        break
      case 'goto':
        this.updateGoto(dt, now)
        break
      case 'dance':
        this.updateDance(dt, now)
        break
      case 'oneShot':
        this.updateOneShot(dt, now)
        break
      case 'drag':
        this.updateDrag(dt)
        break
      case 'thrown':
        this.updateThrown(dt, now)
        break
      case 'sleep':
        this.updateSleep(dt, now)
        break
    }

    // Resting pets always stay inside the work area and, in floor mode, on the floor.
    const kind = this.behavior.kind
    if (kind === 'idle' || kind === 'oneShot' || kind === 'dance' || kind === 'sleep') {
      const display = this.displayForAnchor()
      if (display) {
        const clamped = clampAnchorToDisplay(display, this.anchor, this.metrics)
        this.anchor.x = clamped.x
        this.anchor.y = clamped.y
        if (this.floorMode) {
          this.anchor.y = floorY(display, this.metrics)
          this.vy = 0
        }
      }
    }

    this.animTime += dt
  }

  // ---------------------------------------------------------------- behaviors

  private updateIdle(_dt: number, now: number): void {
    this.vx = 0
    this.vy = 0
    this.setAnim('idle')

    if (this.mode === 'follow' && !this.overPet && !this.pressed) {
      const target = this.followTarget()
      const dist = Math.hypot(target.x - this.anchor.x, target.y - this.anchor.y)
      if (dist > CHASE_START) {
        this.behavior = { kind: 'chase' }
        return
      }
    }

    if (this.reducedMotion || now < this.nextFidgetAt) return
    this.resetFidget(now)
    const roll = Math.random()
    if (roll < 0.3) {
      this.startEmote('wave')
    } else if (roll < 0.55) {
      this.startEmote('cheer')
    } else if (roll < 0.8) {
      const name = this.resolve('dance_2', ['dance_1', 'idle'])
      if (name !== 'idle') {
        this.behavior = { kind: 'dance', variant: 2, until: now + rand(2.6, 3.8) }
        this.facing = 1
        this.effectTimer = 0
      }
    }
  }

  private followTarget(): Point {
    const display = displayForPoint(this.displays, this.cursor) ?? this.displayForAnchor()
    const ratio = this.size / (this.manifest.frame.defaultScale || 0.72)
    const raw = { x: this.cursor.x - 92 * ratio, y: this.cursor.y + 82 * ratio }
    if (!display) return raw
    if (this.floorMode) raw.y = floorY(display, this.metrics)
    return clampAnchorToDisplay(display, raw, this.metrics)
  }

  private updateChase(dt: number, now: number): void {
    if (this.mode !== 'follow' || this.overPet || this.pressed) {
      this.toIdle(now)
      return
    }
    const target = this.followTarget()
    const dist = Math.hypot(target.x - this.anchor.x, target.y - this.anchor.y)
    if (dist < CHASE_STOP) {
      this.toIdle(now)
      return
    }
    const maxSpeed = clamp(dist * 1.35, 250, 680)
    const result = this.steerTo(target, dt, maxSpeed, 2, CHASE_TAU)
    this.setAnim(this.moveAnim())
    if (result.arrived) this.toIdle(now)
  }

  private updateGoto(dt: number, now: number): void {
    const goto = this.behavior
    if (goto.kind !== 'goto') return
    let target = goto.target
    if (this.floorMode) {
      const display = displayForPoint(this.displays, target) ?? this.displayForAnchor()
      if (display) target = { x: target.x, y: floorY(display, this.metrics) }
    }
    const result = this.steerTo(target, dt, goto.speed, 1.5)
    this.setAnim(this.moveAnim())
    if (!result.arrived) return

    this.vx = 0
    this.vy = 0
    if (goto.snack) {
      window.grib.pet.targetReached()
      const mouth = this.spritePoint(0, -66)
      if (!this.reducedMotion) this.particles.crumbs(mouth.x, mouth.y, 6)
      this.startOneShot(this.resolve('snack_eat', ['cheer', 'idle']))
    } else {
      this.toIdle(now)
    }
  }

  private updateDance(dt: number, now: number): void {
    const dance = this.behavior
    if (dance.kind !== 'dance') return
    if (now >= dance.until) {
      this.toIdle(now)
      return
    }
    this.vx = 0
    this.vy = 0
    this.facing = 1
    const name = this.resolve(dance.variant === 2 ? 'dance_2' : 'dance_1', [
      'dance_2',
      'dance_1',
      'idle'
    ])
    this.setAnim(name)
    if (this.reducedMotion) return
    this.effectTimer -= dt
    if (this.effectTimer <= 0) {
      this.effectTimer = rand(0.18, 0.34)
      const p = this.spritePoint(rand(-72, 72), rand(-165, -70))
      if (Math.random() < 0.6) this.particles.note(p.x, p.y)
      else this.particles.sparks(p.x, p.y, 1, LIME)
    }
  }

  private updateOneShot(dt: number, now: number): void {
    const shot = this.behavior
    if (shot.kind !== 'oneShot') return
    // Decaying slide/hop, e.g. the nudge from a poke.
    if (Math.abs(this.vx) > 0.5 || Math.abs(this.vy) > 0.5) {
      this.anchor.x += this.vx * dt
      this.anchor.y += this.vy * dt
      const decay = Math.exp(-dt * 7)
      this.vx *= decay
      this.vy *= decay
    }
    if (this.animTime >= shot.duration) {
      this.toIdle(now)
    }
  }

  private updateDrag(dt: number): void {
    const drag = this.behavior
    if (drag.kind !== 'drag') return
    const display = displayForPoint(this.displays, this.cursor) ?? this.displayForAnchor()
    const raw = { x: this.cursor.x + drag.offset.x, y: this.cursor.y + drag.offset.y }
    const goal = display ? clampAnchorToDisplay(display, raw, this.metrics) : raw
    const k = ease(dt, 0.045)
    const prevX = this.anchor.x
    const prevY = this.anchor.y
    this.anchor.x += (goal.x - this.anchor.x) * k
    this.anchor.y += (goal.y - this.anchor.y) * k
    // Smoothed velocity estimate, used as the throw velocity on release.
    this.vx += ((this.anchor.x - prevX) / dt - this.vx) * ease(dt, 0.06)
    this.vy += ((this.anchor.y - prevY) / dt - this.vy) * ease(dt, 0.06)
    this.setAnim(this.resolve('drag', ['idle']))
  }

  private updateThrown(dt: number, now: number): void {
    const display = this.displayForAnchor()
    if (!display) {
      this.land()
      return
    }
    const work = display.workArea
    const minX = work.x + this.metrics.left
    const maxX = work.x + work.width - this.metrics.right
    const minY = work.y + this.metrics.top
    const maxY = work.y + work.height - this.metrics.bottom
    const floor = this.floorMode ? floorY(display, this.metrics) : null
    const restingOnFloor = floor !== null && this.anchor.y >= floor - 0.5 && Math.abs(this.vy) < 1

    if (restingOnFloor && floor !== null) {
      // Skidding along the taskbar with friction after a sideways fling.
      this.anchor.y = floor
      this.vy = 0
      this.vx *= Math.exp(-dt * 3.4)
      this.anchor.x += this.vx * dt
      if (this.anchor.x <= minX) {
        this.anchor.x = minX
        this.vx = Math.abs(this.vx) * 0.4
      } else if (this.anchor.x >= maxX) {
        this.anchor.x = maxX
        this.vx = -Math.abs(this.vx) * 0.4
      }
      this.setAnim(this.resolve('move_side', ['idle']))
      if (Math.abs(this.vx) < 34 || now - this.thrownAt > 8) {
        this.vx = 0
        this.land()
      }
      return
    }

    if (floor !== null) this.vy += GRAVITY * dt
    else {
      const air = Math.exp(-dt * 0.5)
      this.vx *= air
      this.vy *= air
    }

    this.anchor.x += this.vx * dt
    this.anchor.y += this.vy * dt

    if (this.anchor.x < minX) {
      this.anchor.x = minX
      this.vx = Math.abs(this.vx) * 0.55
    } else if (this.anchor.x > maxX) {
      this.anchor.x = maxX
      this.vx = -Math.abs(this.vx) * 0.55
    }
    if (this.anchor.y < minY) {
      this.anchor.y = minY
      this.vy = Math.abs(this.vy) * 0.5
    }

    const ground = floor ?? maxY
    if (this.anchor.y >= ground) {
      this.anchor.y = ground
      if (this.vy > 150) {
        this.vy = -this.vy * (floor !== null ? 0.42 : 0.55)
        this.vx *= 0.8
        this.spawnDust()
      } else {
        this.vy = 0
        if (floor === null || Math.abs(this.vx) < 70) {
          this.vx = 0
          this.land()
        }
      }
    } else if (floor === null && Math.hypot(this.vx, this.vy) < 60) {
      this.vx = 0
      this.vy = 0
      this.land()
    } else if (now - this.thrownAt > 8) {
      this.vx = 0
      this.vy = 0
      this.land()
    }
  }

  private updateSleep(dt: number, now: number): void {
    this.vx = 0
    this.vy = 0
    this.setAnim(this.resolve('sleep', ['idle']))
    if (this.reducedMotion) return
    this.zTimer -= dt
    if (this.zTimer > 0) return
    this.zTimer = rand(1.0, 1.5)
    const p = this.spritePoint(rand(18, 36), -152)
    this.particles.zzz(p.x, p.y)
  }

  private steerTo(
    target: Point,
    dt: number,
    maxSpeed: number,
    arriveRadius: number,
    tau = CHASE_TAU
  ): { arrived: boolean; dist: number; speed: number } {
    const dx = target.x - this.anchor.x
    const dy = target.y - this.anchor.y
    const dist = Math.hypot(dx, dy)
    const speed = Math.min(maxSpeed, dist * 5)
    const desiredVx = dist > 0.0001 ? (dx / dist) * speed : 0
    const desiredVy = dist > 0.0001 ? (dy / dist) * speed : 0
    const k = ease(dt, tau)
    this.vx += (desiredVx - this.vx) * k
    this.vy += (desiredVy - this.vy) * k
    const step = Math.hypot(this.vx, this.vy) * dt
    if (dist <= Math.max(arriveRadius, step)) {
      this.anchor.x = target.x
      this.anchor.y = target.y
      this.vx = 0
      this.vy = 0
      return { arrived: true, dist: 0, speed: 0 }
    }
    this.anchor.x += this.vx * dt
    this.anchor.y += this.vy * dt
    return { arrived: false, dist, speed: Math.hypot(this.vx, this.vy) }
  }

  private moveAnim(): string {
    const ax = Math.abs(this.vx)
    const ay = Math.abs(this.vy)
    if (ax < 10 && ay < 10) return 'idle'
    if (this.floorMode || ax >= ay * 1.05) {
      this.facing = this.vx >= 0 ? 1 : -1
      return this.resolve('move_side', ['move_front', 'idle'])
    }
    this.facing = 1
    return this.vy > 0
      ? this.resolve('move_front', ['idle'])
      : this.resolve('move_back', ['move_front', 'idle'])
  }

  // ---------------------------------------------------------------- effects & transitions

  private startOneShot(name: string): void {
    this.cancelMarker()
    const texture = this.textures.get(name)
    const duration = (texture ? texture.frames / texture.fps : 0.6) + 0.05
    this.behavior = { kind: 'oneShot', name, duration }
    this.setAnim(name)
  }

  private startEmote(name: 'wave' | 'cheer'): void {
    const resolved =
      name === 'cheer'
        ? this.resolve('cheer', ['wave', 'idle'])
        : this.resolve('wave', ['cheer', 'idle'])
    this.vx = 0
    this.vy = 0
    this.facing = 1
    this.startOneShot(resolved)
    if (name === 'cheer' && !this.reducedMotion) {
      const p = this.spritePoint(0, -112)
      this.particles.sparks(p.x, p.y, 7, LIME)
    }
  }

  private land(): void {
    this.vx = 0
    this.vy = 0
    const display = this.displayForAnchor()
    if (this.floorMode && display) this.anchor.y = floorY(display, this.metrics)
    this.startOneShot(this.resolve('land', ['idle']))
  }

  private spawnDust(): void {
    if (this.reducedMotion) return
    const p = this.spritePoint(0, -6)
    this.particles.dust(p.x, p.y, 5)
  }

  private spawnSparks(localX: number, localY: number, count: number): void {
    if (this.reducedMotion) return
    this.particles.sparks(localX, localY, count, LIME)
  }

  private applySize(size: number): void {
    const frame = this.manifest.frame
    const next = clamp(Math.round(size * 100) / 100, frame.minScale ?? 0.5, frame.maxScale ?? 2)
    if (next === this.size) return
    this.size = next
    this.metrics = computeMetrics(this.manifest, next)
    this.hitCache.clear()
    this.lastBoundsKey = ''
    const display = this.displayForAnchor()
    if (!display) return
    const kind = this.behavior.kind
    if (kind === 'idle' || kind === 'oneShot' || kind === 'dance' || kind === 'sleep') {
      const clamped = clampAnchorToDisplay(display, this.anchor, this.metrics)
      this.anchor.x = clamped.x
      this.anchor.y = clamped.y
      if (this.floorMode) this.anchor.y = floorY(display, this.metrics)
    }
  }

  private applyFloorMode(enabled: boolean): void {
    if (enabled === this.floorMode) return
    this.floorMode = enabled
    const display = this.displayForAnchor()
    if (!enabled || !display) return
    if (this.behavior.kind === 'idle') {
      const fy = floorY(display, this.metrics)
      if (Math.abs(this.anchor.y - fy) > 1.5) {
        this.cancelMarker()
        this.behavior = { kind: 'goto', target: { x: this.anchor.x, y: fy }, snack: false, speed: 310 }
        this.facing = 1
      }
    }
  }

  // ---------------------------------------------------------------- drag & click

  private beginDrag(pressed: PressState): void {
    this.cancelMarker()
    pressed.grabbed = true
    this.behavior = {
      kind: 'drag',
      offset: { x: this.anchor.x - pressed.startCursor.x, y: this.anchor.y - pressed.startCursor.y }
    }
    this.vx = 0
    this.vy = 0
    this.facing = 1
    this.setAnim(this.resolve('drag', ['idle']))
  }

  private finishDrag(): void {
    if (this.behavior.kind !== 'drag') return
    const speed = Math.hypot(this.vx, this.vy)
    const display = this.displayForAnchor()
    if (this.floorMode) {
      const fy = display ? floorY(display, this.metrics) : this.anchor.y
      if (this.anchor.y < fy - 2) {
        // Airborne above the floor: drop with gravity.
        this.vx = clamp(this.vx * 0.55, -900, 900)
        this.behavior = { kind: 'thrown' }
        this.thrownAt = this.now
        this.setAnim(this.resolve('fall', ['drag']))
        return
      }
      this.anchor.y = fy
      if (Math.abs(this.vx) > 150) {
        this.vy = 0
        this.behavior = { kind: 'thrown' }
        this.thrownAt = this.now
        this.vx *= 0.6
        this.setAnim(this.resolve('move_side', ['idle']))
        return
      }
      this.land()
      return
    }
    if (speed > 200) {
      this.vx = clamp(this.vx, -1500, 1500)
      this.vy = clamp(this.vy, -1500, 1500)
      this.behavior = { kind: 'thrown' }
      this.thrownAt = this.now
      this.setAnim(this.resolve('fall', ['drag']))
    } else {
      this.land()
    }
  }

  private reactToClick(zone: string): void {
    this.cancelMarker()
    this.vx = 0
    this.vy = 0
    this.facing = 1
    const head = /head|hair|horn|ear/i.test(zone)
    if (head) {
      this.startOneShot(this.resolve('pat', ['cheer', 'wave', 'idle']))
      if (!this.reducedMotion) {
        const p = this.spritePoint(0, -150)
        this.particles.hearts(p.x, p.y, 5)
      }
    } else {
      const local = this.worldToLocal(this.cursor)
      const dir = local.x < this.manifest.frame.anchorX * this.size ? 1 : -1
      this.startOneShot(this.resolve('poke', ['cheer', 'wave', 'idle']))
      this.vx = dir * 120
      this.vy = -26
      this.spawnSparks(local.x, local.y, 5)
    }
    this.resetFidget()
  }

  private zoneAt(local: Point): string {
    const px = local.x / this.size
    const py = local.y / this.size
    const areas = this.manifest.hitAreas ?? {}
    const names = Object.keys(areas)
    const priority = ['head', 'cheek_left', 'cheek_right']
    const ordered = [
      ...priority.filter((name) => name in areas),
      ...names.filter((name) => !priority.includes(name) && name !== 'body'),
      ...('body' in areas ? ['body'] : [])
    ]
    for (const name of ordered) {
      const area = areas[name]
      if (px >= area.x && px <= area.x + area.w && py >= area.y && py <= area.y + area.h) {
        return name
      }
    }
    return 'body'
  }

  // ---------------------------------------------------------------- input

  private localToWorld(x: number, y: number): Point {
    return {
      x: x + this.anchor.x - this.manifest.frame.anchorX * this.size,
      y: y + this.anchor.y - this.manifest.frame.anchorY * this.size
    }
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return
    const local = { x: event.clientX, y: event.clientY }
    if (!this.alphaAt(local.x, local.y)) return
    event.preventDefault()
    this.cursor = this.localToWorld(local.x, local.y)

    // Clicking a sleeping gremlin wakes it with a grumpy hop.
    if (this.behavior.kind === 'sleep') {
      this.cancelMarker()
      const leftHalf = local.x < this.manifest.frame.anchorX * this.size
      this.vx = (leftHalf ? 1 : -1) * 110
      this.vy = -30
      this.startOneShot(this.resolve('poke', ['cheer', 'wave', 'idle']))
      this.spawnSparks(local.x, local.y, 5)
      this.resetFidget()
      return
    }

    this.pressed = {
      pointerId: event.pointerId,
      startCursor: { ...this.cursor },
      startedAt: this.now,
      zone: this.zoneAt(local),
      grabbed: false
    }
    try {
      this.canvas.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture is best-effort; the global cursor stream still drives dragging.
    }
    this.overPet = true
  }

  private onPointerUp = (event: PointerEvent): void => {
    this.releasePress(event.pointerId, true)
  }

  private onPointerCancel = (event: PointerEvent): void => {
    this.releasePress(event.pointerId, false)
  }

  private onLostCapture = (event: PointerEvent): void => {
    this.releasePress(event.pointerId, false)
  }

  private releasePress(pointerId: number, allowClick: boolean): void {
    const pressed = this.pressed
    if (!pressed || pressed.pointerId !== pointerId) return
    this.pressed = null
    try {
      if (this.canvas.hasPointerCapture(pointerId)) this.canvas.releasePointerCapture(pointerId)
    } catch {
      // Ignore: capture may already be gone.
    }
    if (pressed.grabbed) {
      this.finishDrag()
    } else if (allowClick && this.behavior.kind !== 'drag' && this.behavior.kind !== 'thrown') {
      this.reactToClick(pressed.zone)
    } else if (this.behavior.kind === 'drag') {
      this.finishDrag()
    }
  }

  private onContextMenu = (event: MouseEvent): void => {
    event.preventDefault()
    window.grib.pet.openBubble()
  }

  private onWindowBlur = (): void => {
    const pressed = this.pressed
    if (!pressed) return
    this.pressed = null
    if (pressed.grabbed) this.finishDrag()
  }

  // ---------------------------------------------------------------- hit testing

  private alphaAt(localX: number, localY: number): boolean {
    const frameDef = this.manifest.frame
    const texture = this.textures.get(this.animName) ?? this.textures.get('idle')
    if (!texture) return false
    // Sprites face right by default and are mirrored around the frame centre when facing left.
    const sampleX = this.facing === -1 ? frameDef.width * this.size - localX : localX
    const px = Math.floor(sampleX / this.size)
    const py = Math.floor(localY / this.size)
    if (px < 0 || py < 0 || px >= frameDef.width || py >= frameDef.height) return false

    const key = `${this.animName}:${this.frameIndex}`
    let alpha = this.hitCache.get(key)
    if (alpha === undefined) {
      alpha = this.bakeAlpha(texture, frameDef.width, frameDef.height)
      if (this.hitCache.size > 400) this.hitCache.clear()
      this.hitCache.set(key, alpha)
    }
    return alpha ? alpha[py * frameDef.width + px] > 28 : false
  }

  private bakeAlpha(texture: Texture, fw: number, fh: number): Uint8Array | null {
    if (this.hitCanvas.width !== fw || this.hitCanvas.height !== fh) {
      this.hitCanvas.width = fw
      this.hitCanvas.height = fh
    }
    const ctx = this.hitCtx
    ctx.clearRect(0, 0, fw, fh)
    const frame = clamp(this.frameIndex, 0, texture.frames - 1)
    const col = frame % texture.columns
    const row = Math.floor(frame / texture.columns)
    ctx.drawImage(texture.image, col * fw, row * fh, fw, fh, 0, 0, fw, fh)
    try {
      const data = ctx.getImageData(0, 0, fw, fh).data
      const alpha = new Uint8Array(fw * fh)
      for (let i = 0, j = 3; i < alpha.length; i++, j += 4) alpha[i] = data[j]
      return alpha
    } catch {
      return null
    }
  }

  // ---------------------------------------------------------------- rendering & window

  private render(): void {
    const cssW = Math.max(1, window.innerWidth)
    const cssH = Math.max(1, window.innerHeight)
    const dpr = window.devicePixelRatio || 1
    const pixelW = Math.round(cssW * dpr)
    const pixelH = Math.round(cssH * dpr)
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW
      this.canvas.height = pixelH
    }
    const ctx = this.ctx
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssW, cssH)

    const frameDef = this.manifest.frame
    const texture = this.textures.get(this.animName) ?? this.textures.get('idle')
    if (!texture) return
    const rawFrame = Math.floor(this.animTime * texture.fps)
    this.frameIndex = texture.loop
      ? ((rawFrame % texture.frames) + texture.frames) % texture.frames
      : Math.min(texture.frames - 1, Math.max(0, rawFrame))

    const fw = frameDef.width
    const fh = frameDef.height
    const col = this.frameIndex % texture.columns
    const row = Math.floor(this.frameIndex / texture.columns)
    const dw = fw * this.size
    const dh = fh * this.size

    ctx.save()
    if (this.facing === -1) {
      ctx.translate(dw, 0)
      ctx.scale(-1, 1)
    }
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(texture.image, col * fw, row * fh, fw, fh, 0, 0, dw, dh)
    ctx.restore()

    this.particles.draw(ctx)
  }

  private syncInteractive(): void {
    const want = this.pressed !== null || this.overPet
    if (want !== this.interactive) {
      this.interactive = want
      window.grib.pet.setInteractive(want)
    }
    const grab = (this.pressed !== null && this.pressed.grabbed) || this.behavior.kind === 'drag'
    const nextClass = !this.interactive ? '' : grab ? 'pet-grabbing' : 'pet-hover'
    if (nextClass === this.cursorClass) return
    this.cursorClass = nextClass
    document.body.classList.toggle('pet-hover', nextClass === 'pet-hover')
    document.body.classList.toggle('pet-grabbing', nextClass === 'pet-grabbing')
  }

  private syncWindow(): void {
    const frameDef = this.manifest.frame
    const width = Math.round(frameDef.width * this.size)
    const height = Math.round(frameDef.height * this.size)
    const x = Math.round(this.anchor.x - frameDef.anchorX * this.size)
    const y = Math.round(this.anchor.y - frameDef.anchorY * this.size)
    const key = `${x},${y},${width},${height}`
    if (key === this.lastBoundsKey) return
    this.lastBoundsKey = key
    window.grib.pet.updateWindow({ x, y, width, height })
  }

  private publishSnapshot(now: number): void {
    const display = displayForPoint(this.displays, this.anchor)
    const snapshot: PetSnapshot = {
      petName: this.manifest.name,
      mode: this.mode,
      action: this.actionFor(this.behavior),
      animation: this.animName,
      size: this.size,
      floorMode: this.floorMode,
      anchor: { x: Math.round(this.anchor.x * 10) / 10, y: Math.round(this.anchor.y * 10) / 10 },
      metrics: this.metrics,
      displayIndex: display?.index ?? 0,
      displayCount: this.displays.length
    }
    const key = [
      snapshot.mode,
      snapshot.action,
      snapshot.animation,
      snapshot.size,
      snapshot.floorMode,
      snapshot.displayIndex,
      snapshot.displayCount
    ].join('|')
    const moved =
      Math.abs(snapshot.anchor.x - this.lastSnapAnchor.x) > 0.4 ||
      Math.abs(snapshot.anchor.y - this.lastSnapAnchor.y) > 0.4
    const due = now - this.lastSnapAt >= SNAPSHOT_INTERVAL
    if (key === this.lastSnapKey && !(moved && due)) return
    this.lastSnapKey = key
    this.lastSnapAt = now
    this.lastSnapAnchor = snapshot.anchor
    window.grib.pet.snapshot(snapshot)
  }
}
