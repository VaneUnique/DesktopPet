// Shared SVG drawing helpers for the chibi anime desktop pet "Ravi".
// Everything here is original shape art, drawn to read small on a desktop.

export const R = {
  ink: '#241726',
  skin: '#c68a5c',
  skinShade: '#a06a42',
  skinLight: '#e0a878',
  hair: '#221a26',
  hairLight: '#4b3a54',
  eye: '#4a2c1e',
  pupil: '#1d1216',
  white: '#fff6ea',
  blush: '#ff8fa3',
  mint: '#cfe4d6',
  mintShade: '#a9c7b4',
  mintLight: '#e8f3ea',
  tee: '#26222b',
  teeLight: '#3b3542',
  pants: '#2e3550',
  pantsShade: '#20263b',
  shoe: '#f2eee4',
  shoeShade: '#cfc8ba',
  sole: '#3a3340',
  lime: '#d8ff4f',
  mouth: '#5c2a2f',
  tongue: '#f4778a',
  tooth: '#fff6ea',
  cookie: '#e6b45f',
  chip: '#5b2f28'
}

export const r = (n) => Math.round(n * 100) / 100

const P = (x, y) => `${r(x)} ${r(y)}`

// ------------------------------------------------------------------ face

export function eye({ cx, cy, rx = 11, ry = 15, state = 'open', lookX = 0, lookY = 0 }) {
  if (state === 'blink') {
    return `<path d="M${P(cx - rx, cy)} Q${P(cx, cy + 8)} ${P(cx + rx, cy)}" fill="none" stroke="${R.ink}" stroke-width="5.5" stroke-linecap="round"/>`
  }
  if (state === 'happy') {
    return `<path d="M${P(cx - rx, cy + 5)} Q${P(cx, cy - 11)} ${P(cx + rx, cy + 5)}" fill="none" stroke="${R.ink}" stroke-width="6" stroke-linecap="round"/>`
  }
  if (state === 'sleep') {
    return `
      <path d="M${P(cx - rx, cy - 2)} Q${P(cx, cy + 7)} ${P(cx + rx, cy - 2)}" fill="none" stroke="${R.ink}" stroke-width="5" stroke-linecap="round"/>
      <path d="M${P(cx + rx - 1, cy + 1)} L${P(cx + rx + 3, cy + 3)}" stroke="${R.ink}" stroke-width="3" stroke-linecap="round"/>`
  }
  const wide = state === 'wide'
  const w = rx * (wide ? 1.1 : 1)
  const h = ry * (wide ? 1.1 : 1)
  const pr = wide ? 0.32 : 0.46
  return `
    <ellipse cx="${cx}" cy="${cy}" rx="${r(w)}" ry="${r(h)}" fill="${R.white}" stroke="${R.ink}" stroke-width="4"/>
    <ellipse cx="${r(cx + lookX)}" cy="${r(cy + lookY)}" rx="${r(w * 0.84)}" ry="${r(h * 0.88)}" fill="${R.eye}"/>
    <ellipse cx="${r(cx + lookX)}" cy="${r(cy + lookY + 2)}" rx="${r(w * pr)}" ry="${r(h * 0.6)}" fill="${R.pupil}"/>
    <circle cx="${r(cx + lookX - w * 0.28)}" cy="${r(cy + lookY - h * 0.3)}" r="3.1" fill="${R.white}"/>
    <circle cx="${r(cx + lookX + w * 0.26)}" cy="${r(cy + lookY + h * 0.34)}" r="1.5" fill="${R.white}" opacity="0.9"/>
    <path d="M${P(cx - w - 1, cy - h * 0.32)} Q${P(cx, cy - h - 4)} ${P(cx + w + 1, cy - h * 0.32)}" fill="none" stroke="${R.ink}" stroke-width="4.5" stroke-linecap="round"/>
  `
}

export function brow({ cx, cy, rx = 12, lift = 0, angle = 0 }) {
  return `<path d="M${P(cx - rx, cy + angle)} Q${P(cx, cy - 4 - lift)} ${P(cx + rx, cy - angle)}" fill="none" stroke="${R.hair}" stroke-width="5" stroke-linecap="round"/>`
}

