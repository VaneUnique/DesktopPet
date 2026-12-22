import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC } from '@shared/ipc'
import type {
  Bridge,
  BubbleInit,
  CommandResult,
  CursorUpdate,
  DisplayInfo,
  PetDirective,
  PetInit,
  PetSnapshot,
  PetWindowBounds,
  PlacementInit,
  PlacementPick,
  Settings
} from '@shared/types'

function subscribe<T>(channel: string): (cb: (payload: T) => void) => () => void {
  return (cb) => {
    const listener = (_event: IpcRendererEvent, payload: T): void => cb(payload)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  }
}

const api: Bridge = {
  pet: {
    init: () => ipcRenderer.invoke(IPC.petInit) as Promise<PetInit>,
    updateWindow: (bounds: PetWindowBounds) => ipcRenderer.send(IPC.petUpdateWindow, bounds),
    setInteractive: (interactive: boolean) => ipcRenderer.send(IPC.petSetInteractive, interactive),
    snapshot: (snapshot: PetSnapshot) => ipcRenderer.send(IPC.petSnapshot, snapshot),
    openBubble: () => ipcRenderer.send(IPC.petOpenBubble),
    targetReached: () => ipcRenderer.send(IPC.petTargetReached),
    onCursor: subscribe<CursorUpdate>(IPC.petCursor),
    onDisplays: subscribe<DisplayInfo[]>(IPC.petDisplays),
    onDirective: subscribe<PetDirective>(IPC.petDirective)
  },
  bubble: {
    init: () => ipcRenderer.invoke(IPC.bubbleInit) as Promise<BubbleInit>,
    runCommand: (text: string) => ipcRenderer.invoke(IPC.bubbleCommand, text) as Promise<CommandResult>,
    setSize: (size: number) => ipcRenderer.invoke(IPC.bubbleSetSize, size) as Promise<CommandResult>,
    setFloorMode: (enabled: boolean) =>
      ipcRenderer.invoke(IPC.bubbleSetFloorMode, enabled) as Promise<CommandResult>,
    pickSpot: () => ipcRenderer.send(IPC.bubblePickSpot),
    close: () => ipcRenderer.send(IPC.bubbleClose),
    onSnapshot: subscribe<PetSnapshot>(IPC.bubbleSnapshot),
    onSettings: subscribe<Settings>(IPC.bubbleSettings)
  },
  placement: {
    init: () => ipcRenderer.invoke(IPC.placementInit) as Promise<PlacementInit>,
    pick: (pick: PlacementPick) => ipcRenderer.send(IPC.placementPick, pick),
    cancel: () => ipcRenderer.send(IPC.placementCancel)
  }
}

contextBridge.exposeInMainWorld('grib', api)
