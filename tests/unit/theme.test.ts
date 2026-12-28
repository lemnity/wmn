import { describe, expect, it } from 'vitest'

import { parseThemePref, resolveTheme, THEME_COOKIE, THEME_SCRIPT } from '@/lib/theme'

describe('тема оформления', () => {
  it('без cookie и с мусором — светлая (решение заказчика)', () => {
    expect(parseThemePref(undefined)).toBe('light')
    expect(parseThemePref('')).toBe('light')
    expect(parseThemePref('purple')).toBe('light')
  })
  it('явный выбор сохраняется', () => {
    expect(parseThemePref('light')).toBe('light')
    expect(parseThemePref('dark')).toBe('dark')
    expect(parseThemePref('system')).toBe('system')
  })
  it('system следует за системой, явный выбор — нет', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
  it('скрипт читает ту же cookie и ставит data-theme', () => {
    expect(THEME_SCRIPT).toContain(THEME_COOKIE)
    expect(THEME_SCRIPT).toContain("setAttribute('data-theme'")
  })
  it('скрипт без cookie выбирает светлую, а не системную', () => {
    expect(THEME_SCRIPT).toContain(":'light'}")
    expect(THEME_SCRIPT).not.toContain(":'system'}")
  })
})
