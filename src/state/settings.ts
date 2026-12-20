import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

const STORAGE_KEY = 'sh-settings'

export type SettingsState = {
  muted: boolean
  setMuted(muted: boolean): void
  toggleMuted(): void
}

function readMuted(): boolean {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return typeof parsed === 'object' && parsed !== null && (parsed as { muted?: unknown }).muted === true
  } catch {
    return false
  }
}

function writeMuted(muted: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ muted }))
  } catch {
    // Storage blocked (private mode, quota): the setting just lasts for this visit.
  }
}

export const settingsStore = createStore<SettingsState>()((set, get) => ({
  muted: readMuted(),
  setMuted(muted) {
    set({ muted })
    writeMuted(muted)
  },
  toggleMuted() {
    get().setMuted(!get().muted)
  },
}))

export function useSettings<T>(selector: (state: SettingsState) => T): T {
  return useStore(settingsStore, selector)
}