export function mouth({ type = 'grin', cx = 128, cy = 127, scale = 1 }) {
  const shapes = {
    grin: `
      <path d="M-15 -1 Q0 4 15 -1 Q14 10 0 12 Q-14 10 -15 -1 Z" fill="${R.mouth}" stroke="${R.ink}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M-11 0.5 Q0 4 11 0.5 L10 3 Q0 6.5 -10 3 Z" fill="${R.tooth}"/>
      <ellipse cx="0" cy="9" rx="4.5" ry="2.2" fill="${R.tongue}"/>`,
    open: `
      <path d="M-17 -2 Q0 5 17 -2 Q19 14 0 18 Q-19 14 -17 -2 Z" fill="${R.mouth}" stroke="${R.ink}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M-14 0.5 Q0 5.5 14 0.5 L13 4 Q0 9 -13 4 Z" fill="${R.tooth}"/>
      <ellipse cx="0" cy="12.5" rx="7" ry="3.8" fill="${R.tongue}"/>`,
    smile: `<path d="M-15 0 Q0 10 15 0" fill="none" stroke="${R.ink}" stroke-width="4.5" stroke-linecap="round"/>`,
    tiny: `<path d="M-6 0 Q0 5 6 0" fill="none" stroke="${R.ink}" stroke-width="4.5" stroke-linecap="round"/>`,
    o: `
      <ellipse cx="0" cy="2" rx="6" ry="7.5" fill="${R.mouth}" stroke="${R.ink}" stroke-width="4"/>
      <ellipse cx="0" cy="6" rx="3" ry="2" fill="${R.tongue}"/>`,
    chomp: `
      <ellipse cx="0" cy="1" rx="11" ry="9.5" fill="${R.mouth}" stroke="${R.ink}" stroke-width="4.5"/>
      <ellipse cx="0" cy="7" rx="6.5" ry="3" fill="${R.tongue}"/>`,
    puff: `
      <path d="M-5 0 Q0 -4 5 0 Q0 5 -5 0 Z" fill="${R.mouth}" stroke="${R.ink}" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cx="-7" cy="3" rx="4.5" ry="3" fill="${R.skinLight}" opacity="0.5"/>
      <ellipse cx="7" cy="3" rx="4.5" ry="3" fill="${R.skinLight}" opacity="0.5"/>`,
    sleepo: `
      <ellipse cx="0" cy="2" rx="3.6" ry="4.6" fill="${R.mouth}" stroke="${R.ink}" stroke-width="3.5"/>`,
    wavy: `<path d="M-13 0 Q-7 -5 -1 0 T11 0 T23 -1" fill="none" stroke="${R.ink}" stroke-width="4.5" stroke-linecap="round"/>`
  }
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">${shapes[type] ?? shapes.grin}</g>`
}

export function nose({ x = 128, y = 117, side = false }) {
  return side
    ? `<path d="M${P(x - 2, y - 4)} Q${P(x + 6, y + 1)} ${P(x - 1, y + 4)}" fill="none" stroke="${R.ink}" stroke-width="3.5" stroke-linecap="round"/>`
    : `<path d="M${P(x - 3, y)} Q${P(x, y + 3)} ${P(x + 3, y)}" fill="none" stroke="${R.ink}" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>`
}

export function blush({ cx, cy, rx = 9, ry = 4.5, amount = 1 }) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${r(rx * amount)}" ry="${r(ry * amount)}" fill="${R.blush}" opacity="0.55"/>`
}

export function ear({ x, y, side = 1 }) {
  return `
    <ellipse cx="${x}" cy="${y}" rx="7" ry="10" fill="${R.skin}" stroke="${R.ink}" stroke-width="4"/>
    <path d="M${P(x - side * 1, y - 4)} Q${P(x + side * 3, y)} ${P(x - side * 1, y + 4)}" fill="none" stroke="${R.skinShade}" stroke-width="3" stroke-linecap="round"/>`
}

// ------------------------------------------------------------------ hair

export function hairFront() {
  return `
    <path d="M73 103
      C67 78 74 54 90 43
      C96 38 104 35 111 33
      Q115 27 120 32
      Q126 26 131 32
      Q137 27 141 33
      C150 35 158 40 164 47
      C177 58 184 78 183 95
      C183 99 182 101 180 103
      C175 100 172 95 171 90
      C168 98 162 100 158 93
      C155 101 148 102 144 94
      C140 102 133 102 130 94
      C126 102 119 102 116 93
      C112 101 105 101 102 92
      C98 99 92 99 89 91
      C86 98 81 100 78 102 Z"
      fill="${R.hair}" stroke="${R.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M84 84 L78 112 Q85 116 90 108 L92 88 Z" fill="${R.hair}" stroke="${R.ink}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M172 84 L178 112 Q171 116 166 108 L164 88 Z" fill="${R.hair}" stroke="${R.ink}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M96 50 C108 42 122 38 137 40" fill="none" stroke="${R.hairLight}" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
    <path d="M100 61 Q107 53 115 57" fill="none" stroke="${R.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
    <path d="M143 55 Q151 49 158 55" fill="none" stroke="${R.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
  `
}

export function hairSide() {
  return `
    <path d="M97 108
      C85 88 89 58 110 44
      C126 33 148 37 158 51
      C169 64 173 83 168 99
      C164 95 161 90 160 85
      C157 92 151 94 148 87
      C144 94 138 94 135 86
      C131 93 125 93 122 85
      C118 91 112 91 109 84
      C106 90 101 92 97 108 Z"
      fill="${R.hair}" stroke="${R.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M96 84 C93 98 94 110 99 118 Q105 120 107 112 L108 88 Z" fill="${R.hair}" stroke="${R.ink}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M103 48 C117 40 133 40 146 48" fill="none" stroke="${R.hairLight}" stroke-width="5" stroke-linecap="round" opacity="0.75"/>
    <path d="M108 60 Q116 53 123 58" fill="none" stroke="${R.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
  `
}

