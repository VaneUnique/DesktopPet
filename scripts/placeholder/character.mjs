// Assembles the gremlin's SVG frames from higher-level pose options.
// Final art: one oversized round head merging into a wide pear body (no
// neck), flat cel shading clipped inside the silhouette, exact Ravi palette.

import { C, r, tail, arm, foot, horns, eye, mouth, cookie } from './drawing.mjs'

// Raw body in fitted space: about 122 px wide, head top near the landmark
// band, bottom edge above the feet so the feet peek out underneath.
const BODY_PATH =
  'M128 58 C168 58 204 90 207 138 C209 182 178 212 128 212 C78 212 47 182 49 138 C52 90 88 58 128 58 Z'
// Belly tip sits just below the mouth (cy ~150) so small mouths read as
// mouths on the violet face instead of as a mark on the cream patch.
const BELLY_FRONT =
  'M128 160 C152 160 165 175 163 192 C161 203 148 209 128 209 C108 209 95 203 93 192 C91 175 104 160 128 160 Z'
const BELLY_SIDE =
  'M150 160 C172 160 184 174 181 195 C178 206 156 211 136 211 C120 211 108 200 108 185 C108 170 126 160 150 160 Z'
// Cel shade: a crescent hugging the lower-right of the silhouette.
const SHADE_PATH =
  'M152 82 C186 102 204 138 202 174 C200 200 176 212 142 212 C170 200 186 180 184 148 C182 116 168 94 152 82 Z'

function tailFor(view, tw = {}) {
  const sway = tw.sway ?? 0
  const lift = tw.lift ?? 0
  const stream = tw.stream ?? 0
  if (view === 'side') {
    return {
      from: [92, 196],
      c1: [62, 214],
      c2: [48 + sway - stream * 0.5, 192 - lift * 0.5],
      tip: [34 + sway - stream, 160 - lift]
    }
  }
  if (view === 'back') {
    return {
      from: [172, 198],
      c1: [210, 208],
      c2: [236 + sway, 184 - lift * 0.5],
      tip: [218 + sway, 156 - lift]
    }
  }
  return {
    from: [188, 198],
    c1: [216, 204],
    c2: [232 + sway, 186 - lift * 0.5],
    tip: [218 + sway, 162 - lift]
  }
}

function defaults(view) {
  if (view === 'side') {
    // Near arm hangs from the front of the torso; the far arm (behind the
    // body) peeks out at the back hip as it swings.
    return {
      shoulders: { left: [120, 163], right: [168, 164] },
      hands: { left: [52, 196], right: [198, 196] },
      feet: { left: { x: 107, y: 219, rx: 17, ry: 8.4 }, right: { x: 149, y: 219, rx: 19, ry: 9 } }
    }
  }
  return {
    shoulders: { left: [64, 162], right: [192, 162] },
    hands: { left: [42, 192], right: [214, 192] },
    feet: { left: { x: 103, y: 219 }, right: { x: 153, y: 219 } }
  }
}

