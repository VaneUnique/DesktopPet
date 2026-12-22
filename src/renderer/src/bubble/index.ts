import type { BubbleInit, CommandResult, PetSnapshot, Settings } from '@shared/types'
import './bubble.css'

const CHIPS: Array<{ label: string; command: string }> = [
  { label: 'Follow me', command: 'follow me' },
  { label: 'Stay put', command: 'stay' },
  { label: 'Dance', command: 'dance' },
  { label: 'Dance 2', command: 'dance 2' },
  { label: 'Snack', command: 'snack' },
  { label: 'Cheer', command: 'cheer' },
  { label: 'Nap', command: 'go to sleep' },
  { label: 'Wake up', command: 'wake up' }
]

const AVATAR_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" focusable="false">
  <rect width="64" height="64" fill="#d8ff4f"/>
  <circle cx="11" cy="55" r="17" fill="#b6e437"/>
  <circle cx="55" cy="10" r="12" fill="#f5ecd8" opacity=".5"/>
  <path d="M15 52 C13 31 23 19 32 19 C41 19 51 31 49 52 Z" fill="#4b2e63" stroke="#1b1025" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M21 23 L15 9 L28 16 Z" fill="#fff1d2" stroke="#1b1025" stroke-width="4.5" stroke-linejoin="round"/>
  <path d="M43 23 L49 9 L36 16 Z" fill="#fff1d2" stroke="#1b1025" stroke-width="4.5" stroke-linejoin="round"/>
  <ellipse cx="26" cy="34" rx="4" ry="6.4" fill="#d8ff4f" stroke="#1b1025" stroke-width="2.6"/>
  <ellipse cx="38" cy="34" rx="4" ry="6.4" fill="#d8ff4f" stroke="#1b1025" stroke-width="2.6"/>
  <circle cx="27" cy="35" r="1.6" fill="#1b1025"/>
  <circle cx="39" cy="35" r="1.6" fill="#1b1025"/>
  <path d="M25 45 Q32 51 39 45" fill="none" stroke="#1b1025" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M29 47.5 L31 51 L33 48 Z" fill="#fff1d2" stroke="#1b1025" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`

const COOKIE_SVG = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
  <circle cx="10" cy="10" r="8" fill="#e6b45f" stroke="#120c1c" stroke-width="2.2"/>
  <circle cx="7" cy="7.5" r="1.5" fill="#5b2f28"/>
  <circle cx="12.8" cy="8" r="1.3" fill="#5b2f28"/>
  <circle cx="10.5" cy="12.8" r="1.6" fill="#5b2f28"/>
  <circle cx="6" cy="12.4" r="1.1" fill="#5b2f28"/>
</svg>`

const RAVI_AVATAR_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" focusable="false">
  <rect width="64" height="64" fill="#d8ff4f"/>
  <circle cx="11" cy="55" r="17" fill="#b6e437"/>
  <circle cx="55" cy="10" r="12" fill="#f5ecd8" opacity=".5"/>
  <ellipse cx="17" cy="40" rx="4.2" ry="6" fill="#c68a5c" stroke="#241726" stroke-width="2.6"/>
  <ellipse cx="47" cy="40" rx="4.2" ry="6" fill="#c68a5c" stroke="#241726" stroke-width="2.6"/>
  <path d="M32 20 C42 20 48 27 48 36 C48 45 42 51 32 52 C22 51 16 45 16 36 C16 27 22 20 32 20 Z" fill="#c68a5c" stroke="#241726" stroke-width="3.4"/>
  <path d="M15 35 C13 24 21 16 32 16 C43 16 51 24 49 35 C46 33 45 30 44 27 C42 30 39 31 37 28 C35 31 32 31 30 28 C28 31 25 31 23 28 C21 30 18 32 17 36 Z" fill="#221a26" stroke="#241726" stroke-width="2.8" stroke-linejoin="round"/>
  <ellipse cx="25.5" cy="38" rx="4.4" ry="5.8" fill="#fff6ea" stroke="#241726" stroke-width="2"/>
  <ellipse cx="38.5" cy="38" rx="4.4" ry="5.8" fill="#fff6ea" stroke="#241726" stroke-width="2"/>
  <ellipse cx="25.5" cy="38.5" rx="3.4" ry="4.6" fill="#4a2c1e"/>
  <ellipse cx="38.5" cy="38.5" rx="3.4" ry="4.6" fill="#4a2c1e"/>
  <circle cx="26.8" cy="36.8" r="1.3" fill="#fff6ea"/>
  <circle cx="39.8" cy="36.8" r="1.3" fill="#fff6ea"/>
  <ellipse cx="21" cy="45" rx="3.4" ry="1.8" fill="#ff8fa3" opacity=".7"/>
  <ellipse cx="43" cy="45" rx="3.4" ry="1.8" fill="#ff8fa3" opacity=".7"/>
  <path d="M27 47 Q32 51.5 37 47" fill="none" stroke="#241726" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M23 52 Q32 58 41 52 L44 62 L20 62 Z" fill="#cfe4d6" stroke="#241726" stroke-width="2.6" stroke-linejoin="round"/>
</svg>`

