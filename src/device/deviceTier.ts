export type DeviceTier = 'high' | 'low'

export type DeviceEnv = { width: number; maxTouchPoints: number; hardwareConcurrency: number }

export function getDeviceTier(env: DeviceEnv): DeviceTier {
  const smallTouchScreen = env.maxTouchPoints > 0 && env.width < 768
  return smallTouchScreen || env.hardwareConcurrency <= 4 ? 'low' : 'high'
}

export function readDeviceTier(): DeviceTier {
  return getDeviceTier({
    width: window.innerWidth,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    // Some browsers hide the core count; assume a capable machine then.
    hardwareConcurrency: navigator.hardwareConcurrency || 8,
  })
}
