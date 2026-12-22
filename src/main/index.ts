import { app, dialog } from 'electron'
import { GribController } from './controller'

// One Grib per desktop: a second launch just opens the console.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  let controller: GribController | null = null

  app.on('second-instance', () => {
    controller?.focus()
  })

  // Closing every window must not end the app; Grib lives in the tray until "Quit Grib".
  app.on('window-all-closed', () => {
    // Intentionally empty.
  })

  app.on('before-quit', () => {
    controller?.dispose()
  })

  app.whenReady().then(async () => {
    controller = new GribController()
    try {
      await controller.start()
    } catch (error) {
      console.error('Grib failed to start:', error)
      dialog.showErrorBox(
        'Grib could not start',
        error instanceof Error ? error.message : 'An unknown error occurred while loading the pet pack.'
      )
      app.exit(1)
    }
  })
}
