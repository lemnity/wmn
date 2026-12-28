import type { Where } from 'payload'
import { cache } from 'react'

import type { MatchMaternity } from '@/lib/match'
import type { WashingPeriod as LibWashingPeriod } from '@/lib/washing'
import type { Excursion, Maternity, Media, WashingPeriod } from '@/payload-types'

import { addDays, daysBetween, todayLocalDay, toLocalDateTime, toLocalDay } from './dates'
import { districtLabel, serviceLabel } from './labels'
import { getPayloadClient, publicRead } from './payload'
import type {
  DistrictValue,
  ExcursionView,
  MaternityDetailView,
  MaternityFilters,
  MaternityView,
  ServiceValue,
  StaffView,
  WashingView,
} from './types'
import { parseVideoUrl } from './video'

/** Данные старше этого срока помечаем «уточните по телефону» (screens.md 3.4). */
export const STALE_AFTER_DAYS = 30
/** Горизонт «скорой» мойки для строки каталога. */
const WASHING_SOON_DAYS = 60

/** Начало местного дня `YYYY-MM-DD` в UTC — для условий where по датам. */
function localDayStartUtc(day: string): string {
  return new Date(`${day}T00:00:00+05:00`).toISOString()
}

function relationId(value: number | { id: number } | null | undefined): string | null {
  if (value === null || value === undefined) return null
  return String(typeof value === 'object' ? value.id : value)
}

function toWashingView(p: WashingPeriod): WashingView {
  return {
    startsAt: toLocalDay(p.startsAt),
    endsAt: toLocalDay(p.endsAt),
    note: p.note ?? undefined,
  }
}

function mapMaternity(
  doc: Maternity,
  washing: WashingView[],
  nextExcursion: Excursion | undefined,
  today: string,
): MaternityView {
  const phones = (doc.phones ?? []).map((p) => ({
    label: p.label?.trim() || 'Телефон',
    value: p.number,
  }))
  const emergency = (doc.phones ?? []).find((p) => p.isEmergency) ?? doc.phones?.[0]
  const serviceValues = (doc.services ?? []) as ServiceValue[]
  const updatedDay = toLocalDay(doc.contentUpdatedAt ?? doc.updatedAt)
  const sorted = [...washing].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const washingNow = sorted.find((w) => w.startsAt <= today && today <= w.endsAt)
  const horizon = addDays(today, WASHING_SOON_DAYS)
  const washingSoon = washingNow ?? sorted.find((w) => w.endsAt >= today && w.startsAt <= horizon)

  return {
    id: String(doc.id),
    slug: doc.slug,
    name: doc.name,
    shortName: doc.name,
    address: doc.address,
    district: districtLabel(doc.district),
    districtValue: doc.district as DistrictValue,
    city: doc.district === 'region' ? 'Челябинская область' : 'Челябинск',
    phones,
    emergencyPhone: emergency?.number,
    services: serviceValues.map(serviceLabel),
    serviceValues,
    hasVideo: Boolean(doc.videoUrl),
    washingPeriods: sorted.map(({ startsAt, endsAt }) => ({ startsAt, endsAt })),
    washingNow,
    washingSoon,
    contentUpdatedAt: updatedDay,
    isStale: daysBetween(updatedDay, today) > STALE_AFTER_DAYS,
    nextExcursionAt: nextExcursion ? toLocalDateTime(nextExcursion.startsAt) : undefined,
  }
}

/** Мойки с сегодняшнего дня вперёд, сгруппированные по роддому. */
async function upcomingWashingByMaternity(
  today: string,
  maternityId?: string,
): Promise<Map<string, WashingView[]>> {
  const payload = await getPayloadClient()
  const where: Where = { endsAt: { greater_than_equal: localDayStartUtc(today) } }
  if (maternityId) where.maternity = { equals: maternityId }
  const { docs } = await payload.find({
    collection: 'washing-periods',
    where,
    sort: 'startsAt',
    depth: 0,
    limit: 500,
    pagination: false,
    ...publicRead,
  })
  const map = new Map<string, WashingView[]>()
  for (const p of docs) {
    const id = relationId(p.maternity)
    if (!id) continue
    const list = map.get(id) ?? []
    list.push(toWashingView(p))
    map.set(id, list)
  }
  return map
}

