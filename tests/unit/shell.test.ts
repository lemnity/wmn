import { describe, expect, it } from 'vitest'
import { bottomNav, isActive, isNavHidden, moreNav, sidebarNav } from '@/components/shell/nav'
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
    '/login',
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
  const outside = new Set(['/login', '/flagi', '/kabinet', '/kabinet/podpiska'])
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

describe('bottomNav (мобила): 4 вкладки + «Ещё»', () => {
  const tabs = (v: keyof typeof bottomNav) => bottomNav[v].map((i) => i.label)
  it('гость', () => expect(tabs('guest')).toEqual(['Главная', 'Роддома', 'События', 'Специалисты']))
  it('беременность', () => expect(tabs('pregnancy')).toEqual(['Сегодня', 'Неделя', 'Дневник', 'Роддома']))
  it('после родов', () => expect(tabs('postpartum')).toEqual(['Сегодня', 'Неделя', 'Дневник', 'Поддержка']))
  it('тихий режим', () => expect(tabs('quiet')).toEqual(['Главная', 'Поддержка', 'Дневник', 'Психологи']))

  for (const v of ['guest', 'pregnancy', 'postpartum', 'quiet'] as const) {
    it(`${v}: вкладки не повторяются в «Ещё»`, () => {
      const inTabs = new Set(bottomNav[v].map((i) => i.href))
      const inMore = moreNav[v].flatMap((s) => s.items.map((i) => i.href))
      expect(inMore.filter((h) => inTabs.has(h))).toEqual([])
    })
  }

  it('у беременности «Подбор роддома» в «Ещё»', () => {
    expect(moreNav.pregnancy.flatMap((s) => s.items.map((i) => i.href))).toContain('/podbor')
  })

  it('тихий режим: без недель, событий, объявлений и подбора', () => {
    const all = [...bottomNav.quiet, ...moreNav.quiet.flatMap((s) => s.items)].map((i) => i.href)
    for (const h of ['/kabinet/nedelya', '/sobytiya', '/obyavleniya', '/podbor']) expect(all).not.toContain(h)
  })
})

describe('isActive', () => {
  it('пункт с параметрами активен на своём пути', () =>
    expect(isActive('/specialisty', '/specialisty?spec=psychologist')).toBe(true))
  it('главная — только на «/»', () => expect(isActive('/roddoma', '/')).toBe(false))
})
