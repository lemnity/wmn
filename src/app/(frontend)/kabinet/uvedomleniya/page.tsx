import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { NotificationSettings } from '@/components/profile/NotificationSettings'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { getNotificationSettings } from '@/data/notifications'
import { getVapidPublicKey } from '@/lib/push/webPush'

import { requireUser } from '../guard'
import { setEmailFallbackAction, setReminderAction } from './actions'

export const metadata: Metadata = {
  title: 'Уведомления — Мама рядом',
  robots: { index: false },
}

/**
 * Уведомления (screens.md 3.17): push, ежедневное напоминание о задании дня, email как запасной
 * канал. В тихом режиме всё остановлено и настроек нет (rules.md 1.6).
 */
export default async function NotificationsPage() {
  const { session, user } = await requireUser('/kabinet/uvedomleniya')

  const back = (
    <nav aria-label="Назад">
      <ButtonLink
        href="/kabinet"
        variant="ghost"
        icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
      >
        Профиль
      </ButtonLink>
    </nav>
  )

  if (session.quietMode) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <ScreenTitle title="Уведомления" />
        <Notice tone="info">
          В тихом режиме уведомления и напоминания не приходят. Выключить тихий режим можно в
          профиле.
        </Notice>
      </div>
    )
  }

  const settings = await getNotificationSettings(user)
  return (
    <div className="flex flex-col gap-6">
      {back}
      <ScreenTitle
        title="Уведомления"
        lead="Только то, что вы включите сами. На экране блокировки — без подробностей."
      />
      <NotificationSettings
        vapidPublicKey={getVapidPublicKey()}
        pushDevices={settings.pushDevices}
        reminderAt={settings.reminderAt}
        emailFallback={settings.emailFallback}
        setReminderAction={setReminderAction}
        setEmailFallbackAction={setEmailFallbackAction}
      />
    </div>
  )
}
