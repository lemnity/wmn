import { cookies } from 'next/headers'

import { TodayScreen } from '@/components/screens/TodayScreen'
import { GuestBento } from '@/components/today/GuestBento'
import { GuestHome } from '@/components/today/GuestHome'
import { QuietBento } from '@/components/today/QuietBento'
import { QuietHome } from '@/components/today/QuietHome'
import { TodayBento } from '@/components/today/TodayBento'
import { WelcomeScreen } from '@/components/welcome/WelcomeScreen'
import { listBagItems, listSupportContacts } from '@/data/content'
import { todayLocalDay } from '@/data/dates'
import { listUpcomingEvents } from '@/data/events'
import { getGuestHomeData, LISTINGS_ON_HOME, SPECIALISTS_ON_HOME } from '@/data/home'
import { getHomeExtras } from '@/data/homeStats'
import { listFreshListings } from '@/data/listings'
import { getSession, getSessionDoc } from '@/data/session'
import { listRandomSpecialists } from '@/data/specialists'
import { getTodayView, PAST_DUE_SNOOZE_COOKIE } from '@/data/today'
import { nearbyEvents } from '@/lib/home'

import { snoozePastDueAction, toggleTaskAction } from './kabinet/actions'

/**
 * Главная (docs/design/home.md): гость — обложка, вошла — «Сегодня», тихий режим — «Мы рядом»
 * без недель, заданий и роддомов. Мобила и планшет — мобильный компонент (lg:hidden),
 * ПК (lg+) — бенто-сетка с data-wide (layout растягивает main на всю ширину правой части).
 */
export default async function HomePage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [session, user] = await Promise.all([getSession(), getSessionDoc()])
  if (!session || !user) {
    const data = await getGuestHomeData()
    // Мобила и планшет — GuestHome; ПК (lg+) — бенто-сетка (docs/design/desktop.md).
    // Приветствие — стартовый экран гостя: поверх главной, пока не нажали «Посмотреть без входа» (src/lib/welcome.ts).
    return (
      <>
        <WelcomeScreen mode="gate" />
        <div className="lg:hidden">
          <GuestHome {...data} />
        </div>
        <div className="hidden lg:block">
          <GuestBento {...data} />
        </div>
      </>
    )
  }

  if (session.quietMode) {
    const [psychology, crisis] = await Promise.all([
      listSupportContacts('psychology'),
      listSupportContacts('crisis'),
    ])
    const hotline =
      crisis.find((c) => c.phone && c.kind === 'hotline') ?? crisis.find((c) => c.phone)
    // Один и тот же контакт дважды не показываем: психолог — другой номер, если он есть.
    const contacts = {
      psychologist:
        psychology.find((c) => c.phone && c.id !== hotline?.id) ?? psychology.find((c) => c.phone),
      hotline,
    }
    return (
      <>
        <div className="lg:hidden">
          <QuietHome {...contacts} />
        </div>
        <div className="hidden lg:block">
          <QuietBento {...contacts} />
        </div>
      </>
    )
  }

  // Специалисты на главной — случайные на каждый запрос (перемешивает сервер, клиент получает порядок).
  const [view, sp, store, upcoming, bag, specialists, listings] = await Promise.all([
    getTodayView(session, user),
    props.searchParams,
    cookies(),
    listUpcomingEvents({ stage: session.stage === 'postpartum' ? 'postpartum' : 'pregnant' }),
    listBagItems(),
    listRandomSpecialists(SPECIALISTS_ON_HOME),
    listFreshListings(LISTINGS_ON_HOME),
  ])
  const events = nearbyEvents(upcoming, {
    today: todayLocalDay(),
    phase: view.phase,
    maternitySlug: view.maternity?.slug,
  })
  // Графики главной (home.md 10): активность, путь до ПДР, неделя впереди, таймлайн моек.
  const extras = await getHomeExtras(session, user, view, upcoming)
  const shared = {
    view,
    actions: { toggleTask: toggleTaskAction, snoozePastDue: snoozePastDueAction },
    pastDueSnoozed: store.has(PAST_DUE_SNOOZE_COOKIE),
    justSwitched: sp.etap === 'ok',
    events,
    specialists,
    listings,
    extras,
  }
  return (
    <>
      <div className="lg:hidden">
        <TodayScreen {...shared} />
      </div>
      <div className="hidden lg:block">
        <TodayBento {...shared} bagCount={view.phase === 'pregnancy' ? bag.length : 0} />
      </div>
    </>
  )
}
