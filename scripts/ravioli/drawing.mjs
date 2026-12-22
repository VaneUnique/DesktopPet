// Shared SVG drawing helpers for the desktop pet "Ravioli" - a normal-proportioned,
// semi-realistic flat illustration (deliberately not chibi and not anime).

export const V = {
  ink: '#2a1c22',
  skin: '#b57a52',
  skinShade: '#8f5a38',
  skinLight: '#d29a6c',
  hair: '#1c1519',
  hairLight: '#3d2f36',
  eyeWhite: '#f6ede2',
  iris: '#4a2a1c',
  pupil: '#150d10',
  brow: '#241a1f',
  lip: '#8c4a44',
  lipDark: '#5a2b2b',
  tongue: '#e08a86',
  tooth: '#f8f1e6',
  blush: '#c06a5c',
  mint: '#cfe2d6',
  mintShade: '#a8c3b3',
  mintLight: '#e8f1ea',
  tee: '#26222a',
  teeLight: '#3a343f',
  pants: '#2b3046',
  pantsShade: '#1d2132',
  shoe: '#22202a',
  shoeLight: '#3a3644',
  sole: '#141118',
  lime: '#d8ff4f',
  white: '#f4efe6',
  cookie: '#e6b45f',
  chip: '#5b2f28'
}

export const r = (n) => Math.round(n * 100) / 100

const P = (x, y) => `${r(x)} ${r(y)}`

// ------------------------------------------------------------------ face

export function eye({ cx, cy, rx = 6.5, ry = 3.6, state = 'open', lookX = 0, lookY = 0 }) {
  if (state === 'blink' || state === 'sleep') {
    return `<path d="M${P(cx - rx, cy)} Q${P(cx, cy + 3)} ${P(cx + rx, cy)}" fill="none" stroke="${V.ink}" stroke-width="2.6" stroke-linecap="round"/>`
  }
  if (state === 'happy') {
    return `<path d="M${P(cx - rx, cy + 1)} Q${P(cx, cy - 3.5)} ${P(cx + rx, cy + 1)}" fill="none" stroke="${V.ink}" stroke-width="2.6" stroke-linecap="round"/>`
  }
  const wide = state === 'wide'
  const w = rx * (wide ? 1.15 : 1)
  const h = ry * (wide ? 1.35 : 1)
  return `
    <path d="M${P(cx - w, cy)} Q${P(cx, cy - h)} ${P(cx + w, cy)} Q${P(cx, cy + h * 0.9)} ${P(cx - w, cy)} Z" fill="${V.eyeWhite}" stroke="${V.ink}" stroke-width="1.6"/>
    <circle cx="${r(cx + lookX)}" cy="${r(cy + lookY)}" r="${r(h * 0.78)}" fill="${V.iris}"/>
    <circle cx="${r(cx + lookX)}" cy="${r(cy + lookY)}" r="${r(h * 0.38)}" fill="${V.pupil}"/>
    <circle cx="${r(cx + lookX - h * 0.22)}" cy="${r(cy + lookY - h * 0.28)}" r="${r(Math.max(0.6, h * 0.15))}" fill="${V.eyeWhite}"/>
    <path d="M${P(cx - w, cy)} Q${P(cx, cy - h)} ${P(cx + w, cy)}" fill="none" stroke="${V.ink}" stroke-width="2"/>
  `
}

export function brow({ cx, cy, rx = 7, lift = 0, angle = 0 }) {
  return `<path d="M${P(cx - rx, cy + angle)} Q${P(cx, cy - 2 - lift)} ${P(cx + rx, cy - angle)}" fill="none" stroke="${V.brow}" stroke-width="2.8" stroke-linecap="round"/>`
}

