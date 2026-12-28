import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { DiaryForm } from '@/components/diary/DiaryForm'
import { todayLocalDay } from '@/data/dates'

import { saveDiaryAction } from '../../actions'
import { requireHealthConsent } from '../../guard'

export const metadata = { title: 'Новая запись — Мама рядом' }

export default async function NewDiaryEntryPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireHealthConsent('/kabinet/dnevnik/novaya')
  const sp = await props.searchParams
  const today = todayLocalDay()
  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle back={{ href: '/kabinet/dnevnik', label: 'Дневник' }} title="Новая запись" />
      <DiaryForm
        values={{ date: today, body: '', mood: null, askDoctor: sp.vopros === '1' }}
        today={today}
        saveAction={saveDiaryAction}
      />
    </div>
  )
}
