#!/usr/bin/env node
// Validates a pet pack against Grib's sprite contract v1.
//
// Usage: node scripts/validate-pet.mjs [pets/grib]
//
// Exit code 0 = valid (warnings allowed), 1 = contract violations found.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import sharp from 'sharp'

// ---- Contract v1 constants -------------------------------------------------

const CELL = 256
const ANCHOR = { x: 128, y: 224 }
const MIN_PADDING = 24
const MAX_SIDE = 4096
const MAX_COLUMNS = 4
const IDLE_MIN_HEIGHT = 160
const IDLE_MAX_HEIGHT = 208
const IDLE_TARGET_MIN = 180
const IDLE_TARGET_MAX = 200
const MIN_ART_HEIGHT = 48
const SCALE_TOLERANCE = 0.25
const ALPHA_THRESHOLD = 12

const P0 = ['idle', 'move_side', 'move_front', 'move_back', 'dance_1', 'wave', 'drag', 'snack_eat']
const P1 = ['sleep', 'spawn', 'land', 'fall', 'pat', 'poke', 'dance_2', 'cheer']

const root = path.resolve(process.argv[2] ?? 'pets/grib')
const errors = []
const warnings = []

function fail(message) {
  errors.push(message)
}

function warn(message) {
  warnings.push(message)
}

