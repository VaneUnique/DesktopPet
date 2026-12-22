// Generates the built-in final pet pack ("Grib") and the app/tray icons.
// All art here is original SVG cel art drawn from shapes in the Ravi palette;
// this script is the source of the shipped sheets in pets/grib/sprites and
// nothing in it is needed at runtime.
// Run: npm run assets

import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ALL_ANIMATIONS } from './placeholder/animations.mjs'
import { gremlin, frameSvg } from './placeholder/character.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PACK_DIR = path.join(ROOT, 'pets', 'grib')
const SPRITES_DIR = path.join(PACK_DIR, 'sprites')
const BUILD_DIR = path.join(ROOT, 'build')
const RESOURCES_DIR = path.join(ROOT, 'resources')
const CELL = 256
const ANCHOR_X = 128
const ANCHOR_Y = 224

async function renderSheet(animation) {
  const frameCount = animation.frames.length
  const cols = animation.columns
  const rows = Math.ceil(frameCount / cols)
  if (frameCount > cols * rows) throw new Error(`${animation.name}: too many frames for grid`)

  const frameBuffers = await Promise.all(
    animation.frames.map((opts) =>
      sharp(Buffer.from(frameSvg(gremlin(opts)))).png().toBuffer()
    )
  )

  const sheet = await sharp({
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

  return sheet
}

function iconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <defs>
      <clipPath id="badge"><rect x="16" y="16" width="224" height="224" rx="54"/></clipPath>
    </defs>
    <rect x="6" y="6" width="244" height="244" rx="62" fill="#1b1025"/>
    <rect x="16" y="16" width="224" height="224" rx="54" fill="#d8ff4f"/>
    <g clip-path="url(#badge)">
      <circle cx="54" cy="216" r="76" fill="#b6e437"/>
      <circle cx="214" cy="38" r="48" fill="#f4e6c5" opacity="0.55"/>
      <g transform="translate(-64 -52) scale(1.5)">${gremlin({ eyes: 'open', mouth: 'grin' })}</g>
    </g>
    <rect x="16" y="16" width="224" height="224" rx="54" fill="none" stroke="#1b1025" stroke-width="8"/>
  </svg>`
}

// The tray icon is drawn separately from the app icon: at 16 px it needs a bold,
// simple silhouette (lime badge + gremlin face) to stay readable on the taskbar.
function traySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <rect x="2" y="2" width="60" height="60" rx="15" fill="#d8ff4f" stroke="#1b1025" stroke-width="5"/>
    <circle cx="11" cy="55" r="15" fill="#b6e437"/>
    <path d="M15 52 C13 31 23 19 32 19 C41 19 51 31 49 52 Z" fill="#4b2e63" stroke="#1b1025" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M21 23 L15 9 L28 16 Z" fill="#fff1d2" stroke="#1b1025" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M43 23 L49 9 L36 16 Z" fill="#fff1d2" stroke="#1b1025" stroke-width="4.5" stroke-linejoin="round"/>
    <ellipse cx="26" cy="34" rx="4" ry="6.4" fill="#d8ff4f" stroke="#1b1025" stroke-width="2.6"/>
    <ellipse cx="38" cy="34" rx="4" ry="6.4" fill="#d8ff4f" stroke="#1b1025" stroke-width="2.6"/>
    <circle cx="27" cy="35" r="1.6" fill="#1b1025"/>
    <circle cx="39" cy="35" r="1.6" fill="#1b1025"/>
    <path d="M25 45 Q32 51 39 45" fill="none" stroke="#1b1025" stroke-width="3.4" stroke-linecap="round"/>
  </svg>`
}

async function writeIcons() {
  await mkdir(BUILD_DIR, { recursive: true })
  await mkdir(RESOURCES_DIR, { recursive: true })

  const iconPng = await sharp(Buffer.from(iconSvg())).resize(256, 256).png().toBuffer()
  await writeFile(path.join(BUILD_DIR, 'icon.png'), iconPng)

  const tmp = path.join(tmpdir(), `grib-icons-${Date.now()}`)
  await mkdir(tmp, { recursive: true })
  const icoInputs = []
  for (const size of [16, 24, 32, 48, 64, 128, 256]) {
    const file = path.join(tmp, `icon-${size}.png`)
    await sharp(Buffer.from(iconSvg())).resize(size, size).png().toFile(file)
    icoInputs.push(file)
  }
  const ico = await pngToIco(icoInputs)
  await writeFile(path.join(BUILD_DIR, 'icon.ico'), ico)
  await rm(tmp, { recursive: true, force: true })

  // Windows tray icons: 16x16 with an @2x companion for high-DPI displays.
  const traySource = Buffer.from(traySvg())
  await writeFile(
    path.join(RESOURCES_DIR, 'tray.png'),
    await sharp(traySource).resize(16, 16).png().toBuffer()
  )
  await writeFile(
    path.join(RESOURCES_DIR, 'tray@2x.png'),
    await sharp(traySource).resize(32, 32).png().toBuffer()
  )
}

async function main() {
  await mkdir(SPRITES_DIR, { recursive: true })

  const manifest = {
    id: 'grib',
    name: 'Grib',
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
    // Coordinates are in fitted cell space (see FRAME_FIT in placeholder/character.mjs).
    bodyBounds: { x: 40, y: 20, w: 176, h: 204 },
    hitAreas: {
      head: { x: 88, y: 49, w: 80, h: 84 },
      cheek_left: { x: 82, y: 133, w: 35, h: 42 },
      cheek_right: { x: 139, y: 133, w: 35, h: 42 },
      body: { x: 66, y: 118, w: 123, h: 106 }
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
        `(${animation.columns}x${Math.ceil(animation.frames.length / animation.columns)} cells, ` +
        `${animation.columns * CELL}x${Math.ceil(animation.frames.length / animation.columns) * CELL}px)`
    )
  }

  await writeFile(path.join(PACK_DIR, 'pet.json'), JSON.stringify(manifest, null, 2) + '\n')
  await writeIcons()
  console.log(`\nWrote ${ALL_ANIMATIONS.length} sheets (${totalFrames} frames) to pets/grib`)
  console.log('Wrote build/icon.png, build/icon.ico and resources/tray.png')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
