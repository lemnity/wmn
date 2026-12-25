import { describe, expect, it } from 'vitest'
import { pickDaily, type DailyItem } from '@/lib/daily'

const item = (id: string, week: number, day: number): DailyItem => ({ id, week, day, text: id })

const tips = [item('t10-1', 10, 1), item('t10-3', 10, 3), item('t10-5', 10, 5), item('t41-2', 41, 2)]
const tasks = [
  item('a', 10, 3),
  item('b', 10, 3),
  item('c', 10, 3),
  item('d', 10, 3),
  item('e', 10, 1),
  item('f', 10, 2),
  item('g', 10, 2),
  item('h', 42, 1),
]

const base = { tasks, tips, quietMode: false, isPastDue: false }

describe('pickDaily', () => {
  it('тихий режим — ничего не показываем', () => {
    expect(pickDaily({ ...base, week: 10, day: 3, quietMode: true })).toEqual({ tip: null, tasks: [] })
  })

  it('точное совпадение: подсказка и до 3 заданий', () => {
    const r = pickDaily({ ...base, week: 10, day: 3 })
    expect(r.tip?.id).toBe('t10-3')
    expect(r.tasks.map((t) => t.id)).toEqual(['a', 'b', 'c'])
  })

  it('нет точного — берём ближайший меньший день той же недели', () => {
    const r = pickDaily({ ...base, week: 10, day: 4 })
    expect(r.tip?.id).toBe('t10-3')
    expect(r.tasks.map((t) => t.id)).toEqual(['a', 'b', 'c'])
    const r2 = pickDaily({ ...base, week: 10, day: 2 })
    expect(r2.tip?.id).toBe('t10-1')
    expect(r2.tasks.map((t) => t.id)).toEqual(['f', 'g'])
  })

  it('порядок входа не влияет на выбор ближайшего дня', () => {
    const r = pickDaily({ ...base, tips: [...tips].reverse(), week: 10, day: 7 })
    expect(r.tip?.id).toBe('t10-5')
  })

  it('нет меньшего дня или недели — пусто', () => {
    expect(pickDaily({ ...base, week: 11, day: 1 })).toEqual({ tip: null, tasks: [] })
    expect(pickDaily({ ...base, week: 41, day: 1 })).toEqual({ tip: null, tasks: [] })
  })

  it('после ПДР берёт контент фактической недели 40–42', () => {
    const r = pickDaily({ ...base, week: 41, day: 5, isPastDue: true })
    expect(r.tip?.id).toBe('t41-2')
    const r2 = pickDaily({ ...base, week: 42, day: 3, isPastDue: true })
    expect(r2.tasks.map((t) => t.id)).toEqual(['h'])
  })

  it('после ПДР не ломается на неделе за пределами 42', () => {
    const r = pickDaily({ ...base, week: 45, day: 9, isPastDue: true })
    expect(r.tasks.map((t) => t.id)).toEqual(['h'])
    expect(r.tip).toBeNull()
  })

  it('пустые списки', () => {
    expect(pickDaily({ week: 10, day: 3, tasks: [], tips: [], quietMode: false, isPastDue: false })).toEqual({
      tip: null,
      tasks: [],
    })
  })
})
