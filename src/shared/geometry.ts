import type {
  DisplayInfo,
  HitArea,
  PetManifest,
  PetMetrics,
  PetPosition,
  Point,
  Rect
} from './types'

export const FLOOR_GAP = 4

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max))

export function computeMetrics(manifest: PetManifest, size: number): PetMetrics {
  const { anchorX, anchorY } = manifest.frame
  const b: HitArea = manifest.bodyBounds
  return {
    left: (anchorX - b.x) * size + 4,
    right: (b.x + b.w - anchorX) * size + 4,
    top: (anchorY - b.y) * size + 4,
    bottom: (b.y + b.h - anchorY) * size + 4
  }
}

export function floorY(display: DisplayInfo, metrics: PetMetrics): number {
  const work = display.workArea
  return work.y + work.height - metrics.bottom - FLOOR_GAP
}

/** Clamp an anchor point so the pet's safe bounds stay inside a display's work area. */
export function clampAnchorToDisplay(
  display: DisplayInfo,
  point: Point,
  metrics: PetMetrics
): Point {
  const work = display.workArea
  return {
    x: clamp(point.x, work.x + metrics.left, work.x + work.width - metrics.right),
    y: clamp(point.y, work.y + metrics.top, work.y + work.height - metrics.bottom)
  }
}

export function displayContains(display: DisplayInfo, point: Point): boolean {
  const { x, y, width, height } = display.bounds
  return point.x >= x && point.x < x + width && point.y >= y && point.y < y + height
}

function distanceToRect(point: Point, rect: Rect): number {
  const nx = clamp(point.x, rect.x, rect.x + rect.width)
  const ny = clamp(point.y, rect.y, rect.y + rect.height)
  return Math.hypot(point.x - nx, point.y - ny)
}

export function displayForPoint(displays: DisplayInfo[], point: Point): DisplayInfo | null {
  if (displays.length === 0) return null
  const hit = displays.find((d) => displayContains(d, point))
  if (hit) return hit
  let best = displays[0]
  let bestDistance = Number.POSITIVE_INFINITY
  for (const display of displays) {
    const distance = distanceToRect(point, display.bounds)
    if (distance < bestDistance) {
      best = display
      bestDistance = distance
    }
  }
  return best
}

export function displayByIndex(displays: DisplayInfo[], index: number): DisplayInfo | null {
  return displays.find((d) => d.index === index) ?? null
}

export function targetForPosition(
  position: PetPosition,
  display: DisplayInfo,
  metrics: PetMetrics,
  floorMode: boolean
): Point {
  const work = display.workArea
  const cx = work.x + work.width / 2
  const cy = work.y + work.height / 2
  const left = work.x
  const right = work.x + work.width
  const top = work.y
  const bottom = work.y + work.height

  let raw: Point
  switch (position) {
    case 'top-left':
      raw = { x: left, y: top }
      break
    case 'top-right':
      raw = { x: right, y: top }
      break
    case 'bottom-left':
      raw = { x: left, y: bottom }
      break
    case 'bottom-right':
      raw = { x: right, y: bottom }
      break
    case 'top':
      raw = { x: cx, y: top }
      break
    case 'bottom':
      raw = { x: cx, y: bottom }
      break
    case 'left':
      raw = { x: left, y: cy }
      break
    case 'right':
      raw = { x: right, y: cy }
      break
    default:
      raw = { x: cx, y: cy }
  }
  const clamped = clampAnchorToDisplay(display, raw, metrics)
  if (floorMode) clamped.y = floorY(display, metrics)
  return clamped
}

export function randomSnackTarget(
  display: DisplayInfo,
  metrics: PetMetrics,
  floorMode: boolean
): Point {
  const work = display.workArea
  const minX = work.x + metrics.left + 24
  const maxX = work.x + work.width - metrics.right - 24
  const minY = work.y + metrics.top + 16
  const maxY = work.y + work.height - metrics.bottom - 24
  const x = minX + Math.random() * Math.max(0, maxX - minX)
  const y = floorMode ? floorY(display, metrics) : minY + Math.random() * Math.max(0, maxY - minY)
  return clampAnchorToDisplay(display, { x, y }, metrics)
}

export function pointForDisplayPick(pick: { displayId: number; x: number; y: number }, display: DisplayInfo): Point {
  return { x: display.bounds.x + pick.x, y: display.bounds.y + pick.y }
}