export function mouth({ type = 'smile', cx = 128, cy = 78, scale = 1 }) {
  const shapes = {
    smile: `
      <path d="M-10 0 Q0 6 10 0" fill="none" stroke="${V.lip}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M-6 3 Q0 5.6 6 3" fill="none" stroke="${V.lip}" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>`,
    grin: `
      <path d="M-12 -1 Q0 5 12 -1 Q10 8 0 9 Q-10 8 -12 -1 Z" fill="${V.lipDark}" stroke="${V.ink}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-9 0 Q0 3.5 9 0 L8 2.5 Q0 5.5 -8 2.5 Z" fill="${V.tooth}"/>`,
    open: `
      <path d="M-12 -1 Q0 4 12 -1 Q10 10 0 12 Q-10 10 -12 -1 Z" fill="${V.lipDark}" stroke="${V.ink}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-9 0.5 Q0 4 9 0.5 L8 3 Q0 6 -8 3 Z" fill="${V.tooth}"/>
      <ellipse cx="0" cy="8" rx="5" ry="2.4" fill="${V.tongue}"/>`,
    tiny: `<path d="M-4 0 Q0 3 4 0" fill="none" stroke="${V.lip}" stroke-width="2" stroke-linecap="round"/>`,
    o: `
      <ellipse cx="0" cy="1" rx="3.4" ry="3.8" fill="${V.lipDark}" stroke="${V.ink}" stroke-width="1.6"/>
      <ellipse cx="0" cy="3" rx="1.8" ry="1" fill="${V.tongue}"/>`,
    chomp: `
      <ellipse cx="0" cy="1" rx="7" ry="6" fill="${V.lipDark}" stroke="${V.ink}" stroke-width="1.8"/>
      <ellipse cx="0" cy="4.5" rx="4" ry="1.8" fill="${V.tongue}"/>`,
    puff: `<path d="M-3 0 Q0 -2.5 3 0 Q0 3 -3 0 Z" fill="${V.lipDark}" stroke="${V.ink}" stroke-width="1.4" stroke-linejoin="round"/>`,
    sleepo: `<ellipse cx="0" cy="1" rx="2.2" ry="2.6" fill="${V.lipDark}" stroke="${V.ink}" stroke-width="1.4"/>`,
    wavy: `<path d="M-8 0 Q-4 -3 0 0 T8 0 T14 -1" fill="none" stroke="${V.lip}" stroke-width="2" stroke-linecap="round"/>`
  }
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">${shapes[type] ?? shapes.smile}</g>`
}

export function nose({ x = 128, y = 70, side = false }) {
  return side
    ? `<path d="M${P(x - 7, y - 7)} L${P(x - 3, y)} Q${P(x + 2, y + 2)} ${P(x - 2, y + 3)}" fill="none" stroke="${V.skinShade}" stroke-width="2" stroke-linecap="round"/>`
    : `<path d="M${P(x - 1, y - 7)} L${P(x - 2, y + 2)} Q${P(x - 5, y + 3)} ${P(x - 7, y + 1)} M${P(x + 1, y + 2)} Q${P(x + 4, y + 3)} ${P(x + 6, y + 1)}" fill="none" stroke="${V.skinShade}" stroke-width="1.8" stroke-linecap="round"/>`
}

export function blush({ cx, cy, rx = 6, ry = 2.6, amount = 1 }) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${r(rx * amount)}" ry="${r(ry * amount)}" fill="${V.blush}" opacity="0.28"/>`
}

export function ear({ x, y, side = 1 }) {
  return `
    <ellipse cx="${x}" cy="${y}" rx="4.6" ry="7" fill="${V.skin}" stroke="${V.ink}" stroke-width="2"/>
    <path d="M${P(x - side * 1, y - 3)} Q${P(x + side * 2, y)} ${P(x - side * 1, y + 3)}" fill="none" stroke="${V.skinShade}" stroke-width="1.6" stroke-linecap="round"/>`
}

// ------------------------------------------------------------------ hair

export function hairFront() {
  return `
    <path d="M103 64
      C99 50 106 36 120 32
      C128 30 138 31 145 36
      C154 42 157 54 153 64
      C152 58 150 55 148 52
      C146 57 142 58 140 54
      C137 58 132 58 130 54
      C127 58 122 58 120 54
      C117 58 112 57 110 52
      C107 55 105 59 103 64 Z"
      fill="${V.hair}" stroke="${V.ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M108 44 C116 36 128 33 138 36" fill="none" stroke="${V.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
    <path d="M111 49 Q117 44 122 47 M134 46 Q140 43 145 48" fill="none" stroke="${V.hairLight}" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>
  `
}

export function hairSide() {
  return `
    <path d="M106 64
      C102 52 106 40 118 34
      C130 28 144 32 150 42
      C156 52 156 60 152 64
      C150 58 148 55 146 52
      C143 57 139 57 137 53
      C133 57 128 57 126 52
      C122 56 117 55 115 50
      C111 54 108 58 106 64 Z"
      fill="${V.hair}" stroke="${V.ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M110 44 C118 37 130 34 140 38" fill="none" stroke="${V.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
  `
}

export function hairBack() {
  return `
    <path d="M104 62 C102 46 112 32 128 32 C144 32 154 46 152 62 C152 70 148 76 144 80 L112 80 C108 76 104 70 104 62 Z"
      fill="${V.hair}" stroke="${V.ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M109 46 C118 37 138 37 147 46" fill="none" stroke="${V.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.75"/>
    <path d="M108 58 Q114 52 120 57 M136 57 Q142 52 148 58" fill="none" stroke="${V.hairLight}" stroke-width="1.8" stroke-linecap="round" opacity="0.55"/>
  `
}

