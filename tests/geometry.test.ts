import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  FLOOR_GAP,
  clampAnchorToDisplay,
  computeMetrics,
  displayByIndex,
  displayForPoint,
  floorY,
  pointForDisplayPick,
  randomSnackTarget,
  targetForPosition
} from '../src/shared/geometry'
import type { DisplayInfo, PetManifest } from '../src/shared/types'

const manifest: PetManifest = {
  id: 'test',
  name: 'Test',
  version: 1,
  frame: { width: 256, height: 256, anchorX: 128, anchorY: 224, defaultScale: 0.72, minScale: 0.5, maxScale: 1.6 },
  bodyBounds: { x: 40, y: 20, w: 176, h: 204 },
  hitAreas: { head: { x: 88, y: 49, w: 80, h: 84 }, body: { x: 66, y: 118, w: 123, h: 106 } },
  animations: { idle: { file: 'sprites/idle.png', frames: 1, columns: 1, fps: 1, loop: true } }
}

const primary: DisplayInfo = {
  id: 1,
  index: 1,
  primary: true,
  bounds: { x: 0, y: 0, width: 1920, height: 1080 },
  workArea: { x: 0, y: 0, width: 1920, height: 1032 },
  scaleFactor: 1
}

const left: DisplayInfo = {
  id: 2,
  index: 2,
  primary: false,
  bounds: { x: -1340, y: 149, width: 1340, height: 800 },
  workArea: { x: -1340, y: 149, width: 1340, height: 752 },
  scaleFactor: 1
}

const displays = [primary, left]

describe('computeMetrics', () => {
  it('measures extents from the anchor for the placeholder body bounds', () => {
    const metrics = computeMetrics(manifest, 0.72)
    assert.ok(Math.abs(metrics.left - ((128 - 40) * 0.72 + 4)) < 1e-9)
    assert.ok(Math.abs(metrics.right - ((216 - 128) * 0.72 + 4)) < 1e-9)
    assert.ok(Math.abs(metrics.top - ((224 - 20) * 0.72 + 4)) < 1e-9)
    assert.ok(Math.abs(metrics.bottom - 4) < 1e-9)
  })

  it('scales linearly with size', () => {
    const small = computeMetrics(manifest, 0.5)
    const big = computeMetrics(manifest, 1.6)
    assert.ok(big.left > small.left)
    assert.ok(big.top > small.top)
    assert.equal(big.bottom, small.bottom)
  })
})

describe('floorY', () => {
  it('places the pet just above the bottom of the work area', () => {
    const metrics = computeMetrics(manifest, 0.72)
    assert.equal(floorY(primary, metrics), primary.workArea.y + primary.workArea.height - metrics.bottom - FLOOR_GAP)
    assert.equal(floorY(primary, metrics), 1032 - 4 - 4)
    assert.equal(floorY(left, metrics), 149 + 752 - 4 - 4)
  })
})

describe('clampAnchorToDisplay', () => {
  const metrics = computeMetrics(manifest, 0.72)

  it('leaves points inside the safe area untouched', () => {
    const point = { x: 500, y: 500 }
    assert.deepEqual(clampAnchorToDisplay(primary, point, metrics), point)
  })

  it('clamps points past every edge', () => {
    const topLeft = clampAnchorToDisplay(primary, { x: -9999, y: -9999 }, metrics)
    assert.equal(topLeft.x, metrics.left)
    assert.equal(topLeft.y, metrics.top)

    const bottomRight = clampAnchorToDisplay(primary, { x: 9999, y: 9999 }, metrics)
    assert.equal(bottomRight.x, 1920 - metrics.right)
    assert.equal(bottomRight.y, 1032 - metrics.bottom)
  })

  it('never produces NaN on a tiny work area', () => {
    const tiny: DisplayInfo = { ...primary, workArea: { x: 0, y: 0, width: 20, height: 20 } }
    const clamped = clampAnchorToDisplay(tiny, { x: 10, y: 10 }, metrics)
    assert.ok(Number.isFinite(clamped.x) && Number.isFinite(clamped.y))
  })
})

