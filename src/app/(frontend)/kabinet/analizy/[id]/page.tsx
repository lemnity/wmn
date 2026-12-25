import { ExternalLink, ListPlus, ScanText } from 'lucide-react'
import { notFound } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { DeleteDocumentForm } from '@/components/lab/DeleteDocumentForm'
import { LAB_DISCLAIMER } from '@/components/lab/labText'
import { ValueList, weekLabel } from '@/components/lab/ValueList'
import { ButtonLink } from '@/components/ui/Button'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { formatDayLong, todayLocalDay } from '@/data/dates'
import { getLabDocument, listLabValues } from '@/data/lab'
import { isLabOcrAvailable } from '@/lib/gigachat/client'
import { labKindLabel } from '@/lib/lab/indicators'

import { requireHealthConsent } from '../../guard'
import { askDoctorAction, deleteDocumentAction, deleteValueAction } from '../actions'

export const metadata = { title: 'Бланк анализа — Мама рядом' }

/** Карточка бланка: файл (только владелице через /api/lab/<id>/file), показатели, действия. */
export default async function LabDocumentPage(props: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams])
  const back = `/kabinet/analizy/${encodeURIComponent(id)}`
  const { session, user } = await requireHealthConsent(back)
  const doc = /^\d+$/.test(id) ? await getLabDocument(user, Number(id)) : null
  if (!doc) notFound()
  const values = await listLabValues(user, [{ document: { equals: Number(doc.id) } }])
  const quiet = session.quietMode
  const week = quiet ? null : weekLabel(doc)
  const fileUrl = `/api/lab/${doc.id}/file`
  const canRecognize = doc.fileMime === 'image/jpeg' && isLabOcrAvailable()

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle
        title={labKindLabel(doc.kind)}
        lead={[formatDayLong(doc.takenAt, todayLocalDay()), week, doc.lab].filter(Boolean).join(' · ')}
      />

      {sp.zagruzheno ? (
        <Notice tone="success" live>
          Бланк сохранён в архив.
        </Notice>
      ) : sp.sohraneno ? (
        <Notice tone="success" live>
          Показатели сохранены.
        </Notice>
      ) : sp.vopros ? (
        <Notice tone="success" live>
          Вопрос добавлен в дневник — он в списке «Вопросы врачу».
        </Notice>
      ) : sp.udaleno ? (
        <Notice tone="info" live>
          Значение удалено.
        </Notice>
      ) : null}

      {doc.fileMime === 'image/jpeg' ? (
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-md bg-surface">
          {/* Не next/image: файл приватный, его нельзя пропускать через оптимизатор и кэш. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl} alt="Фото бланка" className="max-h-96 w-full object-contain" />
        </a>
      ) : doc.fileMime === 'application/pdf' ? (
        <ListGroup aria-label="Файл">
          <ListRow href={fileUrl} external icon={<ExternalLink strokeWidth={1.75} />} label="Открыть PDF" />
        </ListGroup>
      ) : null}

      {doc.note ? (
        <section className="flex flex-col gap-1 rounded-md bg-surface p-4">
          <h2 className="text-caption font-medium text-ink-muted">Заметка</h2>
          <p className="text-body-sm whitespace-pre-line text-ink">{doc.note}</p>
        </section>
      ) : null}

      <section className="flex flex-col gap-2">
        <h2 className="px-4 text-body-sm font-semibold text-ink">Показатели</h2>
        {values.length ? (
          <ValueList values={values} back={back} quiet={quiet} askAction={askDoctorAction} deleteAction={deleteValueAction} />
        ) : (
          <p className="rounded-md bg-surface p-4 text-body-sm text-ink-muted">
            Показателей с этого бланка пока нет. Их можно ввести вручную{canRecognize ? ' или распознать с фото' : ''}.
          </p>
        )}
        <p className="px-4 text-caption text-ink-muted">{LAB_DISCLAIMER}</p>
      </section>

      <div className="flex flex-col gap-3">
        {canRecognize ? (
          <ButtonLink
            href={`/kabinet/analizy/${doc.id}/raspoznat`}
            size="lg"
            fullWidth
            icon={<ScanText aria-hidden="true" className="size-5" strokeWidth={2} />}
          >
            Распознать бланк
          </ButtonLink>
        ) : null}
        <ButtonLink
          href={`/kabinet/analizy/dobavit?doc=${doc.id}`}
          variant={canRecognize ? 'secondary' : 'primary'}
          size={canRecognize ? 'md' : 'lg'}
          fullWidth
          icon={<ListPlus aria-hidden="true" className="size-5" strokeWidth={2} />}
        >
          Ввести показатели вручную
        </ButtonLink>
        <DeleteDocumentForm id={doc.id} action={deleteDocumentAction} />
      </div>
    </div>
  )
}
