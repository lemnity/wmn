import { describe, expect, it } from 'vitest'

import { initials, pickRandom, shuffle, toneIndex } from '@/lib/specialists/gallery'

/** Подставной rng: отдаёт значения по кругу. */
function seq(...values: number[]) {
  let i = 0
  return () => values[i++ % values.length] as number
}

describe('shuffle', () => {
  it('переставляет по Фишеру–Йетсу с подставным rng', () => {
    // i=3: j=floor(0*4)=0 → [4,2,3,1]; i=2: j=floor(0.5*3)=1 → [4,3,2,1]; i=1: j=floor(0.99*2)=1 → без изменений
    expect(shuffle([1, 2, 3, 4], seq(0, 0.5, 0.99))).toEqual([4, 3, 2, 1])
  })

  it('rng → 0.999… оставляет порядок', () => {
    expect(shuffle([1, 2, 3], seq(0.9999))).toEqual([1, 2, 3])
  })

  it('не меняет исходный массив и сохраняет состав', () => {
    const src = [1, 2, 3, 4, 5]
    const out = shuffle(src, seq(0.3, 0.7, 0.1))
    expect(src).toEqual([1, 2, 3, 4, 5])
    expect([...out].sort()).toEqual(src)
  })

  it('rng = 1 не выходит за границы', () => {
    expect(shuffle([1, 2, 3], () => 1).sort()).toEqual([1, 2, 3])
  })

  it('пустой и одиночный массивы', () => {
    expect(shuffle([], seq(0.5))).toEqual([])
    expect(shuffle(['a'], seq(0.5))).toEqual(['a'])
  })
})

describe('pickRandom', () => {
  it('берёт n первых после перемешивания', () => {
    expect(pickRandom([1, 2, 3, 4], 2, seq(0, 0.5, 0.99))).toEqual([4, 3])
  })

  it('n больше длины — все без повторов', () => {
    const out = pickRandom([1, 2, 3], 10, seq(0.2))
    expect(out).toHaveLength(3)
    expect(new Set(out).size).toBe(3)
  })

  it('n ≤ 0 — пусто', () => {
    expect(pickRandom([1, 2], 0)).toEqual([])
    expect(pickRandom([1, 2], -1)).toEqual([])
  })

  it('разные rng — разные наборы', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8]
    expect(pickRandom(items, 3, seq(0))).not.toEqual(pickRandom(items, 3, seq(0.99)))
  })
})

describe('initials', () => {
  it('две буквы из имени и фамилии', () => {
    expect(initials('Анна Петрова')).toBe('АП')
    expect(initials('  елена   смирнова  иванова ')).toBe('ЕС')
  })
  it('одно слово — одна буква', () => {
    expect(initials('Мария')).toBe('М')
  })
  it('пусто — точка', () => {
    expect(initials('   ')).toBe('·')
  })
})

describe('toneIndex', () => {
  it('стабилен для одного id и в пределах count', () => {
    expect(toneIndex('42', 4)).toBe(toneIndex('42', 4))
    for (const id of ['1', '2', '17', 'abc', '']) {
      const t = toneIndex(id, 4)
      expect(t).toBeGreaterThanOrEqual(0)
      expect(t).toBeLessThan(4)
    }
  })
  it('разные id дают разные тона', () => {
    const tones = new Set(['1', '2', '3', '4', '5', '6'].map((id) => toneIndex(id, 4)))
    expect(tones.size).toBeGreaterThan(1)
  })
  it('count ≤ 0 — 0', () => {
    expect(toneIndex('5', 0)).toBe(0)
  })
})