describe('displayForPoint', () => {
  it('finds the display containing the point', () => {
    assert.equal(displayForPoint(displays, { x: 10, y: 10 })?.index, 1)
    assert.equal(displayForPoint(displays, { x: -100, y: 300 })?.index, 2)
  })

  it('picks the nearest display for points in the gaps', () => {
    // Below the left monitor's bottom edge but close to it; the primary is ~100 px away.
    assert.equal(displayForPoint(displays, { x: -100, y: 1000 })?.index, 2)
    // Just left of the primary's left edge, level with it: the primary is closer.
    assert.equal(displayForPoint(displays, { x: -10, y: 1000 })?.index, 1)
    // Far below everything still resolves to a display instead of null.
    assert.equal(displayForPoint(displays, { x: 5000, y: -5000 })?.index, 1)
  })

  it('returns null when there are no displays', () => {
    assert.equal(displayForPoint([], { x: 0, y: 0 }), null)
  })
})

describe('displayByIndex', () => {
  it('finds displays by 1-based index', () => {
    assert.equal(displayByIndex(displays, 2)?.id, 2)
    assert.equal(displayByIndex(displays, 9), null)
  })
})

describe('targetForPosition', () => {
  const metrics = computeMetrics(manifest, 0.72)

  it('pins corners and edges inside the work area', () => {
    assert.deepEqual(targetForPosition('top-left', primary, metrics, false), {
      x: metrics.left,
      y: metrics.top
    })
    assert.deepEqual(targetForPosition('bottom-right', primary, metrics, false), {
      x: 1920 - metrics.right,
      y: 1032 - metrics.bottom
    })
    assert.deepEqual(targetForPosition('top', primary, metrics, false), {
      x: 960,
      y: metrics.top
    })
    assert.deepEqual(targetForPosition('left', primary, metrics, false), {
      x: metrics.left,
      y: 516
    })
    assert.deepEqual(targetForPosition('center', primary, metrics, false), {
      x: 960,
      y: 516
    })
  })

  it('uses the chosen monitor origin', () => {
    const target = targetForPosition('top-right', left, metrics, false)
    assert.equal(target.x, -1340 + 1340 - metrics.right)
    assert.equal(target.y, 149 + metrics.top)
  })

  it('snaps to the floor when floor mode is on', () => {
    const target = targetForPosition('top-left', primary, metrics, true)
    assert.equal(target.x, metrics.left)
    assert.equal(target.y, floorY(primary, metrics))
  })
})

describe('randomSnackTarget', () => {
  const metrics = computeMetrics(manifest, 0.72)

  it('always lands inside the safe area', () => {
    for (let i = 0; i < 100; i++) {
      const target = randomSnackTarget(left, metrics, false)
      assert.ok(target.x >= left.workArea.x + metrics.left)
      assert.ok(target.x <= left.workArea.x + left.workArea.width - metrics.right)
      assert.ok(target.y >= left.workArea.y + metrics.top)
      assert.ok(target.y <= left.workArea.y + left.workArea.height - metrics.bottom)
    }
  })

  it('sticks to the floor in floor mode', () => {
    for (let i = 0; i < 25; i++) {
      const target = randomSnackTarget(primary, metrics, true)
      assert.equal(target.y, floorY(primary, metrics))
    }
  })
})

describe('pointForDisplayPick', () => {
  it('converts monitor-local coordinates to the virtual desktop', () => {
    assert.deepEqual(pointForDisplayPick({ displayId: 2, x: 100, y: 50 }, left), { x: -1240, y: 199 })
    assert.deepEqual(pointForDisplayPick({ displayId: 1, x: 100, y: 50 }, primary), { x: 100, y: 50 })
  })
})
