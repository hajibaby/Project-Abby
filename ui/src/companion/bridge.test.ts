import { describe, expect, it, vi } from 'vitest'

// bridge.ts reads the page's address as it loads; a test has none.
vi.stubGlobal('location', { search: '' })
const { shownVersion } = await import('./bridge')

describe('shownVersion', () => {
  it('reads a maker in the version as people say it', () => {
    expect(shownVersion('2.4.1-by-dwan')).toBe('2.4.1 by Dwan')
  })

  it('leaves any other version as it is', () => {
    expect(shownVersion('2.4.1')).toBe('2.4.1')
    expect(shownVersion('2.5.0-beta.1')).toBe('2.5.0-beta.1')
    expect(shownVersion('')).toBe('')
  })
})
