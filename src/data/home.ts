import type { GuestHomeData } from '@/components/today/GuestHome'
import { buildWashTimeline, freshestUpdateDays } from '@/lib/homeCharts'

import { listBagItems } from './content'
import { todayLocalDay } from './dates'
import { listUpcomingEvents } from './events'
import { getGuestCounts, maternityUpdateDays, timelineLanes } from './homeStats'
import { listFreshListings } from './listings'
import { listMaternities } from './maternities'
import { listRandomSpecialists } from './specialists'

/** Сколько случайных специалистов в галерее главной. */
export const SPECIALISTS_ON_HOME = 6

/** Сколько свежих объявлений в ленте главной. */
export const LISTINGS_ON_HOME = 6

/** Сколько ближайших событий показываем на гостевой главной. */
const EVENTS_ON_HOME = 3

/** Данные гостевой главной (screens.md 3.1, home.md 10). Модуль только для сервера. */
export async function getGuestHomeData(now: Date = new Date()): Promise<GuestHomeData> {
  const today = todayLocalDay(now)
  const [maternities, events, bag, specialists, listings, counts] = await Promise.all([
    listMaternities({}),
    listUpcomingEvents({ stage: null }),
    listBagItems(),
    listRandomSpecialists(SPECIALISTS_ON_HOME),
    listFreshListings(LISTINGS_ON_HOME),
    getGuestCounts(),
  ])
  return {
    today,
    maternities,
    events: events.slice(0, EVENTS_ON_HOME),
    eventsCount: events.length,
    bagCount: bag.length,
    specialists,
    listings,
    listingsCount: counts.listings,
    specialistsCount: counts.specialists,
    freshDays: freshestUpdateDays(today, maternityUpdateDays(maternities)),
    timeline: buildWashTimeline({ today, lanes: timelineLanes(maternities) }),
  }
}
