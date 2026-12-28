import Link from 'next/link'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ProfileForm } from '@/components/profile/ProfileForm'
import { Notice } from '@/components/ui/Notice'
import { todayLocalDay } from '@/data/dates'
import { hasHealthConsent } from '@/lib/auth/consents'

import { updateProfileAction } from '../actions'
import { requireUser } from '../guard'

export const metadata = { title: 'Имя и этап — Мама рядом' }

/**
 * Имя, город, этап и даты. ПДР и дата родов — данные о здоровье: без отдельного согласия
 * поля этапа скрыты, а сервер их не примет (rules.md 2.2).
 */
export default async function EditProfilePage() {
  const { session, user } = await requireUser('/kabinet/izmenit')
  const consent = await hasHealthConsent(user.id)
  const withStage = consent && !session.quietMode
  return (
    <div className="flex flex-col gap-5">
      <ScreenTitle back={{ href: '/kabinet', label: 'Профиль' }} title={withStage ? 'Имя и этап' : 'Имя и город'} />
      {!consent && !session.quietMode ? (
        <Notice
          tone="info"
          action={
            <Link
              href="/soglasiya?next=%2Fkabinet%2Fizmenit"
              className="inline-flex min-h-tap items-center font-semibold underline underline-offset-4"
            >
              Дать согласие
            </Link>
          }
        >
          Чтобы указать ПДР или дату родов, нужно согласие на обработку данных о здоровье.
        </Notice>
      ) : null}
      <ProfileForm
        action={updateProfileAction}
        today={todayLocalDay()}
        hideStage={!withStage}
        values={{
          name: session.name ?? '',
          city: session.city ?? '',
          stage: session.stage,
          dueDate: session.dueDate?.slice(0, 10) ?? '',
          birthDate: session.birthDate?.slice(0, 10) ?? '',
          week: session.progress?.phase === 'pregnancy' ? session.progress.week : null,
        }}
      />
    </div>
  )
}
