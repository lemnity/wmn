import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { BirthDateForm } from '@/components/today/BirthDateForm'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { todayLocalDay } from '@/data/dates'

import { switchToPostpartumAction } from '../actions'
import { requireHealthConsent } from '../guard'

export const metadata = { title: 'После родов — Мама рядом' }

/** «Да, родился» → дата родов → этап «Уже родила» (screens.md 3.2, 4.1). */
export default async function StagePage() {
  const { session } = await requireHealthConsent('/kabinet/etap')
  if (session.quietMode) redirect('/')
  if (session.stage === 'postpartum') redirect('/kabinet/izmenit')

  return (
    <div className="flex flex-col gap-6">
      <ScreenTitle title="Поздравляем" lead="Укажите дату — приложение покажет первые недели после родов: восстановление, сон, кормление и осмотры." />
      <Card padding="lg">
        <BirthDateForm action={switchToPostpartumAction} today={todayLocalDay()} />
      </Card>
      {/* Экран открывается из напоминания PastDuePrompt — выход без выбора обязателен. */}
      <ButtonLink href="/" variant="ghost" size="lg" fullWidth>
        Пока нет, вернуться
      </ButtonLink>
    </div>
  )
}
