'use client'

import { RotateCcw } from 'lucide-react'
import { useSyncExternalStore } from 'react'

import { BAG_CATEGORIES, plural } from '@/data/labels'
import type { BagItemView } from '@/data/types'

import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { List } from '../ui/ListItem'
import { Ring } from '../ui/Ring'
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

  const left = items.length - done

  return (
    <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-10">
      <aside
        aria-label="Сколько собрано"
        className="flex flex-col gap-5 rounded-lg bg-surface p-5 lg:sticky lg:top-8 lg:order-2"
      >
        <div className="flex items-center gap-4">
          <Ring
            value={done}
            total={items.length}
            size={96}
            label={`Собрано ${done} из ${items.length}`}
          >
            {done}
          </Ring>
          <div className="flex flex-col gap-0.5" aria-live="polite">
            <p className="font-display text-title-sm font-semibold tracking-[-0.01em] text-ink tabular-nums">
              {done} из {items.length}
            </p>
            <p className="text-body-sm text-ink-muted">
              {done === 0
                ? 'Отмечайте, что уже в сумке'
                : left === 0
                  ? 'Всё собрано'
                  : `Осталось ${left} ${plural(left, ['вещь', 'вещи', 'вещей'])}`}
            </p>
          </div>
        </div>
        <ul className="flex flex-col gap-3">
          {groups.map((g) => {
            const gDone = g.items.filter((i) => checked.has(i.id)).length
            return (
              <li key={g.value} className="flex flex-col gap-1.5">
                <a
                  href={`#bag-${g.value}`}
                  className="relative flex items-baseline justify-between gap-3 text-body-sm text-ink before:absolute before:inset-x-0 before:-inset-y-2.5 hover:text-accent"
                >
                  <span>{g.label}</span>
                  <span className="text-caption text-ink-muted tabular-nums">
                    {gDone} из {g.items.length}
                  </span>
                </a>
                <span
                  aria-hidden="true"
                  className="h-1.5 overflow-hidden rounded-pill bg-viz-track"
                >
                  <span
                    className="block h-full rounded-pill bg-done transition-[width] duration-300 ease-soft-out motion-reduce:transition-none"
                    style={{ width: `${(gDone / g.items.length) * 100}%` }}
                  />
                </span>
              </li>
            )
          })}
        </ul>
        {done > 0 ? (
          <Button
            variant="ghost"
            className="-ml-5 self-start"
            onClick={() => write(new Set())}
            icon={<RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Сбросить отметки
          </Button>
        ) : null}
      </aside>

      <div className="flex flex-col gap-8 lg:order-1">
        {groups.map((g) => {
          const gDone = g.items.filter((i) => checked.has(i.id)).length
          return (
            <section key={g.value} aria-labelledby={`bag-${g.value}`} className="scroll-mt-24">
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
                  <li
                    key={item.id}
                    className="relative px-4 py-1 not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-14 not-first:before:h-px not-first:before:bg-line"
                  >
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
      </div>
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
  return (
    <>
      {done > 0
        ? `Собрано ${done} из ${total}`
        : `Список из ${total} ${plural(total, ['вещи', 'вещей', 'вещей'])}`}
    </>
  )
}
