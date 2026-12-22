import type { PetPosition } from './types'

export type MonitorRef = number | 'primary'

export type ParsedCommand =
  | { kind: 'follow' }
  | { kind: 'stay' }
  | { kind: 'dance'; variant: 1 | 2 }
  | { kind: 'cheer' }
  | { kind: 'sleep' }
  | { kind: 'wake' }
  | { kind: 'snack' }
  | { kind: 'come' }
  | { kind: 'goto'; position: PetPosition; monitor?: MonitorRef }
  | { kind: 'pack'; id: string }
  | { kind: 'floor'; enabled: boolean }

export type ParseResult =
  | { ok: true; command: ParsedCommand }
  | { ok: false; message: string }

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  first: 1,
  two: 2,
  second: 2,
  three: 3,
  third: 3,
  four: 4,
  fourth: 4,
  five: 5,
  fifth: 5,
  six: 6,
  sixth: 6
}

const POSITION_WORDS = new Set([
  'top',
  'upper',
  'bottom',
  'lower',
  'left',
  'right',
  'center',
  'centre',
  'middle',
  'north',
  'south',
  'east',
  'west',
  'corner',
  'side',
  'edge'
])

function parseNumber(word: string): number | null {
  const lower = word.toLowerCase()
  if (/^\d+$/.test(lower)) return Number.parseInt(lower, 10)
  const ordinal = lower.match(/^(\d+)(?:st|nd|rd|th)$/)
  if (ordinal) return Number.parseInt(ordinal[1], 10)
  return NUMBER_WORDS[lower] ?? null
}

function extractMonitor(text: string): { monitor?: MonitorRef; rest: string } {
  let monitor: MonitorRef | undefined
  let rest = text

  const primaryMatch = rest.match(/\b(?:main|primary)\s+(?:monitor|screen|display)\b/)
  if (primaryMatch) {
    monitor = 'primary'
    rest = rest.replace(primaryMatch[0], ' ')
  }

  const after = rest.match(
    /\b(?:monitor|screen|display)\s+(?:number\s+)?([a-z0-9]+)\b/
  )
  if (after) {
    const n = parseNumber(after[1])
    if (n !== null) {
      monitor = n
      rest = rest.replace(after[0], ' ')
    }
  }

  if (monitor === undefined) {
    const before = rest.match(
      /\b([a-z0-9]+)\s+(?:monitor|screen|display)\b/
    )
    if (before) {
      const n = parseNumber(before[1])
      if (n !== null) {
        monitor = n
        rest = rest.replace(before[0], ' ')
      }
    }
  }

  return { monitor, rest }
}