export function gremlin(o = {}) {
  const view = o.view ?? 'front'
  const d = defaults(view)
  const pose = o.pose ?? {}
  const hop = pose.hop ?? 0
  const dx = pose.dx ?? 0
  const dy = pose.dy ?? 0
  const tilt = pose.tilt ?? 0
  const sx = pose.sx ?? 1
  const sy = pose.sy ?? 1
  const blush = o.blush ?? 1
  const parts = []

  // Tail and horns sit behind the main body.
  parts.push(tail(tailFor(view, o.tail)))
  parts.push(horns(view))

  const hl = o.hands?.left ?? d.hands.left
  const hr = o.hands?.right ?? d.hands.right
  const claws = view !== 'back'

  // From behind, both arms hang behind the body with paws peeking at the hips.
  // In side view the far arm swings in front of the torso in a darker shade.
  if (view === 'back') {
    parts.push(arm(d.shoulders.left, hl, { claws: false, shade: true }))
    parts.push(arm(d.shoulders.right, hr, { claws: false }))
  } else if (view === 'side') {
    parts.push(arm(d.shoulders.left, hl, { claws, shade: true }))
  }

  const bodyTransform = view === 'side' ? ' transform="rotate(-3 128 200)"' : ''
  parts.push(`<g${bodyTransform}>`)
  parts.push(`
    <defs><clipPath id="grib-body-clip"><path d="${BODY_PATH}"/></clipPath></defs>
    <path d="${BODY_PATH}" fill="${C.body}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>
    <g clip-path="url(#grib-body-clip)">
      <path d="${SHADE_PATH}" fill="${C.bodyShade}" opacity="0.85"/>
      <ellipse cx="96" cy="88" rx="27" ry="13" transform="rotate(-32 96 88)" fill="${C.bodyLight}" opacity="0.5"/>
      <ellipse cx="86" cy="105" rx="13" ry="6" transform="rotate(-32 86 105)" fill="${C.bodyLight}" opacity="0.35"/>
    </g>
  `)

  if (view === 'back') {
    parts.push(`
      <ellipse cx="128" cy="100" rx="11" ry="7" fill="${C.bodyShade}"/>
      <ellipse cx="119" cy="132" rx="9" ry="5.8" fill="${C.bodyShade}"/>
      <ellipse cx="134" cy="162" rx="7.5" ry="5" fill="${C.bodyShade}"/>
    `)
  } else if (view === 'side') {
    parts.push(`
      <path d="${BELLY_SIDE}" fill="${C.belly}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M140 201 C154 206 168 198 169 188 C169 207 154 211 140 211 Z" fill="${C.bellyShade}"/>
    `)
  } else {
    parts.push(`
      <path d="${BELLY_FRONT}" fill="${C.belly}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M110 200 C122 207 140 207 150 198 C144 208 112 209 110 200 Z" fill="${C.bellyShade}"/>
    `)
  }

  // Feet.
  const fl = { ...d.feet.left, ...(o.feet?.left ?? {}) }
  const fr = { ...d.feet.right, ...(o.feet?.right ?? {}) }
  parts.push(foot({ ...fl, toes: view !== 'back' }))
  parts.push(foot({ ...fr, toes: view !== 'back' }))

  // Face (front and 3/4 side only).
  if (view !== 'back') {
    const side = view === 'side'
    const faceShift = side ? 20 : 0
    const faceScale = side ? 0.72 : 1
    const lookX = (o.look?.x ?? 0) + (side ? 2 : 0)
    const lookY = o.look?.y ?? 0
    const eyes = o.eyes ?? 'open'
    // Puffed cheeks for the mid-chew snack frame.
    const puff = o.mouth === 'puff'
      ? `<ellipse cx="98" cy="162" rx="15" ry="11" fill="${C.body}" stroke="${C.ink}" stroke-width="3.5"/>
         <ellipse cx="158" cy="162" rx="15" ry="11" fill="${C.body}" stroke="${C.ink}" stroke-width="3.5"/>`
      : ''

    if (side) {
      parts.push(`<ellipse cx="178" cy="166" rx="${r(8 * blush)}" ry="${r(4.5 * blush)}" fill="${C.blush}" opacity="0.55"/>`)
      parts.push(eye({ cx: 138, cy: 121, rx: 12, ry: 19, state: eyes, lookX, lookY }))
      parts.push(eye({ cx: 164, cy: 120, rx: 12, ry: 19, state: eyes, lookX, lookY }))
    } else {
      parts.push(`<ellipse cx="76" cy="150" rx="${r(12 * blush)}" ry="${r(6.4 * blush)}" fill="${C.blush}" opacity="0.8"/>`)
      parts.push(`<ellipse cx="180" cy="150" rx="${r(12 * blush)}" ry="${r(6.4 * blush)}" fill="${C.blush}" opacity="0.8"/>`)
      parts.push(eye({ cx: 102, cy: 122, rx: 18, ry: 21.5, state: eyes, lookX, lookY }))
      parts.push(eye({ cx: 154, cy: 121, rx: 19, ry: 22.5, state: eyes, lookX, lookY }))
    }

    parts.push(puff)
    parts.push(mouth({ type: o.mouth ?? (side ? 'smile' : 'grin'), cx: 128 + faceShift, cy: 150, scale: faceScale }))
  }

  // Snack held by the gremlin (drawn before the hands so fingers overlap it).
  if (o.cookie) parts.push(cookie(o.cookie))

  // Arms last so they sit in front of the body (back view arms are behind,
  // and the side-view far arm was already drawn before the body).
  if (view === 'side') {
    parts.push(arm(d.shoulders.right, hr, { claws }))
  } else if (view !== 'back') {
    parts.push(arm(d.shoulders.left, hl, { claws, elbow: o.elbows?.left ?? null }))
    parts.push(arm(d.shoulders.right, hr, { claws, elbow: o.elbows?.right ?? null }))
  }
  parts.push('</g>')

  const poseTransform = `translate(${r(dx)} ${r(dy + hop)}) rotate(${r(tilt)} 128 224) translate(128 224) scale(${r(sx)} ${r(sy)}) translate(-128 -224)`
  return `<g transform="${poseTransform}">${parts.join('')}</g>`
}

// Sprite cells need a 24 px clear margin, but the raw poses (jumping arms,
// streaming tail, flung claws) are a little wider and taller than that
// allows. Every frame is fitted about the feet anchor, which keeps the
// anchor exact and all poses inside the safe area.
export const FRAME_FIT = { x: 0.77, y: 0.95 }

export function frameSvg(inner) {
  const { x, y } = FRAME_FIT
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
    `<g transform="translate(128 224) scale(${x} ${y}) translate(-128 -224)">${inner}</g>` +
    `</svg>`
  )
}
