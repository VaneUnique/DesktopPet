import type { BrowserWindow } from 'electron'
import { join } from 'node:path'

export type ViewName = 'pet' | 'bubble' | 'placement' | 'target'

/** Loads one of the renderer views, both in electron-vite dev and in packaged builds. */
export async function loadView(
  win: BrowserWindow,
  view: ViewName,
  params: Record<string, string> = {}
): Promise<void> {
  const search = new URLSearchParams({ view, ...params }).toString()
  const devServer = process.env['ELECTRON_RENDERER_URL']
  if (devServer) {
    const url = new URL(devServer)
    url.search = search
    await win.loadURL(url.toString())
    return
  }
  await win.loadFile(join(__dirname, '../renderer/index.html'), { search })
}
