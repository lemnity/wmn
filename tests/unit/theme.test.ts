import { describe, expect, it } from 'vitest'

import { parseThemePref, resolveTheme, THEME_COOKIE, THEME_SCRIPT } from '@/lib/theme'

describe('тема оформления', () => {
  it('без cookie и с мусором — «как в системе»', () => {
    expect(parseThemePref(undefined)).toBe('system')
    expect(parseThemePref('')).toBe('system')
    expect(parseThemePref('purple')).toBe('system')
  })
  it('явный выбор сохраняется', () => {
    expect(parseThemePref('light')).toBe('light')
    expect(parseThemePref('dark')).toBe('dark')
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
})
