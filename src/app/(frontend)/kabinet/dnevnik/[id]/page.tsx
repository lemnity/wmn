import { notFound } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { DiaryForm } from '@/components/diary/DiaryForm'
import { formatDayLong, todayLocalDay } from '@/data/dates'
import { getDiaryEntry } from '@/data/diary'

import { deleteDiaryAction, saveDiaryAction } from '../../actions'
import { requireHealthConsent } from '../../guard'

export const metadata = { title: 'Запись дневника — Мама рядом' }

/** Редактирование записи. Чужая запись для access коллекции «не существует» → 404. */
export default async function DiaryEntryPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params
  const { session, user } = await requireHealthConsent(`/kabinet/dnevnik/${encodeURIComponent(id)}`)
  const entry = /^\d+$/.test(id) ? await getDiaryEntry(user, Number(id)) : null
  if (!entry) notFound()
  const today = todayLocalDay()
  const week =
    !session.quietMode && entry.week
      ? entry.phase === 'postpartum'
        ? `${entry.week}-я неделя после родов`
        : `неделя ${entry.week}`
      : undefined

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle back={{ href: '/kabinet/dnevnik', label: 'Дневник' }} title={formatDayLong(entry.date, today)} lead={week} />
      <DiaryForm
        values={{ id: entry.id, date: entry.date, body: entry.body, mood: entry.mood, askDoctor: entry.askDoctor }}
        today={today}
        saveAction={saveDiaryAction}
        deleteAction={deleteDiaryAction}
      />
    </div>
  )
}
