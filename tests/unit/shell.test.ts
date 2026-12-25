import { describe, expect, it } from 'vitest'
import { isNavHidden } from '@/components/shell/nav'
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
