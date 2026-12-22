import type { CursorUpdate, DisplayInfo, PetDirective } from '@shared/types'
import { createPetEngine } from './engine'
import './pet.css'

export async function mountPet(): Promise<void> {
  document.body.classList.add('pet-view')
  const app = document.getElementById('app')
  const canvas = document.createElement('canvas')
  canvas.id = 'pet-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  ;(app ?? document.body).appendChild(canvas)

  const init = await window.grib.pet.init()
  const engine = await createPetEngine(init, canvas)
  engine.start()

  const api = window.grib.pet
  api.onCursor((update: CursorUpdate) => engine.onCursor(update))
  api.onDisplays((displays: DisplayInfo[]) => engine.onDisplays(displays))
  api.onDirective((directive: PetDirective) => engine.applyDirective(directive))

  window.addEventListener('beforeunload', () => engine.dispose())
}
