import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { ButtonLink } from '@/components/ui/Button'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { QuietModeForm } from '@/components/profile/QuietModeForm'
import { QUIET_MODE_SUMMARY } from '@/lib/quiet'
import { HeartHandshake, Phone } from 'lucide-react'

import { enableQuietModeAction } from '../actions'
import { requireUser } from '../guard'

export const metadata = { title: 'Тихий режим — Мама рядом' }

/**
 * Тихий режим — вход (screens.md 3.19). Одно нажатие, без вопросов «почему» (rules.md 1.6).
 * Кнопка secondary, не primary — не подталкиваем.
 */
export default async function QuietModePage() {
  const { session } = await requireUser('/kabinet/tihiy-rezhim')

  if (session.quietMode) {
    return (
      <div className="flex flex-col gap-6">
        <ScreenTitle
          title="Нам очень жаль"
          lead="Мы убрали из приложения всё, что может ранить. Если захотите поговорить, контакты поддержки рядом."
        />
        <ListGroup aria-label="Поддержка">
          <ListRow
            href="/podderzhka?tema=psychology"
            icon={<HeartHandshake strokeWidth={1.75} />}
            label="Психолог"
          />
          <ListRow
            href="/podderzhka?tema=crisis"
            icon={<Phone strokeWidth={1.75} />}
            label="Телефон доверия"
          />
        </ListGroup>
        <ButtonLink href="/" variant="secondary" fullWidth>
          На главную
        </ButtonLink>
        <p className="px-4 text-caption text-ink-muted">Режим можно выключить в профиле.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle
        back={{ href: '/kabinet', label: 'Профиль' }}
        title="Тихий режим"
        lead={`Если беременность прервалась, включите тихий режим. ${QUIET_MODE_SUMMARY} Режим можно выключить в профиле.`}
      />
      <QuietModeForm action={enableQuietModeAction} />
    </div>
  )
}
