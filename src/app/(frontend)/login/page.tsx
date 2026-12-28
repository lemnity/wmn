import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ScreenTitle } from '@/components/catalog/ScreenTitle'
import { getSession } from '@/data/session'
import { DEFAULT_NEXT, safeNext } from '@/lib/auth/safeNext'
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

/**
 * Нижнего меню на входе нет: «Назад» — туда, откуда пришла (next), иначе на главную.
 * Закрытые без входа экраны снова отправили бы на /login (петля) — для них ведём на ближайший открытый раздел.
 */
function backFromLogin(next: string): { href: string; label: string } {
  const path = next.split(/[?#]/)[0] ?? DEFAULT_NEXT
  const home = { href: '/', label: 'На главную' }
  if (path === DEFAULT_NEXT || path === '/kabinet' || path.startsWith('/kabinet/')) return home
  const excursion = /^(\/roddoma\/[^/]+)\/ekskursiya(\/|$)/.exec(path)
  if (excursion) return { href: excursion[1]!, label: 'Назад' }
  if (path === '/obyavleniya/new' || path === '/obyavleniya/moi') return { href: '/obyavleniya', label: 'Объявления' }
  return { href: next, label: 'Назад' }
}

/** Вход по коду на email или через VK ID — screens.md 3.15. */
export default async function VhodPage({ searchParams }: Props) {
  const params = await searchParams
  const next = safeNext(first(params.next))
  // Уже вошла — сразу туда, куда шла.
  if (await getSession()) redirect(next)
  const back = backFromLogin(next)

  return (
    <div className="flex flex-col gap-6 lg:max-w-[30rem]">
      <ScreenTitle back={back} title="Вход" lead="Без пароля: пришлём код на email." />
      <LoginForm
        next={next}
        vkEnabled={getVkConfig() !== null}
        vkError={first(params.oshibka) === 'vk'}
      />
    </div>
  )
}