function extractPosition(text: string): PetPosition | null {
  const top = /\b(?:top|upper|north)\b/.test(text)
  const bottom = /\b(?:bottom|lower|south)\b/.test(text)
  const left = /\b(?:left|west)\b/.test(text)
  const right = /\b(?:right|east)\b/.test(text)
  const center = /\b(?:center|centre|middle)\b/.test(text)

  if (top && left) return 'top-left'
  if (top && right) return 'top-right'
  if (bottom && left) return 'bottom-left'
  if (bottom && right) return 'bottom-right'
  if (center) return 'center'
  if (top) return 'top'
  if (bottom) return 'bottom'
  if (left) return 'left'
  if (right) return 'right'
  return null
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[-_/]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const HELP =
  "Try 'go to bottom right', 'follow me', 'dance', 'snack', 'stay', or 'go to monitor 2 top left'."

export function parseCommand(input: string): ParseResult {
  const raw = input.trim()
  const text = normalize(input)

  if (!text) {
    return { ok: false, message: "Type a command first. Try 'dance' or 'go to bottom right'." }
  }

  // Floor / gravity mode.
  if (
    /\b(?:floor|gravity)\s+(?:mode\s+)?(?:off|disable|disabled)\b/.test(text) ||
    /\b(?:turn|switch|stop)\s+(?:off|down)\s+(?:the\s+)?(?:floor|gravity)(?:\s+mode)?\b/.test(text) ||
    /\b(?:float|floaty)\s+mode\b/.test(text) ||
    /^(?:float|fly|hover)$/.test(text)
  ) {
    return { ok: true, command: { kind: 'floor', enabled: false } }
  }
  if (
    /\b(?:floor|gravity)\s+(?:mode\s+)?(?:on|enable|enabled)\b/.test(text) ||
    /\b(?:turn|switch|put)\s+(?:on\s+)?(?:the\s+)?(?:floor|gravity)(?:\s+mode)?\b/.test(text) ||
    /\b(?:floor|taskbar)\s+mode\b/.test(text) ||
    /\b(?:stand|sit|walk|run|live|be)\s+on\s+(?:the\s+)?(?:floor|taskbar)\b/.test(text)
  ) {
    return { ok: true, command: { kind: 'floor', enabled: true } }
  }

  // Wake / sleep.
  if (/\b(?:wake\s+up|wake|get\s+up|rise\s+and\s+shine)\b/.test(text)) {
    return { ok: true, command: { kind: 'wake' } }
  }
  if (/\b(?:go\s+to\s+sleep|sleep|nap|take\s+a\s+nap|pass\s+out|crash\s+out)\b/.test(text)) {
    return { ok: true, command: { kind: 'sleep' } }
  }

  // Cheer.
  if (/\b(?:cheer|celebrate|hooray|woo+|yay)\b/.test(text)) {
    return { ok: true, command: { kind: 'cheer' } }
  }

  // Stay stills / stop following. Checked before "follow" so "stop following" works.
  if (
    /^(?:stay|stay here|stay there|stay put|wait|wait here|wait there|hold still|freeze|cancel|never mind)$/.test(text) ||
    /^(?:stop|quit)\s+(?:following|chasing|moving|running|dancing)(?:\s+me)?$/.test(text) ||
    /^(?:stop|stay)$/.test(text)
  ) {
    return { ok: true, command: { kind: 'stay' } }
  }

  // Follow.
  if (
    /\bfollow(?:\s+(?:me|the\s+cursor|cursor|us))?\b/.test(text) ||
    /\b(?:tag\s+along|come\s+along|come\s+with\s+me|stick\s+with\s+me)\b/.test(text)
  ) {
    return { ok: true, command: { kind: 'follow' } }
  }

  // Dance.
  if (/\bdanc(?:e|ing)\b/.test(text) || /\b(?:boogie|bust\s+(?:a|some)\s+moves?|get\s+down|show\s+me\s+some\s+moves?)\b/.test(text)) {
    const variant = /\b(?:2|two|second|wild|spin|spinny|chaos|second one)\b/.test(text) ? 2 : 1
    return { ok: true, command: { kind: 'dance', variant } }
  }

  // Switch pet pack ("pet grib", "switch to ravi", ...).
  const packMatch =
    text.match(/^(?:switch|change)\s+(?:the\s+)?(?:pet|pack)?\s*(?:to\s+)?([a-z0-9]+)$/) ??
    text.match(/^(?:use|load|be)\s+(?:the\s+)?(?:pet|pack)\s+([a-z0-9]+)$/) ??
    text.match(/^(?:pet|pack)\s+([a-z0-9]+)$/)
  if (packMatch) {
    return { ok: true, command: { kind: 'pack', id: packMatch[1] } }
  }

  // Monitor + position extraction.
  const { monitor, rest } = extractMonitor(text)
  const position = extractPosition(rest)

  const goVerb = /\b(?:go|goes|move|walk|run|hop|head|get|send|take|zoom|scurry|scoot|meet|place|put|park|position|stand|sit|chill|hang|drop|toss|throw|be)\b/.test(rest)
  const tokens = rest.split(' ').filter(Boolean)
  const filler = new Set(['to', 'at', 'on', 'in', 'of', 'the', 'a', 'an', 'my', 'please', 'grib', 'it', 'over', 'into', 'spot', 'there', 'here'])
  const barePosition = tokens.length > 0 && tokens.every((t) => POSITION_WORDS.has(t) || filler.has(t))

  if (position && (goVerb || monitor !== undefined || barePosition)) {
    return { ok: true, command: { kind: 'goto', position, monitor } }
  }
  if (monitor !== undefined && goVerb) {
    return { ok: true, command: { kind: 'goto', position: 'center', monitor } }
  }

  // Come here (near the cursor).
  if (/\b(?:come\s+here|come\s+to\s+me|come\s+over(?:\s+here)?|over\s+here|this\s+way|come)\b/.test(text)) {
    return { ok: true, command: { kind: 'come' } }
  }

  // Random snack.
  if (/\b(?:snack|treat|cookie|biscuit|nom\s+nom)\b/.test(text)) {
    return { ok: true, command: { kind: 'snack' } }
  }

  if (goVerb) {
    return {
      ok: false,
      message: `I couldn't find a spot in “${raw}”. Try 'go to bottom right', 'go to center', or 'go to monitor 2 top left'.`
    }
  }

  return { ok: false, message: `Didn't catch that. ${HELP}` }
}
