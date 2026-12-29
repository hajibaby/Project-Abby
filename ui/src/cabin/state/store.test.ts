import { afterEach, describe, expect, it, vi } from 'vitest'

/** A browser's storage holding what an earlier WestPlay saved (and the page around it, outside WestPlay). */
function savedStorage(state: unknown, version = 1) {
  vi.stubGlobal('window', {})
  vi.stubGlobal('location', { search: '' })
  const items = new Map([['westplay.cabin', JSON.stringify({ state, version })]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('the saved Settings choices', () => {
  it('come back as they were', async () => {
    vi.stubGlobal(
      'localStorage',
      savedStorage({
        dashboardWidgets: { nowPlaying: false, destination: true, weather: false },
        albumArt: false,
        hours24: false,
      }),
    )
    const { useCabin } = await import('./store')
    expect(useCabin.getState().hours24).toBe(false)
    expect(useCabin.getState().dashboardWidgets).toEqual({ nowPlaying: false, destination: true, weather: false })
    expect(useCabin.getState().albumArt).toBe(false)
  })

  it('keep a widget shown unless it was turned off, and ignore what isn’t a choice', async () => {
    vi.stubGlobal(
      'localStorage',
      savedStorage({ dashboardWidgets: { weather: false, nowPlaying: 'no' }, albumArt: 'off' }),
    )
    const { useCabin } = await import('./store')
    expect(useCabin.getState().dashboardWidgets).toEqual({ nowPlaying: true, destination: true, weather: false })
    expect(useCabin.getState().albumArt).toBe(true)
  })

  it('keep Reduce Transparency as it was, off when it wasn’t saved or isn’t a choice', async () => {
    vi.stubGlobal('localStorage', savedStorage({ reduceTransparency: true }))
    const { useCabin } = await import('./store')
    expect(useCabin.getState().reduceTransparency).toBe(true)
    vi.resetModules()
    vi.stubGlobal('localStorage', savedStorage({ reduceTransparency: 'yes' }))
    const again = await import('./store')
    expect(again.useCabin.getState().reduceTransparency).toBe(false)
  })

  it('are all on when nothing was saved (an earlier WestPlay)', async () => {
    vi.stubGlobal('localStorage', savedStorage({ appearanceMode: 'dark' }))
    const { useCabin } = await import('./store')
    expect(useCabin.getState().dashboardWidgets).toEqual({ nowPlaying: true, destination: true, weather: true })
    expect(useCabin.getState().albumArt).toBe(true)
    expect(useCabin.getState().hours24).toBe(true)
    expect(useCabin.getState().appearanceMode).toBe('dark')
  })
})

describe('starting up', () => {
  const maps = { route: { kind: 'app', app: 'maps' }, recents: ['maps'], base: 'home' }

  it('opens the Dashboard after the intro, whatever was open last', async () => {
    vi.stubGlobal('localStorage', savedStorage({ navigation: maps }, 3))
    const { useCabin } = await import('./store')
    const { CONNECTING_MS } = await import('./power')
    useCabin.getState().powerEvent({ type: 'electrics', on: true, at: 0 })
    expect(useCabin.getState().navigation.route).toEqual({ kind: 'app', app: 'maps' })
    useCabin.getState().powerEvent({ type: 'tick', at: CONNECTING_MS })
    expect(useCabin.getState().power.phase).toBe('on')
    expect(useCabin.getState().navigation).toEqual({ ...maps, route: { kind: 'dashboard' }, base: 'dashboard' })
  })

  it('leaves the screen alone once it is on', async () => {
    vi.stubGlobal('localStorage', savedStorage({}, 3))
    const { useCabin } = await import('./store')
    const { CONNECTING_MS } = await import('./power')
    useCabin.getState().powerEvent({ type: 'electrics', on: true, at: 0 })
    useCabin.getState().powerEvent({ type: 'tick', at: CONNECTING_MS })
    useCabin.getState().navigate({ type: 'openApp', app: 'maps' })
    useCabin.getState().powerEvent({ type: 'electrics', on: true, at: CONNECTING_MS + 1000 })
    useCabin.getState().powerEvent({ type: 'tick', at: CONNECTING_MS + 2000 })
    expect(useCabin.getState().navigation.route).toEqual({ kind: 'app', app: 'maps' })
  })
})

describe('the saved Text Size', () => {
  it('stays the size it was when smaller steps are added below it', async () => {
    // 1.7, the sixth step of seven before 0.8 and 0.9 were added.
    vi.stubGlobal('localStorage', savedStorage({ textSize: 5 }, 2))
    const { useCabin } = await import('./store')
    const { textScale } = await import('./textSize')
    expect(textScale(useCabin.getState().textSize)).toBe(1.7)
  })

  it('starts on the default when it was kept from before the steps moved larger', async () => {
    vi.stubGlobal('localStorage', savedStorage({ textSize: 5 }, 1))
    const { useCabin } = await import('./store')
    const { DEFAULT_TEXT_SIZE } = await import('./textSize')
    expect(useCabin.getState().textSize).toBe(DEFAULT_TEXT_SIZE)
  })
})
