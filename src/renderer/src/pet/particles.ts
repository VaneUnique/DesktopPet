// Lightweight canvas particles (hearts, sparks, cookie crumbs, floating Zs).
// Positions are CSS pixels local to the pet window.

type ParticleKind = 'heart' | 'spark' | 'crumb' | 'z' | 'note' | 'dust'

interface Particle {
  kind: ParticleKind
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  size: number
  rot: number
  vr: number
  color: string
  gravity: number
  drag: number
}

const INK = '#1b1025'
const MAX_PARTICLES = 70
const TAU = Math.PI * 2

export class Particles {
  private items: Particle[] = []

  private push(p: Omit<Particle, 'age'>): void {
    if (this.items.length >= MAX_PARTICLES) this.items.shift()
    this.items.push({ ...p, age: 0 })
  }

  clear(): void {
    this.items.length = 0
  }

  hearts(x: number, y: number, count = 5): void {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7
      const speed = 34 + Math.random() * 44
      this.push({
        kind: 'heart',
        x: x + (Math.random() - 0.5) * 34,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.85 + Math.random() * 0.35,
        size: 8 + Math.random() * 5,
        rot: (Math.random() - 0.5) * 0.5,
        vr: (Math.random() - 0.5) * 1.4,
        color: '#ff6f7d',
        gravity: -26,
        drag: 1.5
      })
    }
  }

  sparks(x: number, y: number, count = 5, color = '#d8ff4f'): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU + Math.random() * 0.5
      const speed = 46 + Math.random() * 62
      this.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.42 + Math.random() * 0.3,
        size: 5 + Math.random() * 4.5,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 6,
        color,
        gravity: 60,
        drag: 2.4
      })
    }
  }

  crumbs(x: number, y: number, count = 5): void {
    for (let i = 0; i < count; i++) {
      this.push({
        kind: 'crumb',
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 150,
        vy: -60 - Math.random() * 110,
        life: 0.55 + Math.random() * 0.35,
        size: 3 + Math.random() * 2.6,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 12,
        color: '#e6b45f',
        gravity: 640,
        drag: 0.6
      })
    }
  }

  zzz(x: number, y: number): void {
    this.push({
      kind: 'z',
      x,
      y,
      vx: 9 + Math.random() * 9,
      vy: -24 - Math.random() * 10,
      life: 1.7,
      size: 13 + Math.random() * 6,
      rot: (Math.random() - 0.5) * 0.3,
      vr: (Math.random() - 0.5) * 0.5,
      color: '#f4e6c5',
      gravity: -8,
      drag: 0.5
    })
  }

  note(x: number, y: number): void {
    this.push({
      kind: 'note',
      x,
      y,
      vx: (Math.random() - 0.5) * 46,
      vy: -42 - Math.random() * 26,
      life: 0.9,
      size: 14 + Math.random() * 5,
      rot: (Math.random() - 0.5) * 0.5,
      vr: (Math.random() - 0.5) * 2,
      color: '#d8ff4f',
      gravity: -16,
      drag: 1.1
    })
  }

  dust(x: number, y: number, count = 4): void {
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? -1 : 1
      this.push({
        kind: 'dust',
        x: x + dir * (4 + Math.random() * 10),
        y: y + (Math.random() - 0.5) * 4,
        vx: dir * (22 + Math.random() * 46),
        vy: -6 - Math.random() * 18,
        life: 0.32 + Math.random() * 0.22,
        size: 3.5 + Math.random() * 3.5,
        rot: 0,
        vr: 0,
        color: '#f4e6c5',
        gravity: 0,
        drag: 2.2
      })
    }
  }

  update(dt: number): void {
    for (const p of this.items) {
      p.age += dt
      const damping = Math.exp(-p.drag * dt)
      p.vx *= damping
      p.vy = p.vy * damping + p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.vr * dt
    }
    if (this.items.length > 0) {
      this.items = this.items.filter((p) => p.age < p.life)
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.items) {
      const t = p.age / p.life
      const alpha = t < 0.68 ? 1 : Math.max(0, 1 - (t - 0.68) / 0.32)
      if (alpha <= 0) continue
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      const s = p.size
      switch (p.kind) {
        case 'heart': {
          ctx.beginPath()
          ctx.moveTo(0, s * 0.38)
          ctx.bezierCurveTo(-s * 1.15, -s * 0.32, -s * 0.55, -s * 1.05, 0, -s * 0.42)
          ctx.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.15, -s * 0.32, 0, s * 0.38)
          ctx.closePath()
          ctx.fillStyle = p.color
          ctx.fill()
          ctx.lineWidth = 2.2
          ctx.lineJoin = 'round'
          ctx.strokeStyle = INK
          ctx.stroke()
          break
        }
        case 'spark': {
          ctx.beginPath()
          for (let i = 0; i < 8; i++) {
            const radius = i % 2 === 0 ? s : s * 0.36
            const angle = (i / 8) * TAU - Math.PI / 2
            const px = Math.cos(angle) * radius
            const py = Math.sin(angle) * radius
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.fillStyle = p.color
          ctx.fill()
          ctx.lineWidth = 2
          ctx.lineJoin = 'round'
          ctx.strokeStyle = INK
          ctx.stroke()
          break
        }
        case 'crumb': {
          ctx.beginPath()
          ctx.arc(0, 0, s, 0, TAU)
          ctx.fillStyle = p.color
          ctx.fill()
          ctx.lineWidth = 1.8
          ctx.strokeStyle = INK
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(s * 0.28, -s * 0.18, Math.max(0.9, s * 0.24), 0, TAU)
          ctx.fillStyle = '#5b2f28'
          ctx.fill()
          break
        }
        case 'z': {
          ctx.font = `900 ${s}px Bahnschrift, "Segoe UI", sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.lineWidth = 4
          ctx.lineJoin = 'round'
          ctx.strokeStyle = INK
          ctx.strokeText('Z', 0, 0)
          ctx.fillStyle = p.color
          ctx.fillText('Z', 0, 0)
          break
        }
        case 'note': {
          ctx.font = `700 ${s + 4}px "Segoe UI Symbol", "Segoe UI", sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.lineWidth = 3
          ctx.lineJoin = 'round'
          ctx.strokeStyle = INK
          ctx.strokeText('♪', 0, 0)
          ctx.fillStyle = p.color
          ctx.fillText('♪', 0, 0)
          break
        }
        case 'dust': {
          ctx.beginPath()
          ctx.arc(0, 0, s, 0, TAU)
          ctx.fillStyle = p.color
          ctx.globalAlpha = alpha * 0.7
          ctx.fill()
          break
        }
      }
      ctx.restore()
    }
  }
}