// ------------------------------------------------------------------ limbs

export function arm(shoulder, hand, { shade = false } = {}) {
  const [sx, sy] = shoulder
  const [hx, hy] = hand
  const fill = shade ? V.mintShade : V.mint
  const mx = (sx + hx) / 2
  const my = (sy + hy) / 2
  const cx = mx + (mx >= 128 ? 6 : -6)
  const d = `M${P(sx, sy)} Q${P(cx, my)} ${P(hx, hy)}`
  return `
    <path d="${d}" fill="none" stroke="${V.ink}" stroke-width="16" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${fill}" stroke-width="11" stroke-linecap="round"/>
    <path d="M${P(sx, sy)} Q${P((sx + cx) / 2, (sy + my) / 2)} ${P((sx + hx) / 2 - 2, (sy + hy) / 2)}" fill="none" stroke="${V.mintLight}" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
    <circle cx="${r(hx)}" cy="${r(hy)}" r="6.4" fill="${V.ink}"/>
    <circle cx="${r(hx)}" cy="${r(hy)}" r="4.8" fill="${V.skin}"/>
    <path d="M${P(hx - 2, hy + 1.6)} L${P(hx + 2.2, hy + 2)}" stroke="${V.ink}" stroke-width="1.3" stroke-linecap="round" opacity="0.55"/>
  `
}

export function leg(hip, ankle, { shade = false } = {}) {
  return `
    <path d="M${P(hip[0], hip[1])} L${P(ankle[0], ankle[1])}" stroke="${V.ink}" stroke-width="17" stroke-linecap="round"/>
    <path d="M${P(hip[0], hip[1])} L${P(ankle[0], ankle[1])}" stroke="${shade ? V.pantsShade : V.pants}" stroke-width="12" stroke-linecap="round"/>
  `
}

export function shoe(x, y, { view = 'front', flip = 1 } = {}) {
  if (view === 'side') {
    const t = 13 * flip
    return `
      <path d="M${P(x - t * 0.8, y - 5)} Q${P(x - t, y + 1)} ${P(x - t * 0.6, y + 4.5)} L${P(x + t * 0.5, y + 4.5)} Q${P(x + t * 1.05, y + 3.5)} ${P(x + t, y - 0.5)} Q${P(x + t * 0.9, y - 5)} ${P(x + t * 0.3, y - 5.5)} Z"
        fill="${V.shoe}" stroke="${V.ink}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M${P(x - t * 0.7, y + 2.5)} L${P(x + t * 0.9, y + 2.5)}" stroke="${V.sole}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M${P(x - 1, y - 5)} Q${P(x + 3, y - 3)} ${P(x + 1.5, y)}" fill="none" stroke="${V.shoeLight}" stroke-width="1.6" stroke-linecap="round"/>`
  }
  const w = view === 'back' ? 11 : 13
  return `
    <ellipse cx="${x}" cy="${y}" rx="${w}" ry="5.8" fill="${V.shoe}" stroke="${V.ink}" stroke-width="2.4"/>
    <path d="M${P(x - w + 3, y + 2)} Q${P(x, y + 5.5)} ${P(x + w - 3, y + 2)}" fill="none" stroke="${V.sole}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M${P(x - 4, y - 2.5)} Q${P(x, y - 0.5)} ${P(x + 4, y - 2.5)}" fill="none" stroke="${V.shoeLight}" stroke-width="1.6" stroke-linecap="round"/>`
}

// ------------------------------------------------------------------ snack

export function cookie({ x, y, radius }) {
  if (radius <= 0) return ''
  const chips = [
    [-0.35, -0.3],
    [0.3, -0.15],
    [0.05, 0.35],
    [-0.25, 0.25],
    [0.38, 0.3]
  ]
    .map(
      ([dx, dy]) =>
        `<circle cx="${r(x + dx * radius)}" cy="${r(y + dy * radius)}" r="${r(Math.max(1.4, radius * 0.14))}" fill="${V.chip}"/>`
    )
    .join('')
  return `
    <circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${V.cookie}" stroke="${V.ink}" stroke-width="3"/>
    ${chips}
    <path d="M${P(x - radius * 0.5, y - radius * 0.5)} Q${P(x - radius * 0.25, y - radius * 0.7)} ${P(x, y - radius * 0.62)}" fill="none" stroke="${V.tooth}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
  `
}
