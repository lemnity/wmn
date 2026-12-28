import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ValuesForm } from '@/components/lab/ValuesForm'
import { labKindLabel } from '@/lib/lab/indicators'
import { formatDayLong, todayLocalDay } from '@/data/dates'
import { getLabDocument } from '@/data/lab'

import { requireHealthConsent } from '../../guard'
import { saveValuesAction } from '../actions'

export const metadata = { title: 'Ввести показатели — Мама рядом' }

/** Ручной ввод: к бланку (?doc=<id>) или без бланка — тогда с датой сдачи. */
export default async function LabAddPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await props.searchParams
  const docParam = typeof sp.doc === 'string' && /^\d+$/.test(sp.doc) ? sp.doc : null
  const { user } = await requireHealthConsent(`/kabinet/analizy/dobavit${docParam ? `?doc=${docParam}` : ''}`)
  const doc = docParam ? await getLabDocument(user, Number(docParam)) : null
  const today = todayLocalDay()

  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle
        back={{ href: '/kabinet/analizy', label: 'Мои анализы' }}
        title="Ввести показатели"
        lead={doc ? `${labKindLabel(doc.kind)}, ${formatDayLong(doc.takenAt, today)}` : 'Перепишите цифры с бланка. Диапазон — как напечатан, если он есть.'}
      />
      <ValuesForm action={saveValuesAction} documentId={doc?.id ?? null} today={doc ? undefined : today} />
    </div>
  )
}
