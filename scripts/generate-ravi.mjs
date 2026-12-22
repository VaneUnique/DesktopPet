#!/usr/bin/env node
// Generates the "Ravi" pet pack (chibi anime Ravi) and a large portrait PNG.
// All art is original SVG cel art assembled in scripts/ravi/.
// Run: npm run assets:ravi

import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ALL_ANIMATIONS } from './placeholder/animations.mjs'
import { ravi, frameSvg } from './ravi/character.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACK_DIR = path.join(ROOT, 'pets', 'ravi')
const SPRITES_DIR = path.join(PACK_DIR, 'sprites')
const CELL = 256
const ANCHOR_X = 128
const ANCHOR_Y = 224

async function renderSheet(animation) {
  const frameCount = animation.frames.length
  const cols = animation.columns
  const rows = Math.ceil(frameCount / cols)

  const frameBuffers = await Promise.all(
    animation.frames.map((opts) => sharp(Buffer.from(frameSvg(ravi(opts)))).png().toBuffer())
  )

  return sharp({
    create: {
      width: cols * CELL,
      height: rows * CELL,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite(
      frameBuffers.map((input, i) => ({
        input,
        left: (i % cols) * CELL,
        top: Math.floor(i / cols) * CELL
      }))
    )
    .png()
    .toBuffer()
}

function portraitSvg() {
  const size = 2048
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256">
    <g transform="translate(128 224) scale(0.92 0.94) translate(-128 -224)">
      ${ravi({ eyes: 'open', mouth: 'grin' })}
    </g>
  </svg>`
}

// Bold, simple head badge so it stays readable at 16 px in the notification area.
function traySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="15" fill="#d8ff4f" stroke="#1b1025" stroke-width="5"/>
    <circle cx="11" cy="55" r="15" fill="#b6e437"/>
    <ellipse cx="17" cy="40" rx="4" ry="6" fill="#c68a5c" stroke="#241726" stroke-width="2.8"/>
    <ellipse cx="47" cy="40" rx="4" ry="6" fill="#c68a5c" stroke="#241726" stroke-width="2.8"/>
    <path d="M32 19 C43 19 49 27 49 37 C49 46 42 52 32 53 C22 52 15 46 15 37 C15 27 21 19 32 19 Z" fill="#c68a5c" stroke="#241726" stroke-width="3.6"/>
    <path d="M14 36 C12 24 21 15 32 15 C43 15 52 24 50 36 C47 34 46 31 45 27 C43 31 39 32 37 28 C35 32 31 32 29 28 C27 32 23 31 21 27 C19 30 16 33 14 36 Z" fill="#221a26" stroke="#241726" stroke-width="3"/>
    <ellipse cx="25" cy="38" rx="4.6" ry="6" fill="#fff6ea" stroke="#241726" stroke-width="2.2"/>
    <ellipse cx="39" cy="38" rx="4.6" ry="6" fill="#fff6ea" stroke="#241726" stroke-width="2.2"/>
    <ellipse cx="25" cy="38.5" rx="3.5" ry="4.8" fill="#4a2c1e"/>
    <ellipse cx="39" cy="38.5" rx="3.5" ry="4.8" fill="#4a2c1e"/>
    <circle cx="26.4" cy="36.6" r="1.4" fill="#fff6ea"/>
    <circle cx="40.4" cy="36.6" r="1.4" fill="#fff6ea"/>
    <path d="M26 47 Q32 52 38 47" fill="none" stroke="#241726" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`
}

async function main() {
  await mkdir(SPRITES_DIR, { recursive: true })

  const manifest = {
    id: 'ravi',
    name: 'Ravi',
    version: 1,
    placeholder: false,
    frame: {
      width: CELL,
      height: CELL,
      anchorX: ANCHOR_X,
      anchorY: ANCHOR_Y,
      defaultScale: 0.72,
      minScale: 0.5,
      maxScale: 1.6
    },
    // Coordinates are in fitted cell space (see FRAME_FIT in ravi/character.mjs).
    bodyBounds: { x: 64, y: 36, w: 128, h: 190 },
    hitAreas: {
      head: { x: 82, y: 44, w: 92, h: 92 },
      body: { x: 68, y: 140, w: 120, h: 84 }
    },
    animations: {}
  }

  let totalFrames = 0
  for (const animation of ALL_ANIMATIONS) {
    const sheet = await renderSheet(animation)
    await writeFile(path.join(SPRITES_DIR, `${animation.name}.png`), sheet)
    manifest.animations[animation.name] = {
      file: `sprites/${animation.name}.png`,
      frames: animation.frames.length,
      columns: animation.columns,
      fps: animation.fps,
      loop: animation.loop
    }
    totalFrames += animation.frames.length
    console.log(
      `  ${animation.name.padEnd(11)} ${String(animation.frames.length).padStart(2)} frames  ` +
        `(${animation.columns}x${Math.ceil(animation.frames.length / animation.columns)} cells)`
    )
  }

  await writeFile(path.join(PACK_DIR, 'pet.json'), JSON.stringify(manifest, null, 2) + '\n')

  // Portrait: render big, trim the transparent margin, then cap the long side at 1024.
  const rendered = await sharp(Buffer.from(portraitSvg())).png().toBuffer()
  const { data, info } = await sharp(rendered).trim().toBuffer({ resolveWithObject: true })
  const scale = 1024 / Math.max(info.width, info.height)
  const portrait = await sharp(data)
    .resize(Math.round(info.width * scale), Math.round(info.height * scale))
    .png()
    .toBuffer()
  await writeFile(path.join(PACK_DIR, 'portrait.png'), portrait)

  // Tray badge for when Ravi is the active pet.
  const traySource = Buffer.from(traySvg())
  await writeFile(
    path.join(ROOT, 'resources', 'tray-ravi.png'),
    await sharp(traySource).resize(16, 16).png().toBuffer()
  )
  await writeFile(
    path.join(ROOT, 'resources', 'tray-ravi@2x.png'),
    await sharp(traySource).resize(32, 32).png().toBuffer()
  )

  console.log(`\nWrote ${ALL_ANIMATIONS.length} sheets (${totalFrames} frames) to pets/ravi`)
  console.log(`Wrote pets/ravi/portrait.png (${Math.round(info.width * scale)}x${Math.round(info.height * scale)})`)
  console.log('Wrote resources/tray-ravi.png and resources/tray-ravi@2x.png')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
