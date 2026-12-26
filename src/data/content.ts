import type { Where } from 'payload'
import { cache } from 'react'

import { toLocalDay } from './dates'
import { getPayloadClient, publicRead } from './payload'
import type {
  BagCategoryValue,
  BagItemView,
  Phase,
  RedFlagView,
  SupportContactView,
  SupportTopicValue,
} from './types'

/** «Красные флаги» этапа в редакционном порядке. Тексты показываем как есть — их утверждает врач. */
export const listRedFlags = cache(async (phase: Phase): Promise<RedFlagView[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'red-flags',
    where: { phase: { equals: phase } },
    sort: 'order',
    depth: 0,
    limit: 100,
    pagination: false,
    ...publicRead,
  })
  return docs.map((d) => ({
    id: String(d.id),
    phase: d.phase,
    title: d.title,
    body: d.description,
    urgency: d.urgency,
    reviewedBy: d.reviewedBy ?? undefined,
    reviewedAt: d.reviewedAt ? toLocalDay(d.reviewedAt) : undefined,
  }))
})

/** Контакты поддержки; с темой — только по этой теме. */
export const listSupportContacts = cache(
  async (topic?: SupportTopicValue): Promise<SupportContactView[]> => {
    const payload = await getPayloadClient()
    const where: Where | undefined = topic ? { topics: { in: [topic] } } : undefined
    const { docs } = await payload.find({
      collection: 'support-contacts',
      where,
      sort: 'order',
      depth: 0,
      limit: 200,
      pagination: false,
      ...publicRead,
    })
    return docs.map((d) => ({
      id: String(d.id),
      name: d.name,
      kind: d.kind,
      topics: (d.topics ?? []) as SupportTopicValue[],
      description: d.description ?? undefined,
      phone: d.phone ?? undefined,
      url: d.url ?? undefined,
      hours: d.hours ?? undefined,
    }))
  },
)

/** Чек-лист сумки в роддом. */
export const listBagItems = cache(async (): Promise<BagItemView[]> => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'bag-items',
    sort: 'order',
    depth: 0,
    limit: 500,
    pagination: false,
    ...publicRead,
  })
  return docs.map((d) => ({
    id: String(d.id),
    title: d.title,
    category: d.category as BagCategoryValue,
    note: d.note ?? undefined,
  }))
})
