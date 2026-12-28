import { ChartLine, ClipboardList, FileUp, ListPlus } from 'lucide-react'
import Link from 'next/link'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { LAB_EMPTY, LAB_PRIVACY } from '@/components/lab/labText'
import { weekLabel } from '@/components/lab/ValueList'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { formatDayLong, formatMonth, todayLocalDay } from '@/data/dates'
import { plural } from '@/data/labels'
import { listLabDocuments, type LabDocumentView } from '@/data/lab'
import { labKindLabel } from '@/lib/lab/indicators'

import { requireHealthConsent } from '../guard'

export const metadata = { title: 'Мои анализы — Мама рядом' }

function groupByMonth(docs: LabDocumentView[]): { title: string; docs: LabDocumentView[] }[] {
  const groups: { key: string; title: string; docs: LabDocumentView[] }[] = []
  for (const d of docs) {
    const key = d.takenAt.slice(0, 7)
    let g = groups.find((x) => x.key === key)
    if (!g) {
      g = { key, title: formatMonth(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1), docs: [] }
      groups.push(g)
    }
    g.docs.push(d)
  }
  return groups
}

/**
 * «Мои анализы» — архив (screens.md 3.25). Раздел по желанию: в него приходят из профиля
 * и «Моей недели», мы никогда не просим загрузить анализы. В тихом режиме доступен, без недель.
 */
export default async function LabArchivePage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ session, user }, sp] = await Promise.all([requireHealthConsent('/kabinet/analizy'), props.searchParams])
  const docs = await listLabDocuments(user)
  const today = todayLocalDay()
  const quiet = session.quietMode

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle back={{ href: '/kabinet', label: 'Профиль' }} title="Мои анализы" lead={LAB_PRIVACY} />
      {sp.udaleno ? (
        <Notice tone="info" live>
          Удалено.
        </Notice>
      ) : null}

      <ListGroup aria-label="Действия">
        <ListRow href="/kabinet/analizy/zagruzit" icon={<FileUp strokeWidth={1.75} />} label="Загрузить бланк" description="Фото или PDF" />
        <ListRow href="/kabinet/analizy/dobavit" icon={<ListPlus strokeWidth={1.75} />} label="Ввести показатели вручную" />
        <ListRow href="/kabinet/analizy/dinamika" icon={<ChartLine strokeWidth={1.75} />} label="Динамика" description="Ваши значения по датам" />
        <ListRow href="/kabinet/analizy/priem" icon={<ClipboardList strokeWidth={1.75} />} label="Для приёма" description="Последние значения крупно" />
      </ListGroup>

      {docs.length === 0 ? (
        <EmptyState
          title="Архив пуст"
          description={LAB_EMPTY}
          action={<ButtonLink href="/kabinet/analizy/zagruzit" variant="secondary">Загрузить бланк</ButtonLink>}
        />
      ) : (
        groupByMonth(docs).map((g) => (
          <ListGroup key={g.title} title={g.title}>
            {g.docs.map((d) => {
              const week = quiet ? null : weekLabel(d)
              return (
                <ListRow
                  key={d.id}
                  href={`/kabinet/analizy/${d.id}`}
                  label={labKindLabel(d.kind)}
                  description={[formatDayLong(d.takenAt, today), week, d.lab].filter(Boolean).join(', ')}
                  value={d.valuesCount ? `${d.valuesCount} ${plural(d.valuesCount, ['показатель', 'показателя', 'показателей'])}` : undefined}
                />
              )
            })}
          </ListGroup>
        ))
      )}

      <p className="px-1 text-caption text-ink-muted">
        Приложение не оценивает результаты — что они значат, объяснит врач. Вопрос можно записать в{' '}
        <Link href="/kabinet/dnevnik?tab=doctor" className="font-medium text-accent underline underline-offset-2">
          «Вопросы врачу»
        </Link>
        .
      </p>
    </div>
  )
}
