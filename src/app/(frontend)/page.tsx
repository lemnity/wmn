import { cookies } from 'next/headers'

import { TodayScreen } from '@/components/screens/TodayScreen'
import { GuestHome } from '@/components/today/GuestHome'
import { QuietHome } from '@/components/today/QuietHome'
import { listSupportContacts } from '@/data/content'
import { getSession, getSessionDoc } from '@/data/session'
import { getTodayView, PAST_DUE_SNOOZE_COOKIE } from '@/data/today'

import { snoozePastDueAction, toggleTaskAction } from './kabinet/actions'

/**
 * Главная: гость — обложка (screens.md 3.1), вошла — «Сегодня» (3.2, 4.2),
 * тихий режим — «Мы рядом» (3.20) без недель, заданий и роддомов.
 */
export default async function HomePage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [session, user] = await Promise.all([getSession(), getSessionDoc()])
  if (!session || !user) return <GuestHome />

  if (session.quietMode) {
    const [psychology, crisis] = await Promise.all([
      listSupportContacts('psychology'),
      listSupportContacts('crisis'),
    ])
    return (
      <QuietHome
        psychologist={psychology.find((c) => c.phone)}
        hotline={crisis.find((c) => c.phone && c.kind === 'hotline') ?? crisis.find((c) => c.phone)}
      />
    )
  }

  const [view, sp, store] = await Promise.all([
    getTodayView(session, user),
    props.searchParams,
    cookies(),
  ])
  return (
    <TodayScreen
      view={view}
      actions={{ toggleTask: toggleTaskAction, snoozePastDue: snoozePastDueAction }}
      pastDueSnoozed={store.has(PAST_DUE_SNOOZE_COOKIE)}
      justSwitched={sp.etap === 'ok'}
    />
  )
}
