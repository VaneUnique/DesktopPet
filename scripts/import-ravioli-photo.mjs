#!/usr/bin/env node
// Imports the photographic Ravioli sheets (pets/ravioli/realistic/Frame1-3.png)
// into the Ravioli pet pack.
//
// Each source sheet is a 6x3 grid of labeled poses on a white background. This
// script, for every animation:
//   1. finds the figure as the largest connected blob in its grid cell (so the
//      caption text is ignored and removed),
//   2. keys the white background out to transparency with a soft edge,
//   3. scales every pose by one shared factor and plants it on the feet anchor,
//   4. expands the three variants into a six-frame loop (real frames plus
//      premultiplied 50% in-betweens).
//
// Run: npm run import:ravioli

import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC_DIR = path.join(ROOT, 'pets', 'ravioli', 'realistic')
const PACK_DIR = path.join(ROOT, 'pets', 'ravioli')
const SPRITES_DIR = path.join(PACK_DIR, 'sprites')
const RESOURCES_DIR = path.join(ROOT, 'resources')

const CELL = 256
const ANCHOR = { x: 128, y: 224 }
const GRID = { cols: 6, rows: 3 }
const TARGET_HEIGHT = 185
const WHITE = 250
const VARIANTS = ['Frame1.png', 'Frame2.png', 'Frame3.png']

// name, grid row, grid col, fps, loop, output frames
const ANIMATIONS = [
  ['idle', 0, 0, 8, true, 12],
  ['move_side', 0, 1, 12, true, 12],
  ['move_front', 0, 2, 12, true, 12],
  ['move_back', 0, 3, 12, true, 12],
  ['dance_1', 0, 4, 12, true, 16],
  ['wave', 0, 5, 10, false, 10],
  ['drag', 1, 0, 6, true, 8],
  ['snack_eat', 1, 1, 10, false, 10],
  ['sleep', 1, 2, 6, true, 8],
  ['spawn', 1, 3, 12, false, 10],
  ['land', 1, 4, 12, false, 8],
  ['fall', 1, 5, 8, true, 8],
  ['pat', 2, 0, 10, false, 8],
  ['poke', 2, 1, 10, false, 8],
  ['dance_2', 2, 2, 12, true, 16],
  ['cheer', 2, 3, 10, false, 10]
]

async function loadSheet(file) {
  const { data, info } = await sharp(path.join(SRC_DIR, file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

/** Flood-fill the near-white background from the sheet borders. */
function backgroundMask({ data, width, height }) {
  const mask = new Uint8Array(width * height)
  const stack = []
  const isWhite = (i) => {
    const o = i * 4
    return data[o] >= WHITE && data[o + 1] >= WHITE && data[o + 2] >= WHITE
  }
  const visit = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return
    const i = y * width + x
    if (mask[i] || !isWhite(i)) return
    mask[i] = 1
    stack.push(i)
  }
  for (let x = 0; x < width; x++) {
    visit(x, 0)
    visit(x, height - 1)
  }
  for (let y = 0; y < height; y++) {
    visit(0, y)
    visit(width - 1, y)
  }
  while (stack.length) {
    const i = stack.pop()
    const x = i % width
    const y = (i / width) | 0
    visit(x + 1, y)
    visit(x - 1, y)
    visit(x, y + 1)
    visit(x, y - 1)
  }
  return mask
}

/** Largest non-background blob in one grid cell, with a feathered alpha. */
function figureInCell(sheet, bg, row, col) {
  const { data, width, height } = sheet
  const rowHeight = height / GRID.rows
  const x0 = Math.round(col * (width / GRID.cols))
  const y0 = Math.round(row * rowHeight)
  const x1 = Math.min(width, Math.round((col + 1) * (width / GRID.cols)))
  const y1 = Math.min(height, Math.round((row + 1) * rowHeight))
  const cw = x1 - x0
  const ch = y1 - y0

  const seen = new Uint8Array(cw * ch)
  let best = null
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const local = y * cw + x
      if (seen[local]) continue
      if (bg[(y0 + y) * width + x0 + x]) {
        seen[local] = 1
        continue
      }
      // Connected component of figure pixels.
      const pixels = []
      const stack = [local]
      seen[local] = 1
      let minX = x
      let maxX = x
      let minY = y
      let maxY = y
      while (stack.length) {
        const q = stack.pop()
        pixels.push(q)
        const qx = q % cw
        const qy = (q / cw) | 0
        if (qx < minX) minX = qx
        if (qx > maxX) maxX = qx
        if (qy < minY) minY = qy
        if (qy > maxY) maxY = qy
        for (const [nx, ny] of [
          [qx + 1, qy],
          [qx - 1, qy],
          [qx, qy + 1],
          [qx, qy - 1]
        ]) {
          if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue
          const n = ny * cw + nx
          if (seen[n]) continue
          if (bg[(y0 + ny) * width + x0 + nx]) {
            seen[n] = 1
            continue
          }
          seen[n] = 1
          stack.push(n)
        }
      }
      if (!best || pixels.length > best.size) best = { size: pixels.length, pixels, minX, maxX, minY, maxY }
    }
  }
  if (!best) throw new Error(`No figure found in cell ${row},${col}`)

  const w = best.maxX - best.minX + 1
  const h = best.maxY - best.minY + 1
  const mask = new Uint8Array(w * h)
  for (const q of best.pixels) {
    const qx = q % cw
    const qy = (q / cw) | 0
    mask[(qy - best.minY) * w + (qx - best.minX)] = 1
  }

  // Soft, slightly tightened edge so the white matte does not leave a halo.
  const alpha = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0
      let count = 0
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          sum += mask[ny * w + nx]
          count++
        }
      }
      const soft = sum / count
      alpha[y * w + x] = Math.max(0, Math.min(1, (soft - 0.12) / 0.76))
    }
  }

  const out = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + best.minY + y) * width + x0 + best.minX + x) * 4
      const di = (y * w + x) * 4
      const a = alpha[y * w + x]
      out[di] = data[si]
      out[di + 1] = data[si + 1]
      out[di + 2] = data[si + 2]
      out[di + 3] = Math.round(a * 255)
    }
  }
  return { width: w, height: h, data: out }
}