export function hairBack() {
  return `
    <path d="M79 110
      C72 78 88 43 128 41
      C168 43 184 78 177 110
      C168 120 88 120 79 110 Z"
      fill="${R.hair}" stroke="${R.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M96 60 C108 49 148 47 161 60" fill="none" stroke="${R.hairLight}" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
    <path d="M92 76 Q100 67 109 73" fill="none" stroke="${R.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
    <path d="M148 73 Q157 66 165 76" fill="none" stroke="${R.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
    <path d="M118 104 Q128 110 138 104" fill="none" stroke="${R.hairLight}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
  `
}

// ------------------------------------------------------------------ limbs

export function arm(shoulder, hand, { shade = false, handFill = R.skin } = {}) {
  const [sx, sy] = shoulder
  const [hx, hy] = hand
  const fill = shade ? R.mintShade : R.mint
  return `
    <path d="M${P(sx, sy)} L${P(hx, hy)}" stroke="${R.ink}" stroke-width="22" stroke-linecap="round"/>
    <path d="M${P(sx, sy)} L${P(hx, hy)}" stroke="${fill}" stroke-width="14" stroke-linecap="round"/>
    <path d="M${P(sx, sy)} L${P((sx + hx) / 2, (sy + hy) / 2)}" stroke="${R.mintLight}" stroke-width="4" stroke-linecap="round" opacity="0.4"/>
    <circle cx="${r(hx)}" cy="${r(hy)}" r="7.6" fill="${R.ink}"/>
    <circle cx="${r(hx)}" cy="${r(hy)}" r="5.2" fill="${handFill}"/>
    <path d="M${P(hx - 3, hy + 2)} L${P(hx + 3, hy + 3)}" stroke="${R.ink}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
  `
}

export function leg(hip, ankle, { shade = false } = {}) {
  return `
    <path d="M${P(hip[0], hip[1])} L${P(ankle[0], ankle[1])}" stroke="${R.ink}" stroke-width="19" stroke-linecap="round"/>
    <path d="M${P(hip[0], hip[1])} L${P(ankle[0], ankle[1])}" stroke="${shade ? R.pantsShade : R.pants}" stroke-width="12" stroke-linecap="round"/>
  `
}

export function shoe(x, y, { view = 'front', flip = 1 } = {}) {
  if (view === 'side') {
    const t = 16 * flip
    return `
      <path d="M${P(x - t * 0.7, y - 7)} Q${P(x - t * 0.95, y + 1)} ${P(x - t * 0.55, y + 5)} L${P(x + t * 0.5, y + 5)} Q${P(x + t, y + 4)} ${P(x + t, y - 1)} Q${P(x + t, y - 6)} ${P(x + t * 0.35, y - 7)} Z"
        fill="${R.shoe}" stroke="${R.ink}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M${P(x - t * 0.6, y + 3)} L${P(x + t * 0.85, y + 3)}" stroke="${R.sole}" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M${P(x - 2, y - 6)} Q${P(x + 4, y - 3)} ${P(x + 2, y + 1)}" fill="none" stroke="${R.shoeShade}" stroke-width="2.5" stroke-linecap="round"/>`
  }
  const wide = view === 'back' ? 13 : 15
  return `
    <ellipse cx="${x}" cy="${y}" rx="${wide}" ry="7" fill="${R.shoe}" stroke="${R.ink}" stroke-width="4"/>
    <path d="M${P(x - wide + 3, y + 3)} Q${P(x, y + 7)} ${P(x + wide - 3, y + 3)} L${P(x + wide - 3, y + 1)} Q${P(x, y + 5)} ${P(x - wide + 3, y + 1)} Z" fill="${R.sole}"/>
    <path d="M${P(x - 6, y - 4)} Q${P(x, y - 1)} ${P(x + 6, y - 4)}" fill="none" stroke="${R.shoeShade}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M${P(x - 4, y - 1)} Q${P(x, y + 2)} ${P(x + 4, y - 1)}" fill="none" stroke="${R.shoeShade}" stroke-width="2" stroke-linecap="round"/>`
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
        `<circle cx="${r(x + dx * radius)}" cy="${r(y + dy * radius)}" r="${r(Math.max(1.6, radius * 0.14))}" fill="${R.chip}"/>`
    )
    .join('')
  return `
    <circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${R.cookie}" stroke="${R.ink}" stroke-width="4.5"/>
    ${chips}
    <path d="M${P(x - radius * 0.5, y - radius * 0.5)} Q${P(x - radius * 0.25, y - radius * 0.7)} ${P(x, y - radius * 0.62)}" fill="none" stroke="${R.tooth}" stroke-width="2.5" stroke-linecap="round" opacity="0.55"/>
  `
}
