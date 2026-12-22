#!/usr/bin/env node
// Generates the "Ravioli" pet pack (normal-proportioned flat illustration) and a
// large portrait PNG. All art is original SVG drawn in scripts/ravioli/.
// Run: npm run assets:ravioli

import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ALL_ANIMATIONS } from './placeholder/animations.mjs'
import { ravioli, frameSvg } from './ravioli/character.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACK_DIR = path.join(ROOT, 'pets', 'ravioli')
const SPRITES_DIR = path.join(PACK_DIR, 'sprites')
const CELL = 256
const ANCHOR_X = 128
const ANCHOR_Y = 224

async function renderSheet(animation) {
  const frameCount = animation.frames.length
  const cols = animation.columns
  const rows = Math.ceil(frameCount / cols)

  const frameBuffers = await Promise.all(
    animation.frames.map((opts) => sharp(Buffer.from(frameSvg(ravioli(opts)))).png().toBuffer())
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
    <g transform="translate(128 224) scale(0.94 0.94) translate(-128 -224)">
      ${ravioli({ eyes: 'open', mouth: 'smile' })}
    </g>
  </svg>`
}

// Head badge for the notification area; bold shapes so it reads at 16 px.
function traySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="15" fill="#d8ff4f" stroke="#1b1025" stroke-width="5"/>
    <circle cx="11" cy="55" r="15" fill="#b6e437"/>
    <ellipse cx="18" cy="37" rx="4" ry="5.5" fill="#b57a52" stroke="#2a1c22" stroke-width="2.4"/>
    <ellipse cx="46" cy="37" rx="4" ry="5.5" fill="#b57a52" stroke="#2a1c22" stroke-width="2.4"/>
    <path d="M32 16 C42 16 49 23 49 33 C49 42 42 49 32 50 C22 49 15 42 15 33 C15 23 22 16 32 16 Z" fill="#b57a52" stroke="#2a1c22" stroke-width="2.8"/>
    <path d="M14 34 C12 23 20 14 32 14 C44 14 52 23 50 34 C47 32 46 29 45 26 C43 30 39 31 37 27 C35 31 31 30 29 27 C27 31 23 30 21 26 C19 29 16 31 14 34 Z" fill="#1c1519" stroke="#2a1c22" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M24 33 Q26 30 28.5 33 Q26 35.5 24 33 Z" fill="#f6ede2" stroke="#2a1c22" stroke-width="1.4"/>
    <path d="M35.5 33 Q38 30 40 33 Q38 35.5 35.5 33 Z" fill="#f6ede2" stroke="#2a1c22" stroke-width="1.4"/>
    <circle cx="26.4" cy="33" r="1.4" fill="#4a2a1c"/>
    <circle cx="37.8" cy="33" r="1.4" fill="#4a2a1c"/>
    <path d="M26 43 Q32 47 38 43" fill="none" stroke="#5a2b2b" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`
}

async function main() {
  await mkdir(SPRITES_DIR, { recursive: true })

  const manifest = {
    id: 'ravioli',
    name: 'Ravioli',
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
    // Coordinates are in fitted cell space (see FRAME_FIT in ravioli/character.mjs).
    bodyBounds: { x: 64, y: 30, w: 128, h: 196 },
    hitAreas: {
      head: { x: 88, y: 36, w: 80, h: 60 },
      body: { x: 68, y: 96, w: 120, h: 128 }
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

  // Portrait: render big, trim the transparent margin, cap the long side at 1024.
  const rendered = await sharp(Buffer.from(portraitSvg())).png().toBuffer()
  const { data, info } = await sharp(rendered).trim().toBuffer({ resolveWithObject: true })
  const scale = 1024 / Math.max(info.width, info.height)
  const portrait = await sharp(data)
    .resize(Math.round(info.width * scale), Math.round(info.height * scale))
    .png()
    .toBuffer()
  await writeFile(path.join(PACK_DIR, 'portrait.png'), portrait)

  const traySource = Buffer.from(traySvg())
  await writeFile(
    path.join(ROOT, 'resources', 'tray-ravioli.png'),
    await sharp(traySource).resize(16, 16).png().toBuffer()
  )
  await writeFile(
    path.join(ROOT, 'resources', 'tray-ravioli@2x.png'),
    await sharp(traySource).resize(32, 32).png().toBuffer()
  )

  console.log(`\nWrote ${ALL_ANIMATIONS.length} sheets (${totalFrames} frames) to pets/ravioli`)
  console.log(`Wrote pets/ravioli/portrait.png (${Math.round(info.width * scale)}x${Math.round(info.height * scale)})`)
  console.log('Wrote resources/tray-ravioli.png and resources/tray-ravioli@2x.png')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
