// Shared SVG drawing helpers for the final Grib art.
//
// Flat cel shading in the exact Ravi palette: bold dark-plum ink, one shade
// tone and one soft highlight. Every frame is drawn in the same raw space
// (see character.mjs FRAME_FIT) so the character stays on-model everywhere.

export const C = {
  ink: '#1b1025',
  body: '#4b2e63',
  bodyShade: '#352047',
  bodyLight: '#6f4a89',
  belly: '#f4e6c5',
  bellyShade: '#e7cf9e',
  lime: '#d8ff4f',
  mouth: '#2a122b',
  tongue: '#ff6f7d',
  bone: '#fff1d2',
  boneShade: '#e9d5a8',
  blush: '#ff7aa8',
  cookie: '#e6b45f',
  chip: '#5b2f28'
}

export const r = (n) => Math.round(n * 100) / 100

const P = (x, y) => `${r(x)} ${r(y)}`

export function tail({ from, c1, c2, tip }) {
  const d = `M${P(from[0], from[1])} C${P(c1[0], c1[1])} ${P(c2[0], c2[1])} ${P(tip[0], tip[1])}`
  let dx = tip[0] - c2[0]
  let dy = tip[1] - c2[1]
  const len = Math.hypot(dx, dy) || 1
  dx /= len
  dy /= len
  const px = -dy
  const py = dx
  const pt = (a, b) => P(tip[0] + dx * a + px * b, tip[1] + dy * a + py * b)
  // Spiky leaf tuft: long tip spike, two side spikes, notch at the base.
  const tuft = [pt(24, 0), pt(9, 10), pt(6, 4), pt(0, 11), pt(-4, 0), pt(0, -11), pt(6, -4), pt(9, -10)]
  const vein = `M${pt(-2, 0)} L${pt(19, 0)}`
  return `
    <path d="${d}" fill="none" stroke="${C.ink}" stroke-width="17" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${C.body}" stroke-width="10.5" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${C.bodyShade}" stroke-width="4" stroke-linecap="round" opacity="0.55" transform="translate(0 2.5)"/>
    <polygon points="${tuft.join(' ')}" fill="${C.lime}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="${vein}" fill="none" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
  `
}

export function arm(shoulder, hand, { claws = true, shade = false, elbow = null } = {}) {
  const [sx, sy] = shoulder
  const [hx, hy] = hand
  let dx = hx - sx
  let dy = hy - sy
  const len = Math.hypot(dx, dy) || 1
  dx /= len
  dy /= len
  const px = -dy
  const py = dx
  const fill = shade ? C.bodyShade : C.body
  // Optional elbow bend (e.g. holding the cookie up with elbows dropped).
  const pathD = elbow
    ? `M${P(sx, sy)} L${P(elbow[0], elbow[1])} L${P(hx, hy)}`
    : `M${P(sx, sy)} L${P(hx, hy)}`
  // Three bone claws fanning from the hand, centred on the arm direction.
  const clawLines = claws
    ? [-0.55, 0, 0.55]
        .map((spread) => {
          const ca = Math.cos(spread)
          const sa = Math.sin(spread)
          const ex = dx * ca - dy * sa
          const ey = dx * sa + dy * ca
          const bx = hx + ex * 6
          const by = hy + ey * 6
          const tx = hx + ex * 14
          const ty = hy + ey * 14
          return `<path d="M${P(bx, by)} L${P(tx, ty)}" stroke="${C.bone}" stroke-width="4.4" stroke-linecap="round"/>`
        })
        .join('')
    : ''
  const hi = shade || elbow
    ? ''
    : `<path d="M${P(sx + px * -3.4, sy + py * -3.4)} L${P(hx + px * -3.4, hy + py * -3.4)}" fill="none" stroke="${C.bodyLight}" stroke-width="4.5" stroke-linecap="round" opacity="0.65"/>`
  return `
    <path d="${pathD}" fill="none" stroke="${C.ink}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${pathD}" fill="none" stroke="${fill}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    ${hi}
    <circle cx="${r(hx)}" cy="${r(hy)}" r="10.5" fill="${C.ink}"/>
    <circle cx="${r(hx)}" cy="${r(hy)}" r="6.6" fill="${fill}"/>
    ${clawLines}
  `
}

