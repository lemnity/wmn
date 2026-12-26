import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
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
    <div className="flex flex-col gap-6 lg:max-w-[30rem]">
      <ScreenTitle title="Вход" lead="Без пароля: пришлём код на email." />
      <LoginForm
        next={next}
        vkEnabled={getVkConfig() !== null}
        vkError={first(params.oshibka) === 'vk'}
      />
    </div>
  )
}
