import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { settingsStore } from './settings'

describe('settings store', () => {
  const initial = settingsStore.getInitialState()
  beforeEach(() => {
    localStorage.clear()
    settingsStore.setState(initial, true)
  })
  afterEach(() => vi.restoreAllMocks())

  it('toggles and remembers mute', () => {
    settingsStore.getState().setMuted(true)
    expect(settingsStore.getState().muted).toBe(true)
    expect(JSON.parse(localStorage.getItem('sh-settings')!)).toEqual({ muted: true })
    settingsStore.getState().toggleMuted()
    expect(settingsStore.getState().muted).toBe(false)
  })

  it('still works when storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => settingsStore.getState().toggleMuted()).not.toThrow()
    expect(settingsStore.getState().muted).toBe(true)
  })
})