function isPositiveInt(value) {
  return Number.isInteger(value) && value > 0
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function isRect(value) {
  return (
    value &&
    typeof value === 'object' &&
    [value.x, value.y, value.w, value.h].every(isFiniteNumber) &&
    value.w > 0 &&
    value.h > 0
  )
}

// ---- Manifest --------------------------------------------------------------

const manifestFile = path.join(root, 'pet.json')
if (!existsSync(manifestFile)) {
  console.error(`ERROR  Missing manifest: ${manifestFile}`)
  process.exit(1)
}

let manifest
try {
  manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
} catch (error) {
  console.error(`ERROR  pet.json is not valid JSON: ${error.message}`)
  process.exit(1)
}

const frame = manifest.frame ?? {}
if (!isPositiveInt(frame.width) || !isPositiveInt(frame.height)) {
  fail('frame.width and frame.height must be positive integers.')
}
if (frame.width !== CELL || frame.height !== CELL) {
  fail(`frame must be ${CELL}x${CELL} (found ${frame.width}x${frame.height}).`)
}
if (frame.anchorX !== ANCHOR.x || frame.anchorY !== ANCHOR.y) {
  fail(`frame.anchorX/anchorY must be ${ANCHOR.x}/${ANCHOR.y} (feet anchor), found ${frame.anchorX}/${frame.anchorY}.`)
}
if (!isFiniteNumber(frame.defaultScale) || frame.defaultScale <= 0) {
  fail('frame.defaultScale must be a positive number.')
}
if (!isFiniteNumber(frame.minScale) || !isFiniteNumber(frame.maxScale) || frame.minScale <= 0 || frame.minScale > frame.maxScale) {
  fail('frame.minScale/maxScale must be positive numbers with minScale <= maxScale.')
}
if (!isRect(manifest.bodyBounds)) {
  fail('bodyBounds must be a rectangle { x, y, w, h } inside the frame.')
} else {
  const b = manifest.bodyBounds
  if (b.x < 0 || b.y < 0 || b.x + b.w > CELL || b.y + b.h > CELL) {
    fail('bodyBounds must stay inside the 256x256 cell.')
  }
  if (ANCHOR.x < b.x || ANCHOR.x > b.x + b.w) {
    fail('bodyBounds must span the feet anchor x (128).')
  }
  if (Math.abs(b.y + b.h - ANCHOR.y) > 10) {
    warn('bodyBounds bottom should sit at the feet anchor y (224); clipping bounds may be too loose or too tight.')
  }
}
if (!manifest.hitAreas || typeof manifest.hitAreas !== 'object') {
  fail('hitAreas is missing.')
} else {
  for (const name of ['head', 'body']) {
    if (!isRect(manifest.hitAreas[name])) fail(`hitAreas.${name} is required.`)
  }
  for (const [name, area] of Object.entries(manifest.hitAreas)) {
    if (!isRect(area)) {
      fail(`hitAreas.${name} must be a rectangle { x, y, w, h }.`)
    } else if (area.x < 0 || area.y < 0 || area.x + area.w > CELL || area.y + area.h > CELL) {
      fail(`hitAreas.${name} must stay inside the 256x256 cell.`)
    }
  }
}

if (!isFiniteNumber(manifest.defaultScale) && isFiniteNumber(frame.defaultScale)) {
  // Not required; the frame block is the source of truth.
}

const animations = manifest.animations
if (!animations || typeof animations !== 'object' || Object.keys(animations).length === 0) {
  fail('animations is missing or empty.')
}

const animNames = animations && typeof animations === 'object' ? Object.keys(animations) : []
for (const name of P0) {
  if (!animNames.includes(name)) fail(`Missing required animation "${name}" (P0).`)
}
for (const name of P1) {
  if (!animNames.includes(name)) warn(`Optional animation "${name}" (P1) is not in this pack; the app will fall back.`)
}
if (!animNames.includes('idle')) {
  // Already reported as P0, kept explicit for clarity.
}

// ---- Sheets ----------------------------------------------------------------

let totalFrames = 0
const seenFiles = new Map()
const referenced = new Set()
const medianHeight = new Map()

async function inspectSheet(name, def) {
  const label = `animations.${name}`
  if (!def || typeof def !== 'object') {
    fail(`${label} must be an object.`)
    return
  }
  if (typeof def.file !== 'string' || !def.file) {
    fail(`${label}.file is missing.`)
    return
  }
  if (!isPositiveInt(def.frames)) fail(`${label}.frames must be a positive integer.`)
  if (!isPositiveInt(def.columns)) fail(`${label}.columns must be a positive integer.`)
  if (!isFiniteNumber(def.fps) || def.fps <= 0) fail(`${label}.fps must be a positive number.`)
  if (typeof def.loop !== 'boolean') fail(`${label}.loop must be true or false.`)
  if (!isPositiveInt(def.frames) || !isPositiveInt(def.columns)) return

  if (def.columns > MAX_COLUMNS) {
    fail(`${label}.columns is ${def.columns}; sheets may have at most ${MAX_COLUMNS} columns.`)
  }
  const rows = Math.ceil(def.frames / def.columns)
  if (rows > MAX_COLUMNS) {
    fail(`${label} needs ${rows} rows; sheets may have at most ${MAX_COLUMNS} rows (max ${MAX_COLUMNS * MAX_COLUMNS} frames).`)
  }

  const file = path.resolve(root, def.file)
  referenced.add(file)
  if (!existsSync(file)) {
    fail(`${label}: file not found: ${def.file}`)
    return
  }
  if (seenFiles.has(file)) {
    fail(`${label} reuses ${def.file} (already used by "${seenFiles.get(file)}"); use one sheet per animation.`)
    return
  }
  seenFiles.set(file, name)

  let meta
  try {
    meta = await sharp(file).metadata()
  } catch (error) {
    fail(`${label}: cannot read ${def.file} as an image (${error.message}).`)
    return
  }
  if (meta.format !== 'png') fail(`${label}: ${def.file} must be a PNG (found ${meta.format}).`)
  if (meta.channels !== 4 || !meta.hasAlpha) {
    fail(`${label}: ${def.file} must be RGBA with a real alpha channel (channels=${meta.channels}).`)
  }
  if (meta.depth !== 'uchar') {
    fail(`${label}: ${def.file} must be 8-bit per channel (found ${meta.depth}).`)
  }
  if (meta.space !== 'srgb') {
    fail(`${label}: ${def.file} must be sRGB (found ${meta.space}).`)
  }

  const width = meta.width ?? 0
  const height = meta.height ?? 0
  const expectedCols = def.columns
  const expectedRows = Math.ceil(def.frames / def.columns)
  if (width % CELL !== 0 || height % CELL !== 0) {
    fail(`${label}: ${def.file} is ${width}x${height}; both sides must be multiples of ${CELL}.`)
  }
  if (width > MAX_SIDE || height > MAX_SIDE) {
    fail(`${label}: ${def.file} is ${width}x${height}; max side is ${MAX_SIDE}.`)
  }
  if (width !== expectedCols * CELL || height !== expectedRows * CELL) {
    fail(
      `${label}: ${def.file} is ${width}x${height}; expected ${expectedCols * CELL}x${expectedRows * CELL} ` +
        `(${def.frames} frames, ${def.columns} columns).`
    )
  }
  if (errors.length > 0 && width > MAX_SIDE + CELL) return

  // Pixel-level checks: padding, body height, non-empty frames.
  let raw
  try {
    raw = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  } catch (error) {
    fail(`${label}: cannot read pixels from ${def.file} (${error.message}).`)
    return
  }
  const { data, info } = raw
  const sheetCols = Math.floor(info.width / CELL)
  const sheetRows = Math.floor(info.height / CELL)
  const cells = sheetCols * sheetRows
  if (cells < def.frames) {
    fail(`${label}: sheet has ${cells} cells but ${def.frames} frames are declared.`)
    return
  }

  const heights = []
  const empties = []
  for (let index = 0; index < def.frames; index++) {
    const cellX = (index % sheetCols) * CELL
    const cellY = Math.floor(index / sheetCols) * CELL
    let minX = CELL
    let minY = CELL
    let maxX = -1
    let maxY = -1
    let opaque = 0
    for (let y = 0; y < CELL; y++) {
      const row = ((cellY + y) * info.width + cellX) * 4
      for (let x = 0; x < CELL; x++) {
        const alpha = data[row + x * 4 + 3]
        if (alpha > ALPHA_THRESHOLD) {
          opaque++
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    const frameNo = index + 1
    if (opaque === 0) {
      empties.push(frameNo)
      continue
    }
    const padLeft = minX
    const padRight = CELL - 1 - maxX
    const padTop = minY
    const padBottom = CELL - 1 - maxY
    const bodyHeight = maxY - minY + 1
    heights.push(bodyHeight)
    if (Math.min(padLeft, padRight, padTop, padBottom) < MIN_PADDING) {
      fail(
        `${label} frame ${frameNo}: only ${Math.min(padLeft, padRight, padTop, padBottom)} px transparent padding ` +
          `(need >= ${MIN_PADDING} px on every side; left ${padLeft}, right ${padRight}, top ${padTop}, bottom ${padBottom}).`
      )
    }
    if (bodyHeight < MIN_ART_HEIGHT) {
      fail(`${label} frame ${frameNo}: character is only ${bodyHeight} px tall; that looks like a stray mark, not a frame.`)
    }
  }
  if (empties.length > 0) {
    fail(`${label}: empty frame(s) ${empties.join(', ')}. Every cell up to "frames" must contain a drawing.`)
  }
  // Any cells beyond the declared frame count must stay empty.
  for (let index = def.frames; index < cells; index++) {
    const cellX = (index % sheetCols) * CELL
    const cellY = Math.floor(index / sheetCols) * CELL
    let opaque = 0
    for (let y = 0; y < CELL && opaque === 0; y++) {
      const row = ((cellY + y) * info.width + cellX) * 4
      for (let x = 0; x < CELL; x++) {
        if (data[row + x * 4 + 3] > ALPHA_THRESHOLD) {
          opaque++
          break
        }
      }
    }
    if (opaque > 0) {
      warn(`${label}: unused trailing cell ${index + 1} is not empty; leave cells past "frames" transparent.`)
    }
  }

  totalFrames += def.frames
  const minH = Math.min(...heights)
  const maxH = Math.max(...heights)
  medianHeight.set(name, median(heights))
  console.log(
    `  ${name.padEnd(11)} ${String(def.frames).padStart(2)}f  ${String(def.columns)}x${Math.ceil(def.frames / def.columns)}  ` +
      `${width}x${height}  height ${minH === maxH ? minH : `${minH}-${maxH}`}px  ${def.fps} fps${def.loop ? '' : '  once'}`
  )
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

console.log(`Pet pack: ${root}`)
console.log(`Manifest: ${manifest.id ?? '?'} — ${manifest.name ?? '?'} (v${manifest.version ?? '?'})${manifest.placeholder ? ' [placeholder art]' : ''}`)
console.log('')
console.log('Animation sheet checks:')

if (animations && typeof animations === 'object') {
  for (const [name, def] of Object.entries(animations)) {
    await inspectSheet(name, def)
  }
}

// Character height at rest and scale consistency between animations.
const idleHeight = medianHeight.get('idle')
if (idleHeight !== undefined) {
  console.log('')
  console.log(`Resting height (idle): ${Math.round(idleHeight)} px`)
  if (idleHeight < IDLE_MIN_HEIGHT || idleHeight > IDLE_MAX_HEIGHT) {
    fail(
      `idle frames are ${Math.round(idleHeight)} px tall on average; keep the resting character between ${IDLE_MIN_HEIGHT} and ${IDLE_MAX_HEIGHT} px (aim for ${IDLE_TARGET_MIN}-${IDLE_TARGET_MAX}).`
    )
  } else if (idleHeight < IDLE_TARGET_MIN || idleHeight > IDLE_TARGET_MAX) {
    warn(
      `idle frames average ${Math.round(idleHeight)} px tall; the prompt's sweet spot is ${IDLE_TARGET_MIN}-${IDLE_TARGET_MAX} px.`
    )
  }
  for (const [name, value] of medianHeight) {
    // spawn and land are squash/impact poses that intentionally change height.
    if (name === 'idle' || name === 'spawn' || name === 'land') continue
    const ratio = value / idleHeight
    if (ratio < 1 - SCALE_TOLERANCE || ratio > 1 + SCALE_TOLERANCE) {
      fail(
        `animations.${name} averages ${Math.round(value)} px tall versus idle's ${Math.round(idleHeight)} px ` +
          `(${Math.round(ratio * 100)}%); keep the character at a consistent scale across animations.`
      )
    }
  }
}

// Unreferenced PNGs in the pack folder are probably leftovers.
const spritesDir = path.join(root, 'sprites')
if (existsSync(spritesDir) && statSync(spritesDir).isDirectory()) {
  for (const entry of readdirSync(spritesDir)) {
    if (!entry.toLowerCase().endsWith('.png')) continue
    const file = path.resolve(spritesDir, entry)
    if (!referenced.has(file)) warn(`sprites/${entry} is not referenced by pet.json.`)
  }
}

// ---- Report ----------------------------------------------------------------

console.log('')
if (warnings.length > 0) {
  for (const message of warnings) console.log(`WARN   ${message}`)
  console.log('')
}
if (errors.length > 0) {
  for (const message of errors) console.log(`ERROR  ${message}`)
  console.log('')
  console.log(`FAILED with ${errors.length} error${errors.length === 1 ? '' : 's'}. Fix them and run again.`)
  process.exit(1)
}
console.log(`OK — ${animNames.length} animation${animNames.length === 1 ? '' : 's'}, ${totalFrames} frames, contract v1 satisfied${warnings.length ? ` (${warnings.length} warning${warnings.length === 1 ? '' : 's'})` : ''}.`)
