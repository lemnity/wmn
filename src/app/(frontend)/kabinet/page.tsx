import { ProfileScreen, type ProfileNotice } from '@/components/screens/ProfileScreen'
import { todayLocalDay } from '@/data/dates'
import { getProfileView } from '@/data/profile'

import { disableQuietModeAction, updateEmailAction } from './actions'
import { requireUser } from './guard'

export const metadata = { title: 'Профиль — Мама рядом' }

/** Профиль (screens.md 3.17). */
export default async function ProfilePage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { session, user } = await requireUser('/kabinet')
  const [view, sp] = await Promise.all([getProfileView(session, user), props.searchParams])
  const notice: ProfileNotice = sp.etap === 'ok' ? 'stage' : sp.sohraneno ? 'saved' : sp.tihiy === 'vykl' ? 'quiet-off' : null
  return (
    <ProfileScreen view={view} disableQuietAction={disableQuietModeAction}
      updateEmailAction={updateEmailAction} notice={notice} today={todayLocalDay()} />
  )
}
