/** IPC channel names shared by the main process, preload bridge and renderers. */
export const IPC = {
  // Pet window (renderer -> main).
  petInit: 'pet:init',
  petUpdateWindow: 'pet:update-window',
  petSetInteractive: 'pet:set-interactive',
  petSnapshot: 'pet:snapshot',
  petOpenBubble: 'pet:open-bubble',
  petTargetReached: 'pet:target-reached',
  // Main -> pet window.
  petCursor: 'pet:cursor',
  petDisplays: 'pet:displays',
  petDirective: 'pet:directive',
  // Console bubble.
  bubbleInit: 'bubble:init',
  bubbleCommand: 'bubble:command',
  bubbleSetSize: 'bubble:set-size',
  bubbleSetFloorMode: 'bubble:set-floor-mode',
  bubblePickSpot: 'bubble:pick-spot',
  bubbleClose: 'bubble:close',
  bubbleSnapshot: 'bubble:snapshot',
  bubbleSettings: 'bubble:settings',
  // Placement overlays.
  placementInit: 'placement:init',
  placementPick: 'placement:pick',
  placementCancel: 'placement:cancel'
} as const
