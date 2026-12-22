import './global.css'

// Every window loads the same document and picks its view from ?view=...
const view = new URLSearchParams(window.location.search).get('view') ?? 'pet'

async function boot(): Promise<void> {
  switch (view) {
    case 'bubble': {
      const module = await import('./bubble')
      await module.mountBubble()
      break
    }
    case 'placement': {
      const module = await import('./placement')
      await module.mountPlacement()
      break
    }
    case 'target': {
      const module = await import('./target')
      module.mountTarget()
      break
    }
    default: {
      const module = await import('./pet')
      await module.mountPet()
      break
    }
  }
}

boot().catch((error) => {
  console.error('Renderer failed to start:', error instanceof Error ? (error.stack ?? error.message) : error)
  if (view === 'pet') return
  const root = document.getElementById('app')
  if (!root) return
  root.textContent = 'Grib hit a snag while loading this window. Close it and try again from the tray icon.'
  root.style.cssText =
    'padding:24px;color:#f5ecd8;font:600 14px/1.5 Bahnschrift, "Segoe UI", sans-serif;background:#1b1327;border:2px solid #f5ecd8;border-radius:18px;'
})
