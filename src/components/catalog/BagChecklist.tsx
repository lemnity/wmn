'use client'

import { RotateCcw } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { BAG_CATEGORIES, plural } from '@/data/labels'
import type { BagItemView } from '@/data/types'

import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Checkbox } from '../ui/Checkbox'
import { List } from '../ui/ListItem'
import { SectionTitle } from './ScreenTitle'

const KEY = 'wmn:bag'
const EVENT = 'wmn:bag-change'

function readRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

function parse(raw: string): Set<string> {
  try {
    const v: unknown = JSON.parse(raw)
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

function write(ids: Set<string>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...ids]))
  } catch {
    // хранилище недоступно (приватный режим Safari): отметка не сохранится, но и ошибки не будет
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('storage', cb)
    window.removeEventListener(EVENT, cb)
  }
}

/** Чек-лист сумки. Отметки — в localStorage этого телефона (гостю регистрация не нужна). */
export function BagChecklist({ items }: { items: BagItemView[] }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '[]')
  const checked = parse(raw)
  const known = new Set(items.map((i) => i.id))
  const done = [...checked].filter((id) => known.has(id)).length

  const toggle = (id: string, value: boolean) => {
    const next = parse(readRaw())
    if (value) next.add(id)
    else next.delete(id)
    write(next)
  }

  const groups = BAG_CATEGORIES.map((c) => ({
    ...c,
    items: items.filter((i) => i.category === c.value),
  })).filter((g) => g.items.length)

  return (
    <div className="flex flex-col gap-8">
      <Card className="flex flex-col gap-2">
        <p className="text-body text-ink tabular-nums" aria-live="polite">
          Собрано <span className="font-semibold text-accent">{done}</span> из {items.length}
        </p>
        <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-pill bg-surface-sunken">
          <div
            className="h-full rounded-pill bg-accent transition-[width] duration-300 ease-calm"
            style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }}
          />
        </div>
      </Card>

      {groups.map((g) => {
        const gDone = g.items.filter((i) => checked.has(i.id)).length
        return (
          <section key={g.value} aria-labelledby={`bag-${g.value}`}>
            <SectionTitle
              id={`bag-${g.value}`}
              aside={
                <span className="text-caption text-ink-muted tabular-nums">
                  {gDone} из {g.items.length}
                </span>
              }
            >
              {g.label}
            </SectionTitle>
            <List aria-label={g.label}>
              {g.items.map((item) => (
                <li key={item.id} className="px-4 py-1">
                  <Checkbox
                    label={item.title}
                    description={item.note}
                    checked={checked.has(item.id)}
                    onChange={(e) => toggle(item.id, e.target.checked)}
                  />
                </li>
              ))}
            </List>
          </section>
        )
      })}

      {done > 0 ? (
        <Button
          variant="ghost"
          className="self-start"
          onClick={() => write(new Set())}
          icon={<RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Сбросить отметки
        </Button>
      ) : null}
    </div>
  )
}

/**
 * Подпись для карточки «Сумка в роддом» на главной: «Собрано 12 из 30» из отметок этого устройства,
 * пока ничего не отмечено — «Список из 30 вещей». На сервере — второй вариант (отметки только в браузере).
 */
export function BagProgressText({ total }: { total: number }) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '[]')
  const done = Math.min(parse(raw).size, total)
  if (!total) return <>Чек-лист вещей</>
  return <>{done > 0 ? `Собрано ${done} из ${total}` : `Список из ${total} ${plural(total, ['вещи', 'вещей', 'вещей'])}`}</>
}
