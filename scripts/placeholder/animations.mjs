// Frame-by-frame poses for the final Grib art, following the sprite-sheet
// brief frame by frame (1-based in the comments). Sheet grids are image-
// generator friendly: 4 columns for 8/12-frame sheets, 3 for 6-frame ones.
// "Left"/"right" below mean the viewer's left and right.

import { gremlin } from './character.mjs'

const TAU = Math.PI * 2
const sin = Math.sin
const max = Math.max

const frames = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))

export const ANIMATIONS = [
  {
    name: 'idle',
    fps: 8,
    columns: 4,
    loop: true,
    // Inhale/rise, exhale/squash, one blink (f7), tail swaying out of phase.
    frames: [
      { eyes: 'open', mouth: 'grin', tail: { sway: 6, lift: 2 } },
      { eyes: 'open', mouth: 'grin', pose: { hop: -2, tilt: 1.5, sx: 1.01, sy: 1.01 },
        hands: { left: [43, 190], right: [213, 190] }, tail: { sway: -6, lift: 3 } },
      { eyes: 'open', mouth: 'grin', pose: { hop: -3, tilt: 1.5, sx: 1.02, sy: 1.02 },
        hands: { left: [42, 189], right: [214, 189] }, tail: { sway: 6, lift: 3 } },
      { eyes: 'open', mouth: 'grin', pose: { hop: -1, tilt: 0.5, sx: 1.005, sy: 1.005 },
        tail: { sway: 12, lift: 2 } },
      { eyes: 'open', mouth: 'grin', pose: { sx: 0.998, sy: 0.99 },
        tail: { sway: -6, lift: 1 } },
      { eyes: 'open', mouth: 'grin', pose: { hop: 1, sx: 1.02, sy: 0.985 },
        hands: { left: [46, 195], right: [210, 195] }, tail: { sway: -12, lift: 1 } },
      { eyes: 'blink', mouth: 'grin', pose: { sx: 1.01, sy: 0.99, tilt: -0.5 },
        tail: { sway: 2, lift: 2 } },
      { eyes: 'open', mouth: 'grin', pose: { hop: -1, sy: 1.002 },
        tail: { sway: 5, lift: 2 } }
    ]
  },
  {
    name: 'move_front',
    fps: 12,
    columns: 3,
    loop: true,
    frames: frames(6, (i) => {
      const ph = (i / 6) * TAU
      const s = sin(ph)
      return {
        eyes: 'open',
        mouth: 'grin',
        pose: {
          dx: 2.5 * s,
          tilt: 4.5 * s,
          hop: -5 * (1 - Math.abs(s)),
          sy: 1 + 0.015 * Math.cos(ph * 2)
        },
        feet: {
          left: { x: 102 - 3 * s, y: 219 - 7 * max(0, s) },
          right: { x: 152 - 3 * s, y: 219 - 7 * max(0, -s) }
        },
        hands: {
          left: [47 - 5 * s, 190 - 11 * max(0, s)],
          right: [209 - 5 * s, 190 - 11 * max(0, -s)]
        },
        tail: { sway: 15 * sin(ph * 2), lift: 3 }
      }
    })
  },
  {
    name: 'move_back',
    fps: 12,
    columns: 3,
    loop: true,
    frames: frames(6, (i) => {
      const ph = (i / 6) * TAU
      const s = sin(ph)
      return {
        view: 'back',
        pose: {
          dx: 2.5 * s,
          tilt: 4.5 * s,
          hop: -5 * (1 - Math.abs(s)),
          sy: 1 + 0.015 * Math.cos(ph * 2)
        },
        feet: {
          left: { x: 102 - 3 * s, y: 219 - 7 * max(0, s) },
          right: { x: 152 - 3 * s, y: 219 - 7 * max(0, -s) }
        },
        // Hands sit outside the silhouette (arms are behind the body) so the
        // swing stays visible from behind.
        hands: {
          left: [40 - 5 * s, 188 - 9 * max(0, s)],
          right: [216 - 5 * s, 188 - 9 * max(0, -s)]
        },
        // From behind the tail swings wide with every step.
        tail: { sway: 20 * sin(ph * 2 + 0.4), lift: 6 + 4 * s }
      }
    })
  },
  {
    name: 'move_side',
    fps: 12,
    columns: 3,
    loop: true,
    // Facing screen right (the app mirrors for leftward travel). f1 is the
    // stride pose: right foot forward, left arm forward, tail streaming.
    frames: frames(6, (i) => {
      const a = (i / 6) * TAU
      const stride = -Math.cos(a) // -1 at f1
      const s = sin(a)
      return {
        view: 'side',
        eyes: 'open',
        look: { x: 3, y: 0 },
        mouth: 'grin',
        pose: {
          tilt: 6 + 2.5 * s,
          hop: -5 * (1 - Math.abs(stride)),
          sy: 1 + 0.015 * Math.cos(a * 2)
        },
        feet: {
          left: { x: 111 + 14 * stride, y: 219 - 6 * max(0, -s) },
          right: { x: 147 - 14 * stride, y: 219 - 6 * max(0, s) }
        },
        // Near arm swings along the front edge; the far arm peeks out at the
        // back hip when it swings back (drawn behind the body).
        hands: {
          left: [62 + 16 * -stride, 195 - 5 * max(0, s)],
          right: [198 + 16 * stride, 195 - 5 * max(0, -s)]
        },
        tail: { sway: 8 * sin(a * 2), lift: 6 + 5 * s, stream: 10 + 4 * s }
      }
    })
  },
  {
    name: 'dance_1',
    fps: 12,
    columns: 4,
    loop: true,
    // Two-beat side-to-side strut. swayL: +1 = full left sway (f1), -1 = right (f7).
    // Hops land at f4/f10 in the centre; tail whips opposite the sway.
    frames: frames(12, (i) => {
      const p = (i / 12) * TAU
      const swayL = Math.cos(p)
      const hopAmt = 0.5 - 0.5 * Math.cos(p * 2) // 1 at the centre hops (f4, f10)
      const upL = max(0, swayL)
      const upR = max(0, -swayL)
      return {
        eyes: 'happy',
        mouth: i % 6 < 3 ? 'open' : 'grin',
        blush: 1.15,
        pose: {
          dx: -6 * swayL,
          tilt: -10 * swayL,
          hop: -10 * hopAmt,
          sy: 1 + 0.02 * Math.cos(p * 2)
        },
        feet: {
          left: { x: 102 - 8 * upL, y: 219 - 11 * upL },
          right: { x: 154 + 8 * upR, y: 219 - 11 * upR }
        },
        hands: {
          left: [50 - 8 * swayL, 188 - 58 * upL - 34 * hopAmt],
          right: [206 - 8 * swayL, 188 - 58 * upR - 34 * hopAmt]
        },
        tail: { sway: 20 * swayL + 4 * Math.sin(p * 2), lift: 6 + 4 * hopAmt }
      }
    })
  },
  {
    name: 'dance_2',
    fps: 12,
    columns: 4,
    loop: true,
    // The chaos dance: 13-degree tilts, high kicks each side, sweeping arms.
    frames: frames(12, (i) => {
      const p = (i / 12) * TAU
      const swayL = Math.cos(p)
      const kickR = max(0, swayL)
      const kickL = max(0, -swayL)
      const hopAmt = 0.5 + 0.5 * Math.cos(p * 2 - (2 * TAU) / 3) // peaks near f3/f9
      return {
        eyes: 'happy',
        mouth: 'open',
        blush: 1.25,
        pose: {
          // ~11 degrees rather than 13: the planted foot would otherwise dip
          // into the 24 px bottom margin when the whole body tilts.
          tilt: -11 * swayL,
          dx: -4 * swayL,
          hop: -7 * hopAmt - 5 * Math.abs(swayL),
          sx: 1 + 0.015 * Math.cos(p * 2)
        },
        feet: {
          left: { x: 102 - 20 * kickL, y: 219 - 15 * kickL },
          right: { x: 154 + 20 * kickR, y: 219 - 15 * kickR }
        },
        hands: {
          left: [62 - 20 * swayL, 104 - 14 * Math.abs(swayL) + 26 * hopAmt],
          right: [194 - 20 * swayL, 104 - 14 * Math.abs(swayL) + 26 * hopAmt]
        },
        tail: { sway: 18 * swayL, lift: 8 + 4 * Math.abs(swayL) }
      }
    })
  },
  {
    name: 'wave',
    fps: 10,
    columns: 3,
    loop: false,
    frames: [
      { eyes: 'open', mouth: 'grin', tail: { sway: 6, lift: 2 } },
      { eyes: 'happy', mouth: 'smile', pose: { tilt: -2 },
        hands: { left: [45, 192], right: [196, 110] }, tail: { sway: 8, lift: 4 } },
      { eyes: 'happy', mouth: 'smile', pose: { tilt: -1 },
        hands: { left: [45, 192], right: [214, 102] }, tail: { sway: 14, lift: 4 } },
      { eyes: 'happy', mouth: 'smile', pose: { tilt: 2 },
        hands: { left: [45, 192], right: [182, 104] }, tail: { sway: -10, lift: 3 } },
      { eyes: 'happy', mouth: 'smile', pose: { hop: -2, tilt: 1 },
        hands: { left: [45, 192], right: [212, 100] }, tail: { sway: 12, lift: 4 } },
      { eyes: 'happy', mouth: 'grin', pose: {},
        hands: { left: [45, 192], right: [204, 158] }, tail: { sway: 6, lift: 3 } }
    ]
  },
  {
    name: 'drag',
    fps: 6,
    columns: 3,
    loop: true,
    // Dangling: stretched tall, arms flung up, legs flailing, tail stiff up.
    frames: [
      { eyes: 'wide', mouth: 'wavy', pose: { sx: 1.03, sy: 1.05, tilt: -4 },
        feet: { left: { x: 98, y: 216 }, right: { x: 160, y: 208 } },
        hands: { left: [58, 100], right: [198, 96] }, tail: { sway: -6, lift: 16 } },
      { eyes: 'wide', mouth: 'wavy', pose: { sx: 1.035, sy: 1.055 },
        feet: { left: { x: 94, y: 208 }, right: { x: 162, y: 208 } },
        hands: { left: [54, 90], right: [202, 90] }, tail: { sway: 0, lift: 12 } },
      { eyes: 'wide', mouth: 'wavy', pose: { sx: 1.03, sy: 1.05, tilt: 4 },
        feet: { left: { x: 96, y: 208 }, right: { x: 158, y: 216 } },
        hands: { left: [58, 96], right: [198, 100] }, tail: { sway: 6, lift: 16 } }
    ]
  },
  {
    name: 'snack_eat',
    fps: 10,
    columns: 3,
    loop: false,
    // Cookie shrinks f1-f4 (28px fitted at f1), gone by f5 (chewing puff).
    frames: [
      { eyes: 'open', mouth: 'open', blush: 1.3, pose: { hop: -3 },
        hands: { left: [106, 184], right: [150, 184] },
        elbows: { left: [66, 200], right: [190, 200] },
        cookie: { x: 128, y: 164, r: 18 }, tail: { sway: 8, lift: 4 } },
      { eyes: 'happy', mouth: 'open', blush: 1.3, pose: { tilt: 2 },
        hands: { left: [110, 178], right: [146, 178] },
        elbows: { left: [66, 200], right: [190, 200] },
        cookie: { x: 128, y: 158, r: 15 }, tail: { sway: 14, lift: 5 } },
      { eyes: 'happy', mouth: 'chomp', blush: 1.3, pose: { tilt: -1, sx: 1.02 },
        hands: { left: [112, 170], right: [144, 170] },
        elbows: { left: [68, 198], right: [188, 198] },
        cookie: { x: 128, y: 154, r: 11, bite: true }, tail: { sway: -10, lift: 4 } },
      { eyes: 'happy', mouth: 'chomp', blush: 1.25, pose: { tilt: 1 },
        hands: { left: [114, 166], right: [142, 166] },
        elbows: { left: [68, 198], right: [188, 198] },
        cookie: { x: 128, y: 152, r: 6, bite: true }, tail: { sway: 10, lift: 4 } },
      { eyes: 'happy', mouth: 'puff', blush: 1.3,
        hands: { left: [96, 190], right: [160, 190] }, tail: { sway: 2, lift: 2 } },
      { eyes: 'happy', mouth: 'smile', blush: 1.35,
        hands: { left: [104, 198], right: [152, 198] }, tail: { sway: 8, lift: 5 } }
    ]
  }
]