const RAVIOLI_AVATAR_SVG = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" focusable="false">
  <rect width="64" height="64" fill="#d8ff4f"/>
  <circle cx="11" cy="55" r="17" fill="#b6e437"/>
  <circle cx="55" cy="10" r="12" fill="#f5ecd8" opacity=".5"/>
  <ellipse cx="16" cy="37" rx="3.6" ry="5.2" fill="#b57a52" stroke="#2a1c22" stroke-width="2.2"/>
  <ellipse cx="48" cy="37" rx="3.6" ry="5.2" fill="#b57a52" stroke="#2a1c22" stroke-width="2.2"/>
  <path d="M32 17 C42 17 48 24 48 34 C48 43 41 49 32 50 C23 49 16 43 16 34 C16 24 22 17 32 17 Z" fill="#b57a52" stroke="#2a1c22" stroke-width="2.8"/>
  <path d="M15 35 C13 24 20 15 32 15 C44 15 51 24 49 35 C47 33 46 30 45 27 C43 31 39 31 37 27 C35 31 31 31 29 27 C27 31 23 30 21 26 C19 29 16 32 15 35 Z" fill="#1c1519" stroke="#2a1c22" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M24 33 Q26 30.5 28.5 33 Q26 35 24 33 Z" fill="#f6ede2" stroke="#2a1c22" stroke-width="1.4"/>
  <path d="M35.5 33 Q38 30.5 40 33 Q38 35 35.5 33 Z" fill="#f6ede2" stroke="#2a1c22" stroke-width="1.4"/>
  <circle cx="26.4" cy="33" r="1.3" fill="#4a2a1c"/>
  <circle cx="37.6" cy="33" r="1.3" fill="#4a2a1c"/>
  <path d="M27 43 Q32 46.5 37 43" fill="none" stroke="#8c4a44" stroke-width="2" stroke-linecap="round"/>
  <path d="M23 49 Q32 55 41 49 L44 60 L20 60 Z" fill="#cfe2d6" stroke="#2a1c22" stroke-width="2.4" stroke-linejoin="round"/>
</svg>`

interface Preset {
  label: string
  value: number
}

function clampSize(value: number, limits: BubbleInit['limits']): number {
  return Math.round(Math.min(Math.max(value, limits.min), limits.max) * 100) / 100
}

function presetsFor(limits: BubbleInit['limits']): Preset[] {
  return [
    { label: 'Smol', value: clampSize(0.55, limits) },
    { label: 'Default', value: clampSize(limits.default, limits) },
    { label: 'Big', value: clampSize(1.0, limits) },
    { label: 'Menace', value: clampSize(1.35, limits) }
  ]
}

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id)
  if (!element) throw new Error(`Console element #${id} is missing.`)
  return element as T
}

