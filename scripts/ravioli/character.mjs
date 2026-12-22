// Assembles "Ravioli" - a normal-proportioned, semi-realistic flat illustration.
// Clothes follow the mint open jacket over a black tee; the face is drawn from the
// close-up reference. The pose/timing data is shared with the other pets.

import {
  V,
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
  'M128 38 C143 38 152 49 152 63 C152 77 143 87 128 88 C113 87 104 77 104 63 C104 49 113 38 128 38 Z'
const HEAD_SIDE =
  'M112 38 C132 36 148 48 152 63 C154 73 150 83 141 87 C133 90 123 87 116 81 C105 71 100 57 103 47 C105 42 108 39 112 38 Z'

// Map the chibi-authored gesture space onto a normal adult figure: hands near the
// old mouth stay near the face, hands at the old hip line hang by the thighs.
const HAND_Y_ANCHORS = [
  [30, 20],
  [60, 33],
  [95, 45],
  [126, 62],
  [155, 82],
  [164, 96],
  [180, 140],
  [190, 169],
  [198, 180],
  [217, 212]
]

function mapHandY(y) {
  if (y <= HAND_Y_ANCHORS[0][0]) return HAND_Y_ANCHORS[0][1]
  for (let i = 1; i < HAND_Y_ANCHORS.length; i++) {
    const [y0, m0] = HAND_Y_ANCHORS[i - 1]
    const [y1, m1] = HAND_Y_ANCHORS[i]
    if (y <= y1) return m0 + ((y - y0) / (y1 - y0)) * (m1 - m0)
  }
  return HAND_Y_ANCHORS[HAND_Y_ANCHORS.length - 1][1]
}

const remapHand = ([x, y]) => [128 + (x - 128) * 0.55, mapHandY(y)]

function defaults(view) {
  if (view === 'side') {
    return {
      shoulders: { left: [126, 103], right: [134, 103] },
      hands: { left: [108, 190], right: [160, 190] },
      feet: { left: { x: 120, y: 217.5 }, right: { x: 146, y: 217.5 } }
    }
  }
  if (view === 'back') {
    return {
      shoulders: { left: [102, 101], right: [154, 101] },
      hands: { left: [86, 190], right: [170, 190] },
      feet: { left: { x: 107, y: 217.5 }, right: { x: 149, y: 217.5 } }
    }
  }
  return {
    shoulders: { left: [100, 101], right: [156, 101] },
    hands: { left: [84, 190], right: [172, 190] },
    feet: { left: { x: 107, y: 217.5 }, right: { x: 149, y: 217.5 } }
  }
}

function headFront(o) {
  const eyes = o.eyes ?? 'open'
  const look = o.look ?? {}
  return `
    ${ear({ x: 103, y: 64, side: -1 })}
    ${ear({ x: 153, y: 64, side: 1 })}
    <path d="${HEAD_FRONT}" fill="${V.skin}" stroke="${V.ink}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M139 47 C148 53 151 63 148 72 C145 80 138 86 128 88 C138 81 143 72 143 62 Z" fill="${V.skinShade}" opacity="0.22"/>
    <path d="M112 78 Q128 92 144 78 Q137 88 128 89 Q119 88 112 78 Z" fill="${V.skinShade}" opacity="0.3"/>
    ${brow({ cx: 117, cy: 53, rx: 7, lift: eyes === 'happy' ? 1.5 : 0, angle: 1 })}
    ${brow({ cx: 139, cy: 53, rx: 7, lift: eyes === 'happy' ? 1.5 : 0, angle: -1 })}
    ${eye({ cx: 117, cy: 63, rx: 6.5, ry: 3.6, state: eyes, lookX: look.x ?? 0, lookY: look.y ?? 0 })}
    ${eye({ cx: 139, cy: 63, rx: 6.5, ry: 3.6, state: eyes, lookX: look.x ?? 0, lookY: look.y ?? 0 })}
    ${nose({ x: 128, y: 69 })}
    ${blush({ cx: 110, cy: 71, rx: 6, ry: 2.6, amount: o.blush ?? 1 })}
    ${blush({ cx: 146, cy: 71, rx: 6, ry: 2.6, amount: o.blush ?? 1 })}
    ${mouth({ type: o.mouth ?? 'smile', cx: 128, cy: 78, scale: 0.9 })}
    ${hairFront()}
  `
}

function headSide(o) {
  const eyes = o.eyes ?? 'open'
  return `
    ${ear({ x: 119, y: 64, side: 1 })}
    <path d="${HEAD_SIDE}" fill="${V.skin}" stroke="${V.ink}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M118 80 Q136 89 148 81 Q141 89 131 88 Q123 86 118 80 Z" fill="${V.skinShade}" opacity="0.3"/>
    ${brow({ cx: 139, cy: 53, rx: 6, lift: eyes === 'happy' ? 1.5 : 0, angle: 1 })}
    ${eye({ cx: 139, cy: 63, rx: 5.6, ry: 3.4, state: eyes })}
    ${nose({ x: 151, y: 69, side: true })}
    ${blush({ cx: 130, cy: 72, rx: 5, ry: 2.2, amount: o.blush ?? 1 })}
    ${mouth({ type: o.mouth ?? 'smile', cx: 142, cy: 79, scale: 0.62 })}
    ${hairSide()}
  `
}

function headBack() {
  return `
    ${ear({ x: 103, y: 64, side: -1 })}
    ${ear({ x: 153, y: 64, side: 1 })}
    <path d="${HEAD_FRONT}" fill="${V.skin}" stroke="${V.ink}" stroke-width="2.8" stroke-linejoin="round"/>
    ${hairBack()}
    <path d="M120 86 L120 96 Q128 100 136 96 L136 86 Z" fill="${V.skin}"/>
    <path d="M120 90 Q128 96 136 90 L136 86 L120 86 Z" fill="${V.skinShade}" opacity="0.5"/>
  `
}

function torsoFront() {
  return `
    <path d="M120 82 L120 97 Q128 102 136 97 L136 82 Z" fill="${V.skin}"/>
    <path d="M120 88 Q128 96 136 88 L136 82 L120 82 Z" fill="${V.skinShade}" opacity="0.45"/>
    <path d="M112 93
      C106 93 100 98 97 106
      C93 113 91 122 90 132
      L89 150
      C89 158 94 162 101 162
      L155 162
      C162 162 167 158 167 150
      L166 132
      C165 122 163 113 159 106
      C156 98 150 93 144 93
      Z" fill="${V.mint}" stroke="${V.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M113 95 L143 95 L145 160 L111 160 Z" fill="${V.tee}"/>
    <path d="M115 96 Q128 103 141 96" fill="none" stroke="${V.teeLight}" stroke-width="2" stroke-linecap="round"/>
    <path d="M114 95 L124 101 L120 107 L110 99 Z" fill="${V.mintLight}" stroke="${V.ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M142 95 L132 101 L136 107 L146 99 Z" fill="${V.mintLight}" stroke="${V.ink}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M120 118 Q124 112 128 118 Q132 124 128 126 Q123 128 123 121" fill="none" stroke="${V.white}" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
    <path d="M132 116 l1.6 3.2 3.5 .5 -2.5 2.5 .6 3.5 -3.2 -1.7 -3.2 1.7 .6 -3.5 -2.5 -2.5 3.5 -.5 Z" fill="${V.lime}" opacity="0.9"/>
    <path d="M113 95 L103 99 L107 122 L114 108 Z" fill="${V.mintLight}" stroke="${V.ink}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M143 95 L153 99 L149 122 L142 108 Z" fill="${V.mintLight}" stroke="${V.ink}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M92 154 L164 154 L164 159 Q164 162 160 162 L96 162 Q92 162 92 159 Z" fill="${V.mintShade}"/>
    <path d="M99 138 Q102 141 105 138" fill="none" stroke="${V.mintShade}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M151 138 Q154 141 157 138" fill="none" stroke="${V.mintShade}" stroke-width="1.8" stroke-linecap="round"/>
  `
}

function torsoSide() {
  return `
    <path d="M124 82 L124 97 Q132 100 138 95 L136 82 Z" fill="${V.skin}"/>
    <path d="M118 94
      C112 98 108 108 106 120
      L104 150
      C104 158 109 162 116 162
      L140 162
      C147 162 151 157 151 150
      L150 120
      C148 108 144 98 138 94
      Z" fill="${V.mint}" stroke="${V.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M136 96 L147 100 L144 124 L133 110 Z" fill="${V.mintLight}" stroke="${V.ink}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M106 154 L150 154 L150 159 Q150 162 146 162 L110 162 Q106 162 106 159 Z" fill="${V.mintShade}"/>
    <path d="M120 110 L120 158" stroke="${V.tee}" stroke-width="9" stroke-linecap="round"/>
    <path d="M120 112 L120 156" stroke="${V.teeLight}" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
  `
}

function torsoBack() {
  return `
    <path d="M120 82 L120 97 Q128 101 136 97 L136 82 Z" fill="${V.skin}"/>
    <path d="M120 88 Q128 94 136 88 L136 82 L120 82 Z" fill="${V.skinShade}" opacity="0.45"/>
    <path d="M100 94
      C95 98 92 107 90 118
      L89 150
      C89 158 94 162 101 162
      L155 162
      C162 162 167 158 167 150
      L166 118
      C164 107 161 98 156 94
      Z" fill="${V.mint}" stroke="${V.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M128 100 L128 160" stroke="${V.mintShade}" stroke-width="2" stroke-linecap="round"/>
    <path d="M112 100 Q128 110 144 100" fill="none" stroke="${V.mintShade}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M92 154 L164 154 L164 159 Q164 162 160 162 L96 162 Q92 162 92 159 Z" fill="${V.mintShade}"/>
  `
}

export function ravioli(o = {}) {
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

  const fl = { ...d.feet.left, ...(o.feet?.left ?? {}) }
  const fr = { ...d.feet.right, ...(o.feet?.right ?? {}) }
  parts.push(leg([115, 158], [fl.x, fl.y - 4], { shade: true }))
  parts.push(shoe(fl.x, fl.y, { view }))
  parts.push(leg([141, 158], [fr.x, fr.y - 4]))
  parts.push(shoe(fr.x, fr.y, { view }))

  if (view === 'side') parts.push(torsoSide())
  else if (view === 'back') parts.push(torsoBack())
  else parts.push(torsoFront())

  if (view === 'side') parts.push(headSide(o))
  else if (view === 'back') parts.push(headBack())
  else parts.push(headFront(o))

  // Snack: hold it at mouth height rather than using the chibi chest coordinates.
  let hl = remapHand(o.hands?.left ?? d.hands.left)
  let hr = remapHand(o.hands?.right ?? d.hands.right)
  if (o.cookie) {
    hl = [113, 92]
    hr = [143, 92]
    parts.push(cookie({ x: 128, y: 86, radius: Math.max(4, o.cookie.r * 0.8) }))
  }

  if (view === 'side') {
    parts.push(arm(d.shoulders.right, hr[0] >= hl[0] ? hr : hl, { shade: true }))
  } else {
    parts.push(arm(d.shoulders.left, hl, { shade: view === 'back' }))
    parts.push(arm(d.shoulders.right, hr))
  }

  const poseTransform = `translate(${r(dx)} ${r(dy + hop)}) rotate(${r(tilt)} 128 224) translate(128 224) scale(${r(sx)} ${r(sy)}) translate(-128 -224)`
  return `<g transform="${poseTransform}">${parts.join('')}</g>`
}

// Normal adult proportions are shorter than the chibi packs, so the figure is
// fitted about the feet anchor to keep the sprite cell contract.
export const FRAME_FIT = { x: 0.94, y: 0.94 }

export function frameSvg(inner) {
  const { x, y } = FRAME_FIT
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<g transform="translate(128 224) scale(${x} ${y}) translate(-128 -224)">${inner}</g>` +
    `</svg>`
  )
}