export const P1_ANIMATIONS = [
  {
    name: 'pat',
    fps: 10,
    columns: 3,
    loop: false,
    // Head pressed down from above: squash keys per the brief, fast tail wag.
    frames: [0.92, 0.91, 0.925, 0.95, 0.98, 1].map((squash, i) => ({
      eyes: i < 5 ? 'happy' : 'open',
      mouth: i === 5 ? 'grin' : 'smile',
      blush: 1.4,
      pose: { sy: squash, sx: 1 + (1 - squash) * 0.55, tilt: [0, -1, 2, -2, 1, 0][i] },
      hands: i < 5
        ? { left: [44, 193 + 2 * sin(i * 1.7)], right: [212, 193 - 2 * sin(i * 1.7)] }
        : undefined,
      tail: { sway: 16 * sin(i * 2.1), lift: 5 }
    }))
  },
  {
    name: 'poke',
    fps: 10,
    columns: 2,
    loop: false,
    frames: [
      { eyes: 'wide', mouth: 'o', pose: { tilt: -7, hop: -3, dx: -3, sx: 1.02, sy: 0.98 },
        hands: { left: [52, 164], right: [204, 164] }, tail: { sway: -14, lift: 10 } },
      { eyes: 'wide', mouth: 'o', pose: { tilt: 8, hop: -9, dx: 4 },
        feet: { left: { x: 100, y: 210 }, right: { x: 154, y: 210 } },
        hands: { left: [56, 112], right: [200, 110] }, tail: { sway: 16, lift: 14 } },
      { eyes: 'wide', mouth: 'wavy', pose: { tilt: -4, hop: -3, dx: -2 },
        hands: { left: [60, 132], right: [196, 128] }, tail: { sway: -8, lift: 8 } },
      { eyes: 'open', mouth: 'grin', tail: { sway: 6, lift: 3 } }
    ]
  },
  {
    name: 'land',
    fps: 12,
    columns: 2,
    loop: false,
    frames: [
      { eyes: 'blink', mouth: 'tiny', pose: { sx: 1.13, sy: 0.82 },
        hands: { left: [42, 190], right: [214, 190] }, tail: { sway: -10, lift: 2 } },
      { eyes: 'blink', mouth: 'tiny', pose: { sx: 1.05, sy: 0.93 },
        hands: { left: [44, 192], right: [212, 192] }, tail: { sway: -5, lift: 2 } },
      { eyes: 'open', mouth: 'grin', pose: { sx: 0.96, sy: 1.05, hop: -3 },
        hands: { left: [48, 186], right: [208, 186] }, tail: { sway: 8, lift: 5 } },
      { eyes: 'open', mouth: 'grin', tail: { sway: 4, lift: 2 } }
    ]
  },
  {
    name: 'fall',
    fps: 8,
    columns: 3,
    loop: true,
    // Startled freefall: arms thrown up, legs tucked, tail streaming up.
    frames: [
      { eyes: 'wide', mouth: 'open', pose: { sx: 1.02, sy: 1.045, tilt: -6 },
        feet: { left: { x: 102, y: 211 }, right: { x: 154, y: 211 } },
        hands: { left: [58, 102], right: [198, 102] }, tail: { sway: -6, lift: 34 } },
      { eyes: 'wide', mouth: 'open', pose: { sx: 1.02, sy: 1.05, tilt: 1 },
        feet: { left: { x: 98, y: 209 }, right: { x: 158, y: 211 } },
        hands: { left: [54, 94], right: [202, 94] }, tail: { sway: 10, lift: 36 } },
      { eyes: 'wide', mouth: 'open', pose: { sx: 1.02, sy: 1.045, tilt: -13 },
        feet: { left: { x: 154, y: 211 }, right: { x: 104, y: 209 } },
        hands: { left: [62, 100], right: [206, 96] }, tail: { sway: -12, lift: 32 } }
    ]
  },
  {
    name: 'spawn',
    fps: 12,
    columns: 3,
    loop: false,
    // Pop-in about the feet anchor: 38% -> 72% -> overshoot -> settle at 100%.
    frames: [0.38, 0.72, 1.06, 0.95, 1.02, 1].map((s, i) => ({
      eyes: ['wide', 'wide', 'open', 'open', 'happy', 'open'][i],
      mouth: ['o', 'o', 'open', 'open', 'grin', 'grin'][i],
      pose: {
        sx: s * (i === 2 ? 1.05 : i === 3 ? 1.06 : 1),
        sy: s * (i === 3 ? 0.95 : 1),
        hop: i < 2 ? -8 : 0
      },
      hands: i < 4 ? { left: [42, 174], right: [214, 174] } : undefined,
      tail: { sway: [-8, 6, -4, 4, 0, 6][i], lift: 6 }
    }))
  },
  {
    name: 'sleep',
    fps: 6,
    columns: 2,
    loop: true,
    // Standing doze: slumped, slow breath, tail low with the tuft near ground.
    frames: [0, 1, 2, 3].map((i) => ({
      eyes: 'sleep',
      mouth: i < 2 ? 'tiny' : 'sleepo',
      blush: 0.8,
      pose: {
        sy: [0.94, 0.925, 0.965, 0.975][i],
        sx: [1.03, 1.04, 1.02, 1.015][i],
        tilt: [-2, -1, 1, 2][i]
      },
      hands: { left: [68, 198], right: [188, 198] },
      tail: { sway: [-2, 0, 2, 4][i], lift: [-14, -16, -8, -2][i] }
    }))
  },
  {
    name: 'cheer',
    fps: 10,
    columns: 3,
    loop: false,
    // Victory jump: crouch, launch, apex tuck, descend, land, neutral.
    frames: [
      { eyes: 'happy', mouth: 'open', pose: { hop: -2, sy: 0.96, sx: 1.02, tilt: -1 },
        hands: { left: [58, 160], right: [198, 160] }, tail: { sway: -8, lift: 6 } },
      { eyes: 'happy', mouth: 'open', pose: { hop: -8, sy: 1.03, tilt: 0 },
        feet: { left: { x: 102, y: 210 }, right: { x: 154, y: 210 } },
        hands: { left: [48, 106], right: [208, 106] }, tail: { sway: -16, lift: 16 } },
      { eyes: 'happy', mouth: 'open', pose: { hop: -7, sy: 1.02, tilt: 3 },
        feet: { left: { x: 102, y: 206 }, right: { x: 154, y: 206 } },
        hands: { left: [44, 98], right: [212, 98] }, tail: { sway: 16, lift: 20 } },
      { eyes: 'happy', mouth: 'open', pose: { hop: -8, sy: 1.02, tilt: -3 },
        feet: { left: { x: 102, y: 210 }, right: { x: 154, y: 210 } },
        hands: { left: [50, 112], right: [206, 112] }, tail: { sway: -10, lift: 12 } },
      { eyes: 'happy', mouth: 'grin', pose: { hop: -4, tilt: -1 },
        feet: { left: { x: 103, y: 215 }, right: { x: 153, y: 215 } },
        hands: { left: [58, 142], right: [198, 142] }, tail: { sway: 6, lift: 6 } },
      { eyes: 'open', mouth: 'grin', tail: { sway: 6, lift: 3 } }
    ]
  }
]

export const ALL_ANIMATIONS = [...ANIMATIONS, ...P1_ANIMATIONS]