async function upcomingExcursions(maternityId?: string, limit = 500): Promise<Excursion[]> {
  const payload = await getPayloadClient()
  const where: Where = { startsAt: { greater_than_equal: new Date().toISOString() } }
  if (maternityId) where.maternity = { equals: maternityId }
  const { docs } = await payload.find({
    collection: 'excursions',
    where,
    sort: 'startsAt',
    depth: 0,
    limit,
    pagination: false,
    ...publicRead,
  })
  return docs
}

/**
 * Каталог роддомов. Район и услуги фильтруются в БД, поиск по названию/адресу и «принимает сейчас» —
 * после маппинга (роддомов в области единицы десятков, отдельный индекс не нужен).
 */
export const listMaternities = cache(
  async (filters: MaternityFilters = {}): Promise<MaternityView[]> => {
    const payload = await getPayloadClient()
    const today = todayLocalDay()

    const and: Where[] = []
    if (filters.district) and.push({ district: { equals: filters.district } })
    for (const service of filters.services ?? []) and.push({ services: { in: [service] } })
    if (filters.hasVideo) and.push({ videoUrl: { exists: true } }, { videoUrl: { not_equals: '' } })

    const [{ docs }, washing, excursions] = await Promise.all([
      payload.find({
        collection: 'maternities',
        where: and.length ? { and } : undefined,
        sort: 'name',
        depth: 0,
        limit: 200,
        pagination: false,
        select: {
          name: true,
          slug: true,
          address: true,
          district: true,
          phones: true,
          services: true,
          videoUrl: true,
          contentUpdatedAt: true,
          updatedAt: true,
        },
        ...publicRead,
      }),
      upcomingWashingByMaternity(today),
      upcomingExcursions(),
    ])

    const nextByMaternity = new Map<string, Excursion>()
    for (const e of excursions) {
      const id = relationId(e.maternity)
      if (id && !nextByMaternity.has(id)) nextByMaternity.set(id, e)
    }

    let list = (docs as Maternity[]).map((doc) =>
      mapMaternity(
        doc,
        washing.get(String(doc.id)) ?? [],
        nextByMaternity.get(String(doc.id)),
        today,
      ),
    )

    if (filters.acceptingNow) list = list.filter((m) => !m.washingNow)
    const q = filters.q?.trim().toLocaleLowerCase('ru')
    if (q) {
      list = list.filter((m) =>
        `${m.name} ${m.address} ${m.district}`.toLocaleLowerCase('ru').includes(q),
      )
    }
    return list
  },
)

/** Сводка для мастхеда каталога: сколько роддомов и когда последний раз обновлялись данные. */
export const getMaternitiesSummary = cache(
  async (): Promise<{ total: number; lastUpdated?: string }> => {
    const all = await listMaternities({})
    const lastUpdated = all
      .map((m) => m.contentUpdatedAt)
      .sort()
      .at(-1)
    return { total: all.length, lastUpdated }
  },
)

function mapStaff(doc: Maternity): StaffView[] {
  return (doc.staffGallery ?? []).map((s) => {
    const media = typeof s.photo === 'object' && s.photo ? (s.photo as Media) : undefined
    const url = media?.sizes?.card?.url ?? media?.url ?? undefined
    return {
      name: s.name,
      position: s.position ?? undefined,
      photo: url
        ? {
            url,
            alt:
              media?.alt?.trim() || `${s.name}${s.position ? `, ${s.position.toLowerCase()}` : ''}`,
            width: media?.sizes?.card?.width ?? media?.width ?? undefined,
            height: media?.sizes?.card?.height ?? media?.height ?? undefined,
          }
        : undefined,
    }
  })
}