function template(init: BubbleInit): string {
  const presets = presetsFor(init.limits)
    .map(
      (preset) =>
        `<button class="preset" type="button" data-value="${preset.value}" aria-pressed="false">` +
        `<strong>${preset.label}</strong><span>${preset.value.toFixed(2)}×</span></button>`
    )
    .join('')

  const chips = CHIPS.map(
    (chip) =>
      `<button class="chip" type="button" data-command="${chip.command}">${chip.label}</button>`
  ).join('')

  const avatars: Record<string, string> = { ravi: RAVI_AVATAR_SVG, ravioli: RAVIOLI_AVATAR_SVG }
  const avatar = avatars[init.petId] ?? AVATAR_SVG

  const hint = init.shortcut
    ? `<kbd>${init.shortcut}</kbd> toggles console`
    : 'Reopen me from the tray icon'

  return `
  <main class="console-card" aria-label="${init.petName} console">
    <header class="console-head">
      <div class="avatar" aria-hidden="true">${avatar}</div>
      <div class="head-titles">
        <p class="eyebrow">Pet console</p>
        <h1>${init.petName}</h1>
      </div>
      <span class="status" id="status" data-kind="calm"><i class="status-dot"></i><span id="status-text">Waking up</span></span>
      <button class="icon-btn" id="close-btn" type="button" aria-label="Close console" title="Close console">×</button>
    </header>

    <div class="ticker">
      <span class="ticker-mode" id="ticker-mode">Finding ${init.petName}…</span>
      <span class="ticker-coords" id="ticker-coords">Locating monitor…</span>
    </div>

    <section aria-labelledby="cmd-label">
      <label class="field-label" id="cmd-label" for="cmd-input">Tell ${init.petName} what to do</label>
      <form class="cmd-row" id="cmd-form" autocomplete="off">
        <input class="cmd-input" id="cmd-input" name="command" type="text" placeholder="go to bottom right" maxlength="120" spellcheck="false" aria-describedby="feedback" />
        <button class="btn btn-primary" type="submit">Send</button>
      </form>
      <div class="chips" role="group" aria-label="Quick commands">${chips}</div>
      <p class="feedback" id="feedback" role="status" aria-live="polite" data-state="idle">Try “go to bottom right”, “dance 2”, or grab a quick action.</p>
    </section>

    <hr class="rule" />

    <section aria-labelledby="size-label">
      <div class="size-head">
        <label class="size-title" id="size-label" for="size-range">Size</label>
        <output class="size-value" id="size-value" for="size-range">${init.settings.size.toFixed(2)}×</output>
      </div>
      <input class="size-range" id="size-range" type="range" min="${init.limits.min}" max="${init.limits.max}" step="0.01" value="${init.settings.size}" />
      <div class="size-ticks" aria-hidden="true">
        <span>${init.limits.min.toFixed(2)}× smol</span>
        <span>${init.limits.default.toFixed(2)}× default</span>
        <span>${init.limits.max.toFixed(2)}× menace</span>
      </div>
      <div class="presets" id="presets" role="group" aria-label="Size presets">${presets}</div>
    </section>

    <section class="floor-row">
      <div class="floor-copy">
        <strong id="floor-label">Floor mode</strong>
        <span id="floor-hint">Walks the taskbar instead of floating.</span>
      </div>
      <label class="switch" title="Toggle floor mode">
        <input id="floor-toggle" type="checkbox" role="switch" aria-labelledby="floor-label" aria-describedby="floor-hint" />
        <span class="switch-track"></span>
      </label>
    </section>

    <footer class="console-foot">
      <span class="foot-hint" id="foot-hint">${hint}</span>
      <button class="btn btn-coral" id="pick-btn" type="button">${COOKIE_SVG}Pick a snack spot</button>
    </footer>
  </main>`
}

function statusFor(snapshot: PetSnapshot): { label: string; kind: 'calm' | 'active' | 'sleep' } {
  switch (snapshot.action) {
    case 'idle':
      return { label: snapshot.mode === 'follow' ? 'Shadowing you' : 'Chilling', kind: 'calm' }
    case 'settle':
      return { label: 'Chasing cursor', kind: 'active' }
    case 'goto':
      return { label: snapshot.animation === 'move_back' ? 'Sneaking over' : 'On a mission', kind: 'active' }
    case 'dance':
      return { label: snapshot.animation === 'dance_2' ? 'Chaos dance' : 'Dancing', kind: 'active' }
    case 'drag':
      return { label: 'Being carried', kind: 'active' }
    case 'thrown':
      return { label: 'Airborne', kind: 'active' }
    case 'sleep':
      return { label: 'Asleep', kind: 'sleep' }
    case 'oneShot': {
      const labels: Record<string, string> = {
        snack_eat: 'Snacking',
        pat: 'Getting pats',
        poke: 'Poked!',
        wave: 'Waving',
        cheer: 'Cheering',
        land: 'Landed',
        spawn: 'Hatching',
        fall: 'Falling'
      }
      return { label: labels[snapshot.animation] ?? 'Up to something', kind: 'active' }
    }
    default:
      return { label: 'Idle', kind: 'calm' }
  }
}

