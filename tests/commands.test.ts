import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseCommand, type ParsedCommand } from '../src/shared/commands'

function parsed(input: string): ParsedCommand {
  const result = parseCommand(input)
  assert.equal(result.ok, true, `expected "${input}" to parse, got: ${result.ok ? '' : result.message}`)
  return result.ok ? result.command : (null as never)
}

function rejected(input: string): string {
  const result = parseCommand(input)
  assert.equal(result.ok, false, `expected "${input}" to be rejected, got: ${JSON.stringify(result)}`)
  return result.ok ? '' : result.message
}

describe('parseCommand — modes and actions', () => {
  it('understands follow commands', () => {
    for (const input of ['follow me', 'follow', 'Follow the cursor', 'come along', 'stick with me']) {
      assert.deepEqual(parsed(input), { kind: 'follow' }, input)
    }
  })

  it('understands stay commands and "stop following"', () => {
    for (const input of ['stay', 'stay put', 'wait here', 'Hold still!', 'stop following', 'stop chasing me']) {
      assert.deepEqual(parsed(input), { kind: 'stay' }, input)
    }
  })

  it('parses both dance variants', () => {
    assert.deepEqual(parsed('dance'), { kind: 'dance', variant: 1 })
    assert.deepEqual(parsed('dance 2'), { kind: 'dance', variant: 2 })
    assert.deepEqual(parsed('dance two'), { kind: 'dance', variant: 2 })
    assert.deepEqual(parsed('wild dance please'), { kind: 'dance', variant: 2 })
    assert.deepEqual(parsed('show me some moves'), { kind: 'dance', variant: 1 })
    assert.deepEqual(parsed('stop dancing'), { kind: 'stay' })
  })

  it('parses cheer and emote keywords', () => {
    for (const input of ['cheer', 'celebrate!', 'yay', 'wooo']) {
      assert.deepEqual(parsed(input), { kind: 'cheer' }, input)
    }
  })

  it('parses sleep and wake', () => {
    for (const input of ['sleep', 'go to sleep', 'take a nap', 'nap time', 'pass out']) {
      assert.deepEqual(parsed(input), { kind: 'sleep' }, input)
    }
    for (const input of ['wake up', 'wake', 'get up', 'rise and shine']) {
      assert.deepEqual(parsed(input), { kind: 'wake' }, input)
    }
  })

  it('parses snacks and "come here"', () => {
    for (const input of ['snack', 'cookie time', 'treat', 'nom nom']) {
      assert.deepEqual(parsed(input), { kind: 'snack' }, input)
    }
    for (const input of ['come here', 'come to me', 'over here', 'this way']) {
      assert.deepEqual(parsed(input), { kind: 'come' }, input)
    }
  })
})

describe('parseCommand — floor mode', () => {
  it('turns floor mode on', () => {
    for (const input of ['floor mode on', 'gravity on', 'turn on the floor', 'walk on the taskbar', 'sit on the floor', 'taskbar mode']) {
      assert.deepEqual(parsed(input), { kind: 'floor', enabled: true }, input)
    }
  })

  it('turns floor mode off', () => {
    for (const input of ['floor mode off', 'gravity off', 'turn off floor mode', 'float mode', 'float']) {
      assert.deepEqual(parsed(input), { kind: 'floor', enabled: false }, input)
    }
  })
})

