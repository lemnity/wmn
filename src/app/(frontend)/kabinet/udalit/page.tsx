import { BellOff, BookLock, CalendarX2, FileX2, Megaphone, ShieldCheck } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ButtonLink, Card, Curtain, HeroHeader, ListGroup, ListRow } from '@/components/ui'
import { getSession } from '@/data/session'

import { deleteAccountAction } from './actions'
import { CONFIRM_WORD } from './confirm'
import { DeleteForm } from './DeleteForm'

export const metadata: Metadata = {
  title: 'Удалить аккаунт — Мама рядом',
  robots: { index: false },
}

/** Удаление аккаунта — screens.md 3.17 («Удалить аккаунт и все данные»), rules.md 2.5. */
export default async function UdalitPage() {
  const session = await getSession()
  if (!session) redirect('/vhod?next=%2Fkabinet%2Fudalit')

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col gap-2 pt-4 pb-2 lg:pt-0">
          <h1 className="font-display text-title font-semibold tracking-[-0.02em] lg:text-display">Удалить аккаунт</h1>
          <p className="text-body-sm text-on-hero-muted lg:text-ink-muted">Это нельзя отменить.</p>
        </div>
      </HeroHeader>
      <Curtain>
        <ListGroup title="Что удалим" footer="Платёжные документы храним по закону, но без связи с вами.">
          <ListRow icon={<BookLock strokeWidth={1.75} />} label="Дневник и вопросы врачу" />
          <ListRow icon={<CalendarX2 strokeWidth={1.75} />} label="Записи на экскурсии и мероприятия" />
          <ListRow icon={<Megaphone strokeWidth={1.75} />} label="Объявления и их фото" />
          <ListRow icon={<BellOff strokeWidth={1.75} />} label="Уведомления и выполненные задания" />
          <ListRow icon={<ShieldCheck strokeWidth={1.75} />} label="Согласия" />
          <ListRow icon={<FileX2 strokeWidth={1.75} />} label="Профиль: email, имя, город, даты" />
        </ListGroup>
        <Card padding="lg">
          <DeleteForm action={deleteAccountAction} confirmWord={CONFIRM_WORD} />
        </Card>
        <ButtonLink href="/kabinet" variant="ghost" fullWidth>
          Не удалять, вернуться в профиль
        </ButtonLink>
      </Curtain>
    </div>
  )
}
