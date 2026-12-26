import { KeyRound } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Curtain, HeroHeader } from '@/components/ui'
import { getSession } from '@/data/session'
import { safeNext } from '@/lib/auth/safeNext'
import { getVkConfig } from '@/lib/auth/vkId'

import { LoginForm } from './LoginForm'

export const metadata: Metadata = {
  title: 'Вход — Мама рядом',
  robots: { index: false },
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v
}

/** Вход по коду на email или через VK ID — screens.md 3.15. */
export default async function VhodPage({ searchParams }: Props) {
  const params = await searchParams
  const next = safeNext(first(params.next))
  // Уже вошла — сразу туда, куда шла.
  if (await getSession()) redirect(next)

  return (
    <div className="flex flex-col">
      <HeroHeader>
        <div className="flex flex-col items-center gap-2 pt-4 pb-2 text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-16 items-center justify-center rounded-pill bg-surface text-accent shadow-card"
          >
            <KeyRound className="size-7" strokeWidth={1.75} />
          </span>
          <h1 className="text-title font-bold">Вход</h1>
          <p className="text-body-sm text-on-hero-muted">Без пароля: пришлём код на email</p>
        </div>
      </HeroHeader>
      <Curtain>
        <LoginForm next={next} vkEnabled={getVkConfig() !== null} vkError={first(params.oshibka) === 'vk'} />
      </Curtain>
    </div>
  )
}
