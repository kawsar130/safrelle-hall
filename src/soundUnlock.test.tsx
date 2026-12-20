import { fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const audio = vi.hoisted(() => ({ running: false, unlock: vi.fn() }))
vi.mock('./audio/sound', () => ({
  sound: {
    unlock: audio.unlock,
    running: () => audio.running,
    play() {},
    setMuted() {},
    unlocked: () => true,
  },
}))
vi.mock('./stage/StageCanvas', () => ({ StageCanvas: () => null }))
vi.mock('./device/webgl', () => ({ isWebGLAvailable: () => true }))

beforeEach(() => {
  audio.running = false
  audio.unlock.mockClear()
})

describe('sound unlock in the app', () => {
  it('tries on pointerup and click too, and stops listening once the sound is running', () => {
    render(<App />)
    fireEvent.pointerDown(document.body)
    fireEvent.pointerUp(document.body)
    fireEvent.click(document.body)
    expect(audio.unlock).toHaveBeenCalledTimes(3)
    audio.running = true
    fireEvent.keyDown(document.body)
    expect(audio.unlock).toHaveBeenCalledTimes(4)
    fireEvent.click(document.body)
    fireEvent.pointerUp(document.body)
    expect(audio.unlock).toHaveBeenCalledTimes(4)
  })

  it('stops listening when the app unmounts', () => {
    const { unmount } = render(<App />)
    unmount()
    fireEvent.click(document.body)
    fireEvent.pointerDown(document.body)
    expect(audio.unlock).not.toHaveBeenCalled()
  })
})