describe('parseCommand — go to positions', () => {
  it('maps directions to positions', () => {
    assert.deepEqual(parsed('go to bottom right'), { kind: 'goto', position: 'bottom-right', monitor: undefined })
    assert.deepEqual(parsed('go to the top left corner'), { kind: 'goto', position: 'top-left', monitor: undefined })
    assert.deepEqual(parsed('move to upper right'), { kind: 'goto', position: 'top-right', monitor: undefined })
    assert.deepEqual(parsed('head to the lower left'), { kind: 'goto', position: 'bottom-left', monitor: undefined })
    assert.deepEqual(parsed('go to the top edge'), { kind: 'goto', position: 'top', monitor: undefined })
    assert.deepEqual(parsed('go to the bottom of the screen'), { kind: 'goto', position: 'bottom', monitor: undefined })
    assert.deepEqual(parsed('go to the left side'), { kind: 'goto', position: 'left', monitor: undefined })
    assert.deepEqual(parsed('go to the right edge'), { kind: 'goto', position: 'right', monitor: undefined })
    assert.deepEqual(parsed('go to the center'), { kind: 'goto', position: 'center', monitor: undefined })
    assert.deepEqual(parsed('meet me in the middle'), { kind: 'goto', position: 'center', monitor: undefined })
    assert.deepEqual(parsed('go south east'), { kind: 'goto', position: 'bottom-right', monitor: undefined })
  })

  it('accepts bare positions and punctuation', () => {
    assert.deepEqual(parsed('bottom right'), { kind: 'goto', position: 'bottom-right', monitor: undefined })
    assert.deepEqual(parsed('Grib, GO TO THE Bottom-Right!!'), { kind: 'goto', position: 'bottom-right', monitor: undefined })
    assert.deepEqual(parsed('top'), { kind: 'goto', position: 'top', monitor: undefined })
  })

  it('handles numbered and named monitors', () => {
    assert.deepEqual(parsed('go to monitor 2 top left'), { kind: 'goto', position: 'top-left', monitor: 2 })
    assert.deepEqual(parsed('go to the bottom right of monitor 2'), { kind: 'goto', position: 'bottom-right', monitor: 2 })
    assert.deepEqual(parsed('go to second screen bottom right'), { kind: 'goto', position: 'bottom-right', monitor: 2 })
    assert.deepEqual(parsed('go to the top of my 2nd display'), { kind: 'goto', position: 'top', monitor: 2 })
    assert.deepEqual(parsed('go to the left of the primary monitor'), { kind: 'goto', position: 'left', monitor: 'primary' })
    assert.deepEqual(parsed('go to the center of main screen'), { kind: 'goto', position: 'center', monitor: 'primary' })
    assert.deepEqual(parsed('go to monitor 3'), { kind: 'goto', position: 'center', monitor: 3 })
  })

  it('ignores articles that are not monitor numbers', () => {
    assert.deepEqual(parsed('go to the top of the screen'), { kind: 'goto', position: 'top', monitor: undefined })
    assert.deepEqual(parsed('go to the bottom of my screen'), { kind: 'goto', position: 'bottom', monitor: undefined })
  })
})

describe('parseCommand — pet packs', () => {
  it('switches between installed pets', () => {
    assert.deepEqual(parsed('pet grib'), { kind: 'pack', id: 'grib' })
    assert.deepEqual(parsed('switch to ravi'), { kind: 'pack', id: 'ravi' })
    assert.deepEqual(parsed('switch pet to grib'), { kind: 'pack', id: 'grib' })
    assert.deepEqual(parsed('use pack ravi'), { kind: 'pack', id: 'ravi' })
    assert.deepEqual(parsed('change to grib'), { kind: 'pack', id: 'grib' })
  })

  it('keeps normal commands intact', () => {
    assert.deepEqual(parsed('dance'), { kind: 'dance', variant: 1 })
    assert.deepEqual(parsed('stay'), { kind: 'stay' })
    assert.deepEqual(parsed('go to bottom right'), { kind: 'goto', position: 'bottom-right', monitor: undefined })
  })
})

describe('parseCommand — rejections', () => {
  it('asks for a command when the input is empty', () => {
    assert.match(rejected(''), /Type a command/)
    assert.match(rejected('   '), /Type a command/)
  })

  it('explains when a go command has no destination', () => {
    assert.match(rejected('go somewhere weird'), /couldn't find a spot/i)
    assert.match(rejected('move it'), /couldn't find a spot/i)
  })

  it('falls back to help for unknown text', () => {
    assert.match(rejected('purple banana'), /didn't catch that/i)
    assert.match(rejected('asdfghjkl'), /Try 'go to bottom right'/)
  })
})