/** Свободные места: вместимость минус живые заявки. Наружу уходит только число, без данных заявок. */
async function seatsLeft(excursion: Excursion): Promise<number | undefined> {
  try {
    const payload = await getPayloadClient()
    const { totalDocs } = await payload.count({
      collection: 'excursion-requests',
      where: {
        and: [{ excursion: { equals: excursion.id } }, { status: { not_equals: 'rejected' } }],
      },
      // Заявки гостю не видны (access), а количество занятых мест — публичная информация.
      overrideAccess: true,
    })
    return Math.max(0, excursion.capacity - totalDocs)
  } catch {
    return undefined
  }
}

/** Карточка роддома по slug. `null` — такого роддома нет (страница отдаёт 404). */
export const getMaternityBySlug = cache(
  async (slug: string): Promise<MaternityDetailView | null> => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null
    const payload = await getPayloadClient()
    const today = todayLocalDay()
    const { docs } = await payload.find({
      collection: 'maternities',
      where: { slug: { equals: slug } },
      depth: 1,
      limit: 1,
      pagination: false,
      ...publicRead,
    })
    const doc = docs[0]
    if (!doc) return null

    const [washing, excursions] = await Promise.all([
      upcomingWashingByMaternity(today, String(doc.id)),
      upcomingExcursions(String(doc.id), 4),
    ])
    const upcomingWashing = washing.get(String(doc.id)) ?? []
    const base = mapMaternity(doc, upcomingWashing, excursions[0], today)

    const excursionViews: ExcursionView[] = await Promise.all(
      excursions.map(async (e) => ({
        id: String(e.id),
        startsAt: toLocalDateTime(e.startsAt),
        capacity: e.capacity,
        seatsLeft: await seatsLeft(e),
        note: e.note ?? undefined,
      })),
    )

    return {
      ...base,
      video: parseVideoUrl(doc.videoUrl),
      staff: mapStaff(doc),
      excursions: excursionViews,
      upcomingWashing,
    }
  },
)

export type MatchCandidates = {
  maternities: MatchMaternity[]
  periods: LibWashingPeriod[]
  views: Map<string, MaternityView>
}

/**
 * Данные для подбора (src/lib/match.ts). Услуга «совместное пребывание» в коллекции называется
 * `joint_stay`, а matchMaternities ждёт `rooming` — переводим здесь, чтобы не трогать lib.
 */
export async function listMatchCandidates(): Promise<MatchCandidates> {
  const payload = await getPayloadClient()
  const today = todayLocalDay()
  const [views, periodsRes] = await Promise.all([
    listMaternities({}),
    payload.find({
      collection: 'washing-periods',
      where: { endsAt: { greater_than_equal: localDayStartUtc(addDays(today, -30)) } },
      depth: 0,
      limit: 1000,
      pagination: false,
      ...publicRead,
    }),
  ])

  const maternities: MatchMaternity[] = views.map((m) => ({
    id: m.id,
    name: m.name,
    district: m.districtValue,
    services: m.serviceValues.map((s) => (s === 'joint_stay' ? 'rooming' : s)),
    acceptsWithoutReferral: m.serviceValues.includes('oms_no_referral'),
  }))

  const periods: LibWashingPeriod[] = periodsRes.docs.flatMap((p) => {
    const id = relationId(p.maternity)
    // lib/washing сравнивает дни по UTC-полуночи — переводим даты в местные календарные дни
    return id
      ? [
          {
            maternityId: id,
            startsAt: new Date(`${toLocalDay(p.startsAt)}T00:00:00Z`),
            endsAt: new Date(`${toLocalDay(p.endsAt)}T00:00:00Z`),
          },
        ]
      : []
  })

  return { maternities, periods, views: new Map(views.map((v) => [v.id, v])) }
}
