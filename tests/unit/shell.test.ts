import { describe, expect, it } from 'vitest'
import { bottomNav, isNavHidden, moreNav, sidebarNav } from '@/components/shell/nav'
import { variantForSession } from '@/components/shell/variant'

const base = { quietMode: false, stage: 'pregnant' as const }

describe('variantForSession', () => {
  it('гость', () => expect(variantForSession(null)).toBe('guest'))
  it('беременность', () => expect(variantForSession(base)).toBe('pregnancy'))
  it('после родов', () => expect(variantForSession({ ...base, stage: 'postpartum' })).toBe('postpartum'))
  it('тихий режим важнее этапа', () =>
    expect(variantForSession({ quietMode: true, stage: 'postpartum' })).toBe('quiet'))
})

describe('isNavHidden', () => {
  it.each([
    '/podbor',
    '/vhod',
    '/kabinet/dnevnik/novaya',
    '/roddoma/roddom-1-primer/ekskursiya',
  ])('скрывает на %s', (p) => expect(isNavHidden(p)).toBe(true))

  it.each(['/', '/roddoma', '/roddoma/roddom-1-primer', '/kabinet/dnevnik'])('показывает на %s', (p) =>
    expect(isNavHidden(p)).toBe(false),
  )
})

describe('мероприятия в навигации', () => {
  const hrefs = (v: keyof typeof moreNav) => [
    ...moreNav[v].flatMap((s) => s.items.map((i) => i.href)),
    ...bottomNav[v].map((i) => i.href),
  ]
  it('есть у гостя и на обоих этапах', () => {
    for (const v of ['guest', 'pregnancy', 'postpartum'] as const) expect(hrefs(v)).toContain('/sobytiya')
  })
  it('в тихом режиме афиши и курса нет', () => {
    expect(hrefs('quiet')).not.toContain('/sobytiya')
    expect(hrefs('quiet')).not.toContain('/kurs')
  })
})

describe('sidebarNav (ПК)', () => {
  const variants = ['guest', 'pregnancy', 'postpartum', 'quiet'] as const
  /** В шапке колонки — «Красные флаги», в подвале — вход/профиль/оплата. */
  const outside = new Set(['/vhod', '/flagi', '/kabinet', '/kabinet/podpiska'])
  const hrefs = (v: (typeof variants)[number]) =>
    sidebarNav[v].flatMap((s) => s.items.map((i) => i.href.split('?')[0]!))

  for (const v of variants) {
    it(`${v}: без дублей и без пунктов шапки/подвала`, () => {
      const list = hrefs(v)
      expect(new Set(list).size).toBe(list.length)
      expect(list.filter((h) => outside.has(h))).toEqual([])
    })
    it(`${v}: всё из мобильной навигации доступно и на ПК`, () => {
      const desktop = new Set([...hrefs(v), ...outside])
      const mobile = [...bottomNav[v], ...moreNav[v].flatMap((s) => s.items)].map(
        (i) => i.href.split('?')[0]!,
      )
      expect(mobile.filter((h) => !desktop.has(h))).toEqual([])
    })
  }
})