export async function mountBubble(): Promise<void> {
  document.body.classList.add('bubble-view')
  const root = document.getElementById('app')
  if (!root) throw new Error('Missing #app root.')

  const init = await window.grib.bubble.init()
  document.title = `${init.petName} console`
  root.innerHTML = template(init)

  const statusEl = byId<HTMLElement>('status')
  const statusText = byId<HTMLElement>('status-text')
  const tickerMode = byId<HTMLElement>('ticker-mode')
  const tickerCoords = byId<HTMLElement>('ticker-coords')
  const closeBtn = byId<HTMLButtonElement>('close-btn')
  const form = byId<HTMLFormElement>('cmd-form')
  const input = byId<HTMLInputElement>('cmd-input')
  const feedback = byId<HTMLParagraphElement>('feedback')
  const slider = byId<HTMLInputElement>('size-range')
  const sizeValue = byId<HTMLOutputElement>('size-value')
  const presetsEl = byId<HTMLElement>('presets')
  const floorToggle = byId<HTMLInputElement>('floor-toggle')
  const pickBtn = byId<HTMLButtonElement>('pick-btn')

  let lastSliderInput = -10000
  let sizeTimer: number | undefined

  function showSize(size: number): void {
    slider.value = String(size)
    sizeValue.textContent = `${size.toFixed(2)}×`
    slider.setAttribute('aria-valuetext', `${size.toFixed(2)} times normal size`)
    const span = Math.max(0.0001, init.limits.max - init.limits.min)
    const percent = ((size - init.limits.min) / span) * 100
    slider.style.setProperty('--fill', `${Math.min(100, Math.max(0, percent))}%`)
    for (const button of presetsEl.querySelectorAll<HTMLButtonElement>('.preset')) {
      const active = Math.abs(Number(button.dataset.value) - size) < 0.011
      button.setAttribute('aria-pressed', active ? 'true' : 'false')
    }
  }

  function showFeedback(result: CommandResult): void {
    feedback.textContent = result.message
    feedback.dataset.state = result.ok ? 'ok' : 'error'
    feedback.classList.remove('pop')
    void feedback.offsetWidth
    feedback.classList.add('pop')
  }

  async function runCommand(text: string): Promise<void> {
    try {
      showFeedback(await window.grib.bubble.runCommand(text))
    } catch (error) {
      console.error('Command failed:', error)
      showFeedback({ ok: false, message: `${init.petName} did not hear that. Try again in a moment.` })
    }
  }

  async function applySize(size: number, announce: boolean): Promise<void> {
    showSize(size)
    if (sizeTimer !== undefined) window.clearTimeout(sizeTimer)
    sizeTimer = undefined
    try {
      const result = await window.grib.bubble.setSize(size)
      if (announce) showFeedback(result)
    } catch (error) {
      console.error('Size change failed:', error)
    }
  }

  function renderSnapshot(snapshot: PetSnapshot): void {
    const status = statusFor(snapshot)
    statusEl.dataset.kind = status.kind
    statusText.textContent = status.label
    tickerMode.textContent = snapshot.mode === 'follow' ? 'Following cursor' : 'Staying put'
    const monitor =
      snapshot.displayCount > 1
        ? `Monitor ${Math.max(1, snapshot.displayIndex)} of ${snapshot.displayCount}`
        : 'Monitor 1'
    tickerCoords.textContent = `${monitor} · x ${Math.round(snapshot.anchor.x)} y ${Math.round(snapshot.anchor.y)}`
  }

  function applySettings(settings: Settings): void {
    floorToggle.checked = settings.floorMode
    // Do not fight the thumb while the user is dragging the slider.
    if (performance.now() - lastSliderInput > 250) showSize(settings.size)
  }

  // Size slider.
  slider.addEventListener('input', () => {
    lastSliderInput = performance.now()
    const value = Number(slider.value)
    showSize(value)
    if (sizeTimer !== undefined) window.clearTimeout(sizeTimer)
    sizeTimer = window.setTimeout(() => {
      sizeTimer = undefined
      void applySize(Number(slider.value), false)
    }, 80)
  })
  slider.addEventListener('change', () => {
    lastSliderInput = performance.now()
    void applySize(Number(slider.value), true)
  })

  presetsEl.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.preset')
    if (!button) return
    lastSliderInput = performance.now()
    void applySize(Number(button.dataset.value), true)
  })

  // Floor mode.
  floorToggle.addEventListener('change', () => {
    const desired = floorToggle.checked
    void window.grib.bubble
      .setFloorMode(desired)
      .then((result) => {
        if (!result.ok) floorToggle.checked = !desired
        showFeedback(result)
      })
      .catch((error) => {
        console.error('Floor mode change failed:', error)
      })
  })

  // Commands.
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) {
      showFeedback({
        ok: false,
        message: "Type a command first. Try 'dance' or 'go to bottom right'."
      })
      input.focus()
      return
    }
    input.value = ''
    void runCommand(text)
    input.focus()
  })

  root.querySelector<HTMLElement>('.chips')?.addEventListener('click', (event) => {
    const chip = (event.target as HTMLElement).closest<HTMLButtonElement>('.chip')
    if (!chip) return
    void runCommand(chip.dataset.command ?? chip.textContent ?? '')
  })

  // Close & snack placement.
  closeBtn.addEventListener('click', () => window.grib.bubble.close())
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      window.grib.bubble.close()
    }
  })
  window.addEventListener('focus', () => {
    input.focus({ preventScroll: true })
    input.select()
  })
  pickBtn.addEventListener('click', () => window.grib.bubble.pickSpot())

  // Live state.
  window.grib.bubble.onSnapshot(renderSnapshot)
  window.grib.bubble.onSettings(applySettings)

  showSize(init.settings.size)
  floorToggle.checked = init.settings.floorMode
  if (init.snapshot) renderSnapshot(init.snapshot)
  input.focus({ preventScroll: true })
}
