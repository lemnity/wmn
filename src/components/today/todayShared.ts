import type { TodayView } from '@/data/today'

import type { TaskItem } from './TaskList'

/** Общие для мобильной «Сегодня» и ПК-бенто подписи. Без серверных зависимостей. */

const KIND_NOTES: Partial<Record<TodayView['tasks'][number]['kind'], string>> = {
  read: 'Прочитать',
  diary: 'Записать в дневник',
  prepare: 'Подготовка',
  selfcare: 'Забота о себе',
}

/** «Доброе утро / Добрый день / Добрый вечер» по часам Челябинска. */
export function greeting(now: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Yekaterinburg',
    }).format(now),
  )
  if (hour >= 5 && hour < 12) return 'Доброе утро'
  if (hour >= 12 && hour < 18) return 'Добрый день'
  return 'Добрый вечер'
}

export function greetingLine(view: Pick<TodayView, 'name'>, now: Date): string {
  const name = view.name.trim()
  return `${greeting(now)}${name ? `, ${name}` : ''}`
}

export function toTaskItems(view: Pick<TodayView, 'tasks'>): TaskItem[] {
  return view.tasks.map((t) => ({
    id: t.id,
    text: t.text,
    note: KIND_NOTES[t.kind],
    link: t.link,
    done: t.done,
  }))
}