export function foot({ x, y, rx = 19, ry = 9, toes = true }) {
  const toeClaws = toes
    ? [-6.5, 6.5]
        .map(
          (o) =>
            `<path d="M${P(x + o - 3, y + ry - 3.5)} Q${P(x + o, y + ry + 2.5)} ${P(x + o + 3, y + ry - 3.5)} Z" fill="${C.bone}" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/>`
        )
        .join('')
    : ''
  return `
    <ellipse cx="${r(x)}" cy="${r(y)}" rx="${rx}" ry="${ry}" fill="${C.body}" stroke="${C.ink}" stroke-width="5"/>
    <ellipse cx="${r(x - rx * 0.32)}" cy="${r(y - ry * 0.34)}" rx="${r(rx * 0.4)}" ry="${r(ry * 0.32)}" fill="${C.bodyLight}" opacity="0.55"/>
    ${toeClaws}
  `
}

export function horns(view) {
  // Short curved horns pointing up and outward: wide base, convex outer
  // edge, concave inner edge, tip at the landmark band once fitted.
  const left =
    view === 'side'
      ? 'M108 68 C88 62 74 54 72 40 C88 44 104 54 116 64 Z'
      : 'M104 68 C84 62 70 54 68 40 C84 44 102 54 114 64 Z'
  const right =
    view === 'side'
      ? 'M148 68 C168 62 182 54 184 40 C168 44 152 54 140 64 Z'
      : 'M152 68 C172 62 186 54 188 40 C172 44 154 54 142 64 Z'
  const shadeL =
    view === 'side'
      ? 'M100 62 C90 56 82 50 80 44 C90 48 100 55 105 61 Z'
      : 'M96 62 C86 56 78 50 76 44 C86 48 96 55 101 61 Z'
  const shadeR =
    view === 'side'
      ? 'M156 62 C166 56 174 50 176 44 C166 48 156 55 151 61 Z'
      : 'M160 62 C170 56 178 50 180 44 C170 48 160 55 155 61 Z'
  return `
    <path d="${left}" fill="${C.bone}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="${right}" fill="${C.bone}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>
    <path d="${shadeL}" fill="${C.boneShade}" opacity="0.85"/>
    <path d="${shadeR}" fill="${C.boneShade}" opacity="0.85"/>
  `
}

export function eye({ cx, cy, rx, ry, state = 'open', lookX = 0, lookY = 0 }) {
  if (state === 'blink') {
    return `
      <path d="M${P(cx - rx, cy - 1)} Q${P(cx, cy + 9)} ${P(cx + rx, cy - 1)}" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>
      <path d="M${P(cx - rx * 0.55, cy + 5)} L${P(cx - rx * 0.72, cy + 11)}" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
      <path d="M${P(cx + rx * 0.55, cy + 5)} L${P(cx + rx * 0.72, cy + 11)}" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
    `
  }
  if (state === 'sleep') {
    return `
      <path d="M${P(cx - rx, cy - 2)} Q${P(cx, cy + 8)} ${P(cx + rx, cy - 2)}" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M${P(cx - rx * 0.5, cy + 4)} L${P(cx - rx * 0.62, cy + 10)}" stroke="${C.ink}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M${P(cx + rx * 0.5, cy + 4)} L${P(cx + rx * 0.62, cy + 10)}" stroke="${C.ink}" stroke-width="2.8" stroke-linecap="round"/>
    `
  }
  if (state === 'happy') {
    return `<path d="M${P(cx - rx, cy + 5)} Q${P(cx, cy - 14)} ${P(cx + rx, cy + 5)}" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>`
  }
  const wide = state === 'wide'
  const sx = wide ? 1.12 : 1
  const sy = wide ? 1.12 : 1
  const prx = wide ? 3.4 : 4.9
  const pry = wide ? 5.4 : 11.5
  const lx = lookX
  const ly = lookY
  return `
    <ellipse cx="${cx}" cy="${cy}" rx="${r(rx * sx)}" ry="${r(ry * sy)}" fill="${C.lime}" stroke="${C.ink}" stroke-width="5.5"/>
    <ellipse cx="${r(cx + lx)}" cy="${r(cy + ly)}" rx="${prx}" ry="${pry}" fill="${C.ink}"/>
    <circle cx="${r(cx + lx - rx * 0.36)}" cy="${r(cy + ly - ry * 0.38)}" r="4" fill="${C.bone}"/>
    <circle cx="${r(cx + lx + rx * 0.3)}" cy="${r(cy + ly + ry * 0.32)}" r="1.9" fill="${C.bone}"/>
    <path d="M${P(cx - rx * sx, cy - 2)} Q${P(cx, cy - ry * sy - 3)} ${P(cx + rx * sx, cy - 2)}" fill="none" stroke="${C.ink}" stroke-width="6.5" stroke-linecap="round"/>
  `
}

