import type { PlacementInit } from '@shared/types'
import './placement.css'

const COOKIE_SVG = `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <circle cx="24" cy="24" r="20" fill="#e6b45f" stroke="#120c1c" stroke-width="4"/>
  <circle cx="16" cy="16.5" r="3.4" fill="#5b2f28"/>
  <circle cx="31" cy="18.5" r="3" fill="#5b2f28"/>
  <circle cx="25" cy="30" r="3.7" fill="#5b2f28"/>
  <circle cx="14" cy="29" r="2.6" fill="#5b2f28"/>
  <circle cx="34" cy="31" r="2.4" fill="#5b2f28"/>
  <path d="M12 21 Q14 12 22 9.5" fill="none" stroke="#f5ecd8" stroke-width="3" stroke-linecap="round" opacity=".55"/>
</svg>`

function template(info: PlacementInit): string {
  const monitor = info.totalDisplays > 1 ? `Monitor ${info.display.index} of ${info.totalDisplays}` : 'Your monitor'
  return `
  <div class="drop-ring" id="drop-ring">
    <span class="drop-ring-pulse"></span>
    <span class="drop-ring-core">${COOKIE_SVG}</span>
    <span class="drop-ring-tag">Drop snack</span>
  </div>
  <section class="placement-panel" id="placement-panel" role="dialog" aria-modal="true" aria-labelledby="placement-title" aria-describedby="placement-hint" tabindex="-1">
    <p class="placement-eyebrow">${monitor} · Snack placement</p>
    <h1 id="placement-title">Where should the snack go?</h1>
    <p class="placement-hint" id="placement-hint">Click anywhere on any monitor to drop a cookie there. ${info.petName} will scurry over and gobble it up. Press <kbd>Esc</kbd> or right-click to cancel.</p>
    <div class="placement-actions">
      <p class="placement-tip">Tip: try somewhere on the taskbar, or all the way across the desk.</p>
      <button class="placement-cancel" id="placement-cancel" type="button">Cancel <kbd>Esc</kbd></button>
    </div>
  </section>`
}

export async function mountPlacement(): Promise<void> {
  document.body.classList.add('placement-view')
  const root = document.getElementById('app')
  if (!root) throw new Error('Missing #app root.')

  const info = await window.grib.placement.init()
  root.innerHTML = template(info)

  const panel = document.getElementById('placement-panel')
  const ring = document.getElementById('drop-ring')
  const cancelBtn = document.getElementById('placement-cancel')
  let picked = false

  function place(x: number, y: number): void {
    if (picked) return
    picked = true
    window.grib.placement.pick({ displayId: info.display.id, x, y })
  }

  function cancel(): void {
    if (picked) return
    picked = true
    window.grib.placement.cancel()
  }

  function moveRing(x: number, y: number): void {
    if (!ring) return
    ring.style.left = `${x}px`
    ring.style.top = `${y}px`
  }

  window.addEventListener('pointermove', (event) => moveRing(event.clientX, event.clientY))
  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    if (panel && panel.contains(event.target as Node)) return
    event.preventDefault()
    place(event.clientX, event.clientY)
  })
  window.addEventListener('contextmenu', (event) => {
    event.preventDefault()
    cancel()
  })
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancel()
    }
  })
  cancelBtn?.addEventListener('click', () => cancel())

  panel?.focus({ preventScroll: true })
  moveRing(window.innerWidth / 2, window.innerHeight * 0.56)
}
