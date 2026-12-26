import { HeartHandshake } from 'lucide-react'
import type { Metadata } from 'next'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { FlagList } from '@/components/flags/FlagList'
import { PHASE_PARAM } from '@/components/flags/phaseParam'
import { PhaseSwitch } from '@/components/flags/PhaseSwitch'
import { UrgentButton } from '@/components/shell/UrgentButton'
import { List, ListItem } from '@/components/ui/ListItem'
import { listRedFlags } from '@/data/content'
import type { Phase } from '@/data/types'

export const metadata: Metadata = {
  title: 'Красные флаги: когда не ждать приёма — Мама рядом',
  description: 'Признаки, при которых звонят 103 сразу: во время беременности и после родов.',
}

export const dynamic = 'force-dynamic'

/** «Красные флаги» — screens.md 3.7. Открыты без регистрации, переключатель этапа для гостя. */
export default async function FlagsPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await props.searchParams
  const initial: Phase = sp.etap === PHASE_PARAM.postpartum ? 'postpartum' : 'pregnancy'
  const [pregnancy, postpartum] = await Promise.all([
    listRedFlags('pregnancy'),
    listRedFlags('postpartum'),
  ])

  return (
    <div data-wide className="flex flex-col gap-8">
      <ScreenTitle
        title={<span className="text-urgent-ink">Красные флаги</span>}
        lead="Когда не ждать приёма. Если что-то из этого про вас, звоните 103 сейчас."
      />

      <PhaseSwitch
        initial={initial}
        pregnancy={<FlagList flags={pregnancy} title="Во время беременности" />}
        postpartum={<FlagList flags={postpartum} title="После родов" />}
      />

      <div className="lg:max-w-[28rem]">
        <UrgentButton size="block" />
        <p className="mt-2 text-center text-caption text-ink-muted">
          Звонок работает и без интернета
        </p>
      </div>

      <List aria-label="Не срочно" className="lg:max-w-[28rem]">
        <ListItem
          href="/podderzhka"
          leading={<HeartHandshake strokeWidth={1.75} />}
          title="Не срочно, но тревожно"
          description="Психологи, телефоны доверия, НКО"
        />
      </List>

      <p className="text-caption text-ink-muted">
        Информация справочная и не заменяет консультацию врача.
      </p>
    </div>
  )
}