export function mouth({ type = 'grin', cx = 128, cy = 156, scale = 1 }) {
  const fang = (x, len, w = 9) =>
    `<path d="M${P(x - w / 2, -5)} L${P(x + w / 2, -5)} L${P(x, -5 + len)} Z" fill="${C.bone}" stroke="${C.ink}" stroke-width="2.6" stroke-linejoin="round"/>`
  const shapes = {
    // Default resting face: mischievous closed-mouth grin with little fangs.
    grin: `
      <path d="M-28 -6 Q0 9 28 -6 Q16 15 0 16 Q-16 15 -28 -6 Z" fill="${C.mouth}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/>
      ${fang(-15, 13)}
      ${fang(11, 15)}
    `,
    open: `
      <path d="M-25 -7 Q0 3 25 -7 Q30 24 0 30 Q-30 24 -25 -7 Z" fill="${C.mouth}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/>
      <ellipse cx="0" cy="20" rx="12" ry="6.5" fill="${C.tongue}"/>
      ${fang(-14, 10, 8)}
      ${fang(13, 10, 8)}
    `,
    smile: `
      <path d="M-22 1 Q0 19 22 1" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M11 7 L20 8 L15.5 17 Z" fill="${C.bone}" stroke="${C.ink}" stroke-width="2.8" stroke-linejoin="round"/>
    `,
    tiny: `<path d="M-11 2 Q0 11 11 2" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round"/>`,
    puff: `
      <path d="M-9 4 Q0 10 9 4" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>
    `,
    o: `
      <ellipse cx="0" cy="4" rx="9" ry="11" fill="${C.mouth}" stroke="${C.ink}" stroke-width="4.5"/>
      <ellipse cx="0" cy="9.5" rx="4.4" ry="3" fill="${C.tongue}"/>
    `,
    sleepo: `
      <ellipse cx="0" cy="4" rx="6.5" ry="8" fill="${C.mouth}" stroke="${C.ink}" stroke-width="4"/>
      <ellipse cx="0" cy="8" rx="3" ry="2" fill="${C.tongue}"/>
    `,
    chomp: `
      <ellipse cx="0" cy="2" rx="20" ry="18" fill="${C.mouth}" stroke="${C.ink}" stroke-width="5"/>
      <ellipse cx="0" cy="12" rx="11" ry="5.5" fill="${C.tongue}"/>
      ${fang(-12, 9, 8)}
      ${fang(12, 9, 8)}
    `,
    wavy: `<path d="M-20 2 Q-12 -6 -4 2 T12 2 T24 0" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round"/>`
  }
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">${shapes[type] ?? shapes.grin}</g>`
}

export function cookie({ x, y, r: radius, bite = false }) {
  if (radius <= 0) return ''
  const chips = [
    [-0.38, -0.28],
    [0.3, -0.18],
    [0.05, 0.36],
    [-0.28, 0.24],
    [0.36, 0.3],
    [0.12, -0.42]
  ]
    .filter((_, i) => radius > 8 || i % 2 === 0)
    .map(
      ([dx, dy]) =>
        `<circle cx="${r(x + dx * radius)}" cy="${r(y + dy * radius)}" r="${r(Math.max(1.8, radius * 0.15))}" fill="${C.chip}"/>`
    )
    .join('')
  // A bite notch is cut with a belly-coloured disc: the cookie is held over
  // the cream belly patch, so the notch reads as cookie missing, not a disc.
  const notch = bite
    ? `<circle cx="${r(x + radius * 0.28)}" cy="${r(y - radius * 0.86)}" r="${r(radius * 0.52)}" fill="${C.belly}"/>`
    : ''
  return `
    <circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${C.cookie}" stroke="${C.ink}" stroke-width="4.5"/>
    ${chips}
    ${notch}
    <path d="M${P(x - radius * 0.52, y - radius * 0.42)} Q${P(x - radius * 0.28, y - radius * 0.64)} ${P(x - radius * 0.02, y - radius * 0.55)}" fill="none" stroke="${C.bone}" stroke-width="2.8" stroke-linecap="round" opacity="0.6"/>
  `
}