/** Scale a cutout and plant its bottom-center on the feet anchor. */
async function composeCell(cutout, scale) {
  const w = Math.max(1, Math.round(cutout.width * scale))
  const h = Math.max(1, Math.round(cutout.height * scale))
  const resized = await sharp(cutout.data, { raw: { width: cutout.width, height: cutout.height, channels: 4 } })
    .resize(w, h, { kernel: 'lanczos3' })
    .png()
    .toBuffer()
  const left = ANCHOR.x - Math.round(w / 2)
  const top = ANCHOR.y - h
  return sharp({
    create: { width: CELL, height: CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
  })
    .composite([{ input: resized, left, top }])
    .raw()
    .toBuffer()
}

/** Premultiplied 50% blend of two aligned RGBA cells (a clean in-between). */
function blendCells(a, b, t = 0.5) {
  const out = Buffer.alloc(CELL * CELL * 4)
  for (let i = 0; i < CELL * CELL; i++) {
    const o = i * 4
    const aa = a[o + 3] / 255
    const ba = b[o + 3] / 255
    const oa = aa * (1 - t) + ba * t
    out[o + 3] = Math.round(oa * 255)
    for (let c = 0; c < 3; c++) {
      const prem = a[o + c] * aa * (1 - t) + b[o + c] * ba * t
      out[o + c] = oa > 0 ? Math.round(prem / oa) : 0
    }
  }
  return out
}

/**
 * Sample `count` frames along the cyclic path v1 -> v2 -> v3 -> v2 -> v1.
 * Quarter points land on the real poses; everything else is a blended
 * in-between, so the loop is seamless and reads as continuous motion.
 */
function expandCycle(real, count) {
  const path = [real[0], real[1], real[2], real[1]]
  const frames = []
  for (let i = 0; i < count; i++) {
    const t = (i / count) * path.length
    const index = Math.floor(t) % path.length
    const frac = t - Math.floor(t)
    frames.push(frac < 0.001 ? path[index] : blendCells(path[index], path[(index + 1) % path.length], frac))
  }
  return frames
}

function cellBounds(cells) {
  const box = { minX: CELL, minY: CELL, maxX: -1, maxY: -1 }
  for (const cell of cells) {
    for (let y = 0; y < CELL; y++) {
      for (let x = 0; x < CELL; x++) {
        if (cell[(y * CELL + x) * 4 + 3] < 10) continue
        if (x < box.minX) box.minX = x
        if (x > box.maxX) box.maxX = x
        if (y < box.minY) box.minY = y
        if (y > box.maxY) box.maxY = y
      }
    }
  }
  return box
}

async function main() {
  await mkdir(SPRITES_DIR, { recursive: true })

  const sheets = []
  for (const file of VARIANTS) {
    const sheet = await loadSheet(file)
    sheets.push({ ...sheet, bg: backgroundMask(sheet) })
  }

  // Slice every labeled pose from every variant.
  const poses = sheets.map((sheet) =>
    Object.fromEntries(ANIMATIONS.map(([name, row, col]) => [name, figureInCell(sheet, sheet.bg, row, col)]))
  )

  const scale = TARGET_HEIGHT / poses[0].idle.height
  console.log(`Scale: ${scale.toFixed(3)} (idle is ${poses[0].idle.height}px tall in the source)`)

  const manifest = {
    id: 'ravioli',
    name: 'Ravioli',
    version: 1,
    placeholder: false,
    frame: {
      width: CELL,
      height: CELL,
      anchorX: ANCHOR.x,
      anchorY: ANCHOR.y,
      defaultScale: 0.72,
      minScale: 0.5,
      maxScale: 1.6
    },
    bodyBounds: { x: 64, y: 32, w: 128, h: 194 },
    hitAreas: {},
    animations: {}
  }

  const allCells = []
  for (const [name, , , fps, loop, frameCount] of ANIMATIONS) {
    const real = []
    for (const variant of poses) real.push(await composeCell(variant[name], scale))
    const frames = expandCycle(real, frameCount)
    allCells.push(...frames)

    const columns = 4
    const rows = Math.ceil(frames.length / columns)
    const sheet = Buffer.alloc(columns * CELL * rows * CELL * 4)
    frames.forEach((frame, i) => {
      const ox = (i % columns) * CELL
      const oy = Math.floor(i / columns) * CELL
      for (let y = 0; y < CELL; y++) {
        frame.copy(sheet, ((oy + y) * columns * CELL + ox) * 4, y * CELL * 4, (y + 1) * CELL * 4)
      }
    })
    await writeFile(
      path.join(SPRITES_DIR, `${name}.png`),
      await sharp(sheet, { raw: { width: columns * CELL, height: rows * CELL, channels: 4 } }).png().toBuffer()
    )
    manifest.animations[name] = {
      file: `sprites/${name}.png`,
      frames: frames.length,
      columns,
      fps,
      loop
    }
    const box = cellBounds(real)
    console.log(
      `  ${name.padEnd(11)} ${frames.length}f  ${columns}x${rows}  figure ${box.maxX - box.minX + 1}x${box.maxY - box.minY + 1}px`
    )
  }

  const union = cellBounds(allCells)
  manifest.bodyBounds = {
    x: Math.max(0, union.minX - 4),
    y: Math.max(0, union.minY - 4),
    w: Math.min(CELL, union.maxX + 5) - Math.max(0, union.minX - 4),
    h: Math.min(CELL, union.maxY + 5) - Math.max(0, union.minY - 4)
  }

  const idleBox = cellBounds([await composeCell(poses[1].idle, scale)])
  const headHeight = Math.round((idleBox.maxY - idleBox.minY + 1) * 0.32)
  const centerX = Math.round((idleBox.minX + idleBox.maxX) / 2)
  manifest.hitAreas = {
    head: {
      x: Math.max(0, centerX - 34),
      y: idleBox.minY,
      w: 68,
      h: headHeight
    },
    body: {
      x: Math.max(0, centerX - 42),
      y: idleBox.minY + headHeight,
      w: 84,
      h: idleBox.maxY - idleBox.minY + 1 - headHeight
    }
  }

  await writeFile(path.join(PACK_DIR, 'pet.json'), JSON.stringify(manifest, null, 2) + '\n')
  console.log(`\nWrote 16 sheets (${ANIMATIONS.reduce((sum, a) => sum + a[5], 0)} frames) to pets/ravioli`)
  console.log(`bodyBounds ${JSON.stringify(manifest.bodyBounds)}  hitAreas ${JSON.stringify(manifest.hitAreas)}`)

  // Portrait straight from the high-resolution idle cutout.
  const portraitSource = poses[1].idle
  const portrait = await sharp(portraitSource.data, {
    raw: { width: portraitSource.width, height: portraitSource.height, channels: 4 }
  })
    .resize({ height: 640, kernel: 'lanczos3' })
    .png()
    .toBuffer()
  await writeFile(path.join(PACK_DIR, 'portrait.png'), portrait)

  // Tray badge: the photo head on the same lime badge as the other pets.
  const head = poses[1].idle
  const headH = Math.round(head.height * 0.26)
  const headW = Math.min(head.width, Math.round(headH * 0.86))
  const headLeft = Math.max(0, Math.round((head.width - headW) / 2))
  const headCrop = await sharp(head.data, { raw: { width: head.width, height: head.height, channels: 4 } })
    .extract({ left: headLeft, top: 0, width: headW, height: headH })
    .resize(40, 40, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  const badgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="15" fill="#d8ff4f" stroke="#1b1025" stroke-width="5"/>
    <circle cx="11" cy="55" r="15" fill="#b6e437"/>
  </svg>`
  const badge = await sharp(Buffer.from(badgeSvg))
    .composite([{ input: headCrop, left: 12, top: 12 }])
    .png()
    .toBuffer()
  await writeFile(path.join(RESOURCES_DIR, 'tray-ravioli.png'), await sharp(badge).resize(16, 16).png().toBuffer())
  await writeFile(path.join(RESOURCES_DIR, 'tray-ravioli@2x.png'), await sharp(badge).resize(32, 32).png().toBuffer())
  console.log('Wrote pets/ravioli/portrait.png and the tray badges')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
