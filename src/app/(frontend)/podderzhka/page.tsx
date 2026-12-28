import { Phone } from 'lucide-react'
import type { Metadata } from 'next'

import { SectionTitle, ScreenTitle } from '@/components/catalog/ScreenTitle'
import { SupportRow } from '@/components/flags/SupportRow'
import { TopicChips } from '@/components/flags/TopicChips'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { List, ListItem } from '@/components/ui/ListItem'
import { listSupportContacts } from '@/data/content'
import { isSupportTopic, SUPPORT_TOPICS } from '@/data/labels'
import type { SupportContactView, SupportTopicValue } from '@/data/types'

export const metadata: Metadata = {
  title: 'Куда обратиться за поддержкой — Мама рядом',
  description:
    'Бесплатные и проверенные контакты: телефоны доверия, психологи, грудное вскармливание, НКО, выплаты.',
}

export const dynamic = 'force-dynamic'

/** Группируем по первой подходящей теме, чтобы контакт не повторялся в нескольких разделах. */
function groupByTopic(contacts: SupportContactView[]) {
  const groups = new Map<SupportTopicValue, SupportContactView[]>()
  for (const c of contacts) {
    const topic =
      SUPPORT_TOPICS.find((t) => t.value !== 'crisis' && c.topics.includes(t.value))?.value ??
      'other'
    groups.set(topic, [...(groups.get(topic) ?? []), c])
  }
  return SUPPORT_TOPICS.filter((t) => groups.has(t.value)).map((t) => ({
    ...t,
    items: groups.get(t.value)!,
  }))
}

/** «Куда обратиться» — screens.md 3.9. Фильтр по темам через ?tema=…, список фильтрует сервер. */
export default async function SupportPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const topic = isSupportTopic(sp.tema) ? sp.tema : undefined
  const [crisis, contacts] = await Promise.all([
    listSupportContacts('crisis'),
    listSupportContacts(topic),
  ])

  const crisisIds = new Set(crisis.map((c) => c.id))
  const showCrisisBlock = !topic || topic === 'crisis'
  const rest =
    topic === 'crisis' ? [] : contacts.filter((c) => !(showCrisisBlock && crisisIds.has(c.id)))
  const groups = topic
    ? [{ value: topic, label: SUPPORT_TOPICS.find((t) => t.value === topic)!.label, items: rest }]
    : groupByTopic(rest)

  return (
    <div data-wide className="flex flex-col gap-8">
      <ScreenTitle
        title="Куда обратиться"
        lead="Тревожно, одиноко или просто тяжело? Это повод позвонить. Здесь бесплатные и проверенные контакты."
      />

      <TopicChips current={topic} />

      {showCrisisBlock ? (
        <section aria-labelledby="sup-now" className="xl:max-w-[calc(50%-0.75rem)]">
          <SectionTitle id="sup-now">Если очень плохо прямо сейчас</SectionTitle>
          <List aria-label="Если очень плохо прямо сейчас">
            {crisis.map((c) => (
              <SupportRow key={c.id} contact={c} />
            ))}
            <ListItem
              href="tel:103"
              leading={<Phone strokeWidth={1.75} />}
              title="Скорая — 103"
              description="Если есть мысли причинить вред себе или ребёнку, звоните сейчас."
            />
          </List>
        </section>
      ) : null}

      <div className="flex flex-col gap-8 xl:grid xl:grid-cols-2 xl:items-start xl:gap-6">
        {groups.map((g) =>
          g.items.length ? (
            <section key={g.value} aria-labelledby={`sup-${g.value}`}>
              <SectionTitle id={`sup-${g.value}`}>{g.label}</SectionTitle>
              <List aria-label={g.label}>
                {g.items.map((c) => (
                  <SupportRow key={c.id} contact={c} />
                ))}
              </List>
            </section>
          ) : null,
        )}
      </div>

      {topic && topic !== 'crisis' && rest.length === 0 ? (
        <EmptyState
          title="По этой теме контактов пока нет"
          description="Мы добавляем их по мере проверки. Посмотрите все контакты."
          action={
            <ButtonLink href="/podderzhka" variant="secondary">
              Все контакты
            </ButtonLink>
          }
        />
      ) : null}

      <p className="text-caption text-ink-muted">
        Контакты проверяет редакция. Если номер не отвечает, напишите нам, и мы обновим.
      </p>
    </div>
  )
}
