// Assembles chibi anime Ravi's SVG frames from higher-level pose options.
// The pose/timing data is shared with Grib (scripts/placeholder/animations.mjs);
// this file only decides how Ravi is drawn for each option.

import {
  R,
  r,
  eye,
  brow,
  mouth,
  nose,
  blush,
  ear,
  arm,
  leg,
  shoe,
  hairFront,
  hairSide,
  hairBack,
  cookie
} from './drawing.mjs'

const HEAD_FRONT =
  'M128 38 C160 38 180 60 180 90 C180 118 160 140 128 142 C96 140 76 118 76 90 C76 60 96 38 128 38 Z'
const HEAD_SIDE =
  'M106 40 C136 40 158 56 164 84 C168 104 162 124 148 133 C136 141 120 138 110 128 C94 115 86 94 88 74 C90 58 96 44 106 40 Z'

// The animations were authored for a wide-armed gremlin. Pull hand targets in
// toward the body so they read as chibi human arms instead of a T-pose.
const HAND_SQUEEZE = 0.7
const remapHand = ([x, y]) => [128 + (x - 128) * HAND_SQUEEZE, y]

function defaults(view) {
  if (view === 'side') {
    return {
      shoulders: { left: [134, 152], right: [142, 152] },
      hands: { left: [112, 192], right: [164, 192] },
      feet: { left: { x: 120, y: 217.5 }, right: { x: 146, y: 217.5 } }
    }
  }
  if (view === 'back') {
    return {
      shoulders: { left: [100, 150], right: [156, 150] },
      hands: { left: [74, 192], right: [182, 192] },
      feet: { left: { x: 107, y: 217.5 }, right: { x: 149, y: 217.5 } }
    }
  }
  return {
    shoulders: { left: [98, 150], right: [158, 150] },
    hands: { left: [72, 192], right: [184, 192] },
    feet: { left: { x: 107, y: 217.5 }, right: { x: 149, y: 217.5 } }
  }
}

function headFront(o) {
  const eyes = o.eyes ?? 'open'
  const look = o.look ?? {}
  return `
    ${ear({ x: 78, y: 112, side: -1 })}
    ${ear({ x: 178, y: 112, side: 1 })}
    <path d="${HEAD_FRONT}" fill="${R.skin}" stroke="${R.ink}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M104 128 Q128 142 152 128 Q140 138 128 139 Q116 138 104 128 Z" fill="${R.skinShade}" opacity="0.45"/>
    ${brow({ cx: 106, cy: 95, rx: 10, lift: eyes === 'happy' ? 2 : 0, angle: 1.5 })}
    ${brow({ cx: 150, cy: 94, rx: 10, lift: eyes === 'happy' ? 2 : 0, angle: -1.5 })}
    ${eye({ cx: 108, cy: 111, rx: 11, ry: 14, state: eyes, lookX: look.x ?? 0, lookY: look.y ?? 0 })}
    ${eye({ cx: 148, cy: 110, rx: 11, ry: 14, state: eyes, lookX: look.x ?? 0, lookY: look.y ?? 0 })}
    ${nose({ x: 128, y: 122 })}
    ${blush({ cx: 90, cy: 124, rx: 9, ry: 4.5, amount: o.blush ?? 1 })}
    ${blush({ cx: 166, cy: 124, rx: 9, ry: 4.5, amount: o.blush ?? 1 })}
    ${mouth({ type: o.mouth ?? 'grin', cx: 128, cy: 132, scale: 0.72 })}
    ${hairFront()}
  `
}

function headSide(o) {
  const eyes = o.eyes ?? 'open'
  return `
    ${ear({ x: 128, y: 112, side: 1 })}
    <path d="${HEAD_SIDE}" fill="${R.skin}" stroke="${R.ink}" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M114 128 Q136 138 152 128 Q140 138 128 137 Q120 135 114 128 Z" fill="${R.skinShade}" opacity="0.45"/>
    ${brow({ cx: 147, cy: 94, rx: 9, lift: eyes === 'happy' ? 2 : 0, angle: 1 })}
    ${eye({ cx: 146, cy: 108, rx: 8, ry: 13, state: eyes })}
    ${nose({ x: 167, y: 118, side: true })}
    ${blush({ cx: 133, cy: 122, rx: 7, ry: 4, amount: o.blush ?? 1 })}
    ${mouth({ type: o.mouth ?? 'smile', cx: 150, cy: 130, scale: 0.55 })}
    ${hairSide()}
  `
}

function headBack() {
  return `
    ${ear({ x: 78, y: 112, side: -1 })}
    ${ear({ x: 178, y: 112, side: 1 })}
    <path d="${HEAD_FRONT}" fill="${R.skin}" stroke="${R.ink}" stroke-width="5.5" stroke-linejoin="round"/>
    ${hairBack()}
  `
}

