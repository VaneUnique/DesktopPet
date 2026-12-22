/// <reference types="vite/client" />
import type { Bridge } from '@shared/types'

declare global {
  interface Window {
    /** Preload bridge exposed by src/preload/index.ts. */
    grib: Bridge
  }
}

export {}
