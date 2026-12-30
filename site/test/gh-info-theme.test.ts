import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

const html = readFileSync(new URL('../../gh-info/index.html', import.meta.url), 'utf8')
const script = html.match(/<script>([\s\S]*?)<\/script>/)![1]

function loadTheme(value: string | null, systemDark: boolean, denied = false) {
  const events: Record<string, (event?: { key: string | null }) => void> = {}
  const media = { matches: systemDark, addEventListener: (_: string, fn: () => void) => { events.media = fn } }
  const storage = { getItem: vi.fn(() => value), setItem: vi.fn(), removeItem: vi.fn() }
  let dark = false
  const root = { classList: { toggle: (_: string, enabled: boolean) => { dark = enabled } }, style: { colorScheme: '' } }
  runInNewContext(script, {
    matchMedia: () => media,
    get localStorage() { if (denied) throw new Error('storage denied'); return storage },
    document: { documentElement: root },
    addEventListener: (name: string, fn: (event?: { key: string | null }) => void) => { events[name] = fn },
  })
  return { events, media, storage, root, isDark: () => dark }
}

describe('project info theme', () => {
  it.each([
    [null, true, false, false], ['invalid', true, false, false], [null, true, true, false],
    ['light', true, false, false], ['dark', false, false, true],
    ['system', true, false, true], ['system', false, false, false],
  ])('applies the saved choice or light fallback on first paint (%s)', (value, osDark, denied, expected) => {
    const page = loadTheme(value, osDark, denied)
    expect(page.isDark()).toBe(expected)
    expect(page.root.style.colorScheme).toBe(expected ? 'dark' : 'light')
    expect(page.storage.setItem).not.toHaveBeenCalled()
    expect(page.storage.removeItem).not.toHaveBeenCalled()
  })

  it('tracks system changes only when system is selected, including after a storage event', () => {
    const page = loadTheme('system', false)
    page.media.matches = true
    page.events.media()
    expect(page.isDark()).toBe(true)
    page.storage.getItem.mockReturnValue('invalid')
    page.events.storage({ key: 'theme' })
    expect(page.isDark()).toBe(false)
    page.events.media()
    expect(page.isDark()).toBe(false)
  })
})