function torsoFront(o) {
  const blush = o.blush ?? 1
  void blush
  return `
    <path d="M116 136 L116 148 Q128 154 140 148 L140 136 Z" fill="${R.skin}"/>
    <path d="M116 140 Q128 148 140 140 L140 136 L116 136 Z" fill="${R.skinShade}" opacity="0.5"/>
    <!-- jacket -->
    <path d="M106 142
      C98 144 94 154 92 164
      L90 184
      C90 194 96 199 104 199
      L152 199
      C160 199 166 194 166 184
      L164 164
      C162 154 158 144 150 142
      Z" fill="${R.mint}" stroke="${R.ink}" stroke-width="5" stroke-linejoin="round"/>
    <!-- open front + tee -->
    <path d="M117 146 L139 146 L141 198 L115 198 Z" fill="${R.tee}"/>
    <path d="M119 147 Q128 155 137 147" fill="none" stroke="${R.teeLight}" stroke-width="3" stroke-linecap="round"/>
    <path d="M124 170 l2.5 5 5.5 .8 -4 3.9 .9 5.5 -4.9 -2.6 -4.9 2.6 .9 -5.5 -4 -3.9 5.5 -.8 Z" fill="${R.lime}"/>
    <!-- lapels -->
    <path d="M117 146 L106 151 L110 170 L118 160 Z" fill="${R.mintLight}" stroke="${R.ink}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M139 146 L150 151 L146 170 L138 160 Z" fill="${R.mintLight}" stroke="${R.ink}" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- hem band + pockets -->
    <path d="M93 189 L163 189 L163 195 Q163 199 158 199 L98 199 Q93 199 93 195 Z" fill="${R.mintShade}" opacity="0.9"/>
    <path d="M100 178 Q104 182 108 178" fill="none" stroke="${R.mintShade}" stroke-width="3" stroke-linecap="round"/>
    <path d="M148 178 Q152 182 156 178" fill="none" stroke="${R.mintShade}" stroke-width="3" stroke-linecap="round"/>
  `
}

function torsoSide() {
  return `
    <path d="M120 136 L120 148 Q130 152 138 146 L136 136 Z" fill="${R.skin}"/>
    <path d="M116 142
      C108 144 104 156 102 166
      L100 186
      C100 196 106 200 114 200
      L140 200
      C148 200 152 194 152 186
      L150 166
      C148 154 144 144 136 142
      Z" fill="${R.mint}" stroke="${R.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M134 146 L146 152 L142 172 L132 162 Z" fill="${R.mintLight}" stroke="${R.ink}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M104 190 L150 190 L150 195 Q150 200 144 200 L110 200 Q104 200 104 195 Z" fill="${R.mintShade}" opacity="0.9"/>
    <path d="M118 158 L118 194" stroke="${R.tee}" stroke-width="10" stroke-linecap="round"/>
    <path d="M118 160 L118 192" stroke="${R.teeLight}" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
  `
}

function torsoBack() {
  return `
    <path d="M116 136 L116 148 Q128 152 140 148 L140 136 Z" fill="${R.skin}"/>
    <path d="M116 140 Q128 146 140 140 L140 136 L116 136 Z" fill="${R.skinShade}" opacity="0.5"/>
    <path d="M106 142
      C98 144 94 154 92 164
      L90 184
      C90 194 96 199 104 199
      L152 199
      C160 199 166 194 166 184
      L164 164
      C162 154 158 144 150 142
      Z" fill="${R.mint}" stroke="${R.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M128 148 L128 197" stroke="${R.mintShade}" stroke-width="3" stroke-linecap="round"/>
    <path d="M112 148 Q128 158 144 148" fill="none" stroke="${R.mintShade}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M93 189 L163 189 L163 195 Q163 199 158 199 L98 199 Q93 199 93 195 Z" fill="${R.mintShade}" opacity="0.9"/>
  `
}

export function ravi(o = {}) {
  const view = o.view ?? 'front'
  const d = defaults(view)
  const pose = o.pose ?? {}
  const hop = pose.hop ?? 0
  const dx = pose.dx ?? 0
  const dy = pose.dy ?? 0
  const tilt = pose.tilt ?? 0
  const sx = pose.sx ?? 1
  const sy = pose.sy ?? 1
  const parts = []

  // Legs and shoes sit behind the torso.
  const fl = { ...d.feet.left, ...(o.feet?.left ?? {}) }
  const fr = { ...d.feet.right, ...(o.feet?.right ?? {}) }
  const hipL = [114, 194]
  const hipR = [142, 194]
  parts.push(leg(hipL, [fl.x, fl.y - 5], { shade: true }))
  parts.push(shoe(fl.x, fl.y, { view, flip: view === 'side' ? 1 : 1 }))
  parts.push(leg(hipR, [fr.x, fr.y - 5]))
  parts.push(shoe(fr.x, fr.y, { view, flip: view === 'side' ? 1 : 1 }))

  // Torso.
  if (view === 'side') parts.push(torsoSide())
  else if (view === 'back') parts.push(torsoBack())
  else parts.push(torsoFront(o))

  // Head.
  if (view === 'side') parts.push(headSide(o))
  else if (view === 'back') parts.push(headBack())
  else parts.push(headFront(o))

  // Snack, then arms so hands sit in front of it.
  if (o.cookie) parts.push(cookie(o.cookie))

  const hl = remapHand(o.hands?.left ?? d.hands.left)
  const hr = remapHand(o.hands?.right ?? d.hands.right)
  if (view === 'side') {
    // Only the near arm is visible in profile; use whichever hand is in front.
    parts.push(arm(d.shoulders.right, hr[0] >= hl[0] ? hr : hl, { shade: true }))
  } else {
    parts.push(arm(d.shoulders.left, hl, { shade: view === 'back' }))
    parts.push(arm(d.shoulders.right, hr))
  }

  const poseTransform = `translate(${r(dx)} ${r(dy + hop)}) rotate(${r(tilt)} 128 224) translate(128 224) scale(${r(sx)} ${r(sy)}) translate(-128 -224)`
  return `<g transform="${poseTransform}">${parts.join('')}</g>`
}

// Sprite cells need a 24 px clear margin. The raw figure is fitted around the
// feet anchor so the anchor stays exact and every pose stays inside the cell.
export const FRAME_FIT = { x: 0.92, y: 0.94 }

export function frameSvg(inner) {
  const { x, y } = FRAME_FIT
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<g transform="translate(128 224) scale(${x} ${y}) translate(-128 -224)">${inner}</g>` +
    `</svg>`
  )
}
