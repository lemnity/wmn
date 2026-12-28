import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Building2, CalendarDays, ChevronLeft, HeartHandshake } from 'lucide-react'
import Link from 'next/link'

import { BrandMark } from '@/components/shell/Logo'
import { UrgentButton } from '@/components/shell/UrgentButton'
import { HeartHero } from '@/components/welcome/HeartHero'
import { buttonClasses, ButtonLink } from '@/components/ui'
import { DEMO_USER_HREF, STATIC_DEMO } from '@/lib/demo'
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
  if (path === '/obyavleniya/new' || path === '/obyavleniya/moi')
    return { href: '/obyavleniya', label: 'Объявления' }
  return { href: next, label: 'Назад' }
}

/** Вход по коду на email или через VK ID — screens.md 3.15. */
export default async function VhodPage({ searchParams }: Props) {
  const params = await searchParams
  const next = safeNext(first(params.next))
  // Уже вошла — сразу туда, куда шла.
  if (await getSession()) redirect(next)
  const back = backFromLogin(next)

  const mode = first(params.tab) === 'registraciya' ? 'signup' : 'login'

  // Экран входа (референс — split screen): телефон — синий фон и светлая шторка с формой снизу;
  // ПК — слева на светлой поверхности узкая колонка с логотипом,
  // «Срочно» и формой без карточки; справа на ПК — панель цвета сливы с иллюстрацией из своих элементов.
  // Оболочку прячет [data-auth] (styles.css). На главную ведёт логотип; ссылка «Назад» — только если
  // пришла не с главной.
  return (
    <div
      data-auth
      className="fixed inset-0 z-[65] overflow-y-auto bg-inverse bg-[radial-gradient(120%_70%_at_50%_30%,color-mix(in_srgb,var(--color-accent)_55%,var(--color-inverse))_0%,var(--color-inverse)_72%)] text-ink lg:bg-surface lg:bg-none"
    >
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
        <div className="flex min-h-dvh flex-col overflow-clip px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-8 lg:py-8">
          <div className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col">
            <header className="relative z-10 flex items-center justify-between gap-3">
              <Link
                href="/"
                className="-m-1 flex items-center gap-2 rounded-md p-1 text-on-inverse lg:text-ink"
                aria-label="Мама рядом — на главную"
              >
                <BrandMark
                  className="h-7 w-8 text-on-inverse-accent lg:text-brand-mark"
                  strokeWidth={2.4}
                />
                <span className="font-display text-body font-semibold whitespace-nowrap">
                  Мама рядом
                </span>
              </Link>
              <UrgentButton />
            </header>

            {/* Телефон: форма прижата к низу экрана (ближе к большому пальцу), над ней — бьющееся
                сердце (HeartHero) по центру свободного места, под ним — короткая тёплая строка.
                Чем ниже экран, тем скромнее: до 800px — без строки и сердце меньше, до 700px — без героя,
                чтобы форма помещалась без прокрутки. Обычный поток, без position: fixed — при открытой
                клавиатуре форма остаётся доступной. */}
            <div className="flex flex-1 flex-col items-center justify-center py-4 lg:hidden [@media(max-height:700px)]:hidden">
              <HeartHero className="[@media(max-height:799px)]:size-44" />
              <div className="-mt-5 flex flex-col items-center gap-1 text-center motion-safe:animate-rise motion-safe:[animation-delay:280ms] [@media(max-height:799px)]:hidden">
                <p className="font-display text-title font-semibold text-balance text-on-inverse">
                  Рядом на всём пути
                </p>
                <p className="text-body-sm text-balance text-on-inverse-muted">
                  Роддома, недели и&nbsp;поддержка в&nbsp;Челябинске
                </p>
              </div>
            </div>
            {/* Телефон: синий фон, форма — светлая «шторка» снизу во всю ширину (поля и чекбокс на светлом
                читаются лучше, чем на синем). ПК: шторка растворяется в светлой колонке. */}
            <div className="relative z-10 -mx-5 mt-auto flex flex-col gap-6 rounded-t-[2rem] bg-surface px-5 pt-7 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] shadow-[0_-20px_48px_-20px_rgb(0_0_0/0.35)] max-lg:motion-safe:animate-sheet-up sm:-mx-8 lg:shadow-none sm:px-8 lg:mx-0 lg:my-auto lg:rounded-none lg:bg-transparent lg:px-0 lg:py-10">
              {STATIC_DEMO ? (
                <div className="flex flex-col gap-8 motion-safe:animate-rise">
                  <div className="flex flex-col gap-2">
                    <h1 className="font-display text-display font-semibold text-ink lg:text-display-lg">
                      Демо-версия
                    </h1>
                    <p className="text-body text-ink-muted">
                      Код на почту здесь не придёт: это копия сайта без сервера. Можно сразу открыть
                      кабинет тестовой мамы — Анны, 25 неделя.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    {/* Обычная <a>: копия Анны лежит на другом basePath (/wmn/anna), next/link его не знает */}
                    <a
                      href={DEMO_USER_HREF}
                      className={buttonClasses({ size: 'lg', fullWidth: true })}
                    >
                      Войти как Анна (демо)
                    </a>
                    <ButtonLink href="/" variant="ghost" fullWidth>
                      Смотреть без входа
                    </ButtonLink>
                  </div>
                </div>
              ) : (
                <LoginForm
                  next={next}
                  initialMode={mode}
                  vkEnabled={getVkConfig() !== null}
                  vkError={first(params.oshibka) === 'vk'}
                />
              )}
              {back.href !== '/' ? (
                <Link
                  href={back.href}
                  className="inline-flex min-h-tap items-center gap-1 self-center rounded-pill px-3 text-body-sm font-medium text-ink-muted transition-colors duration-200 ease-calm hover:text-ink"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={2} />
                  {back.label}
                </Link>
              ) : null}
            </div>
            {/* ПК: тихая подпись внизу колонки уравновешивает шапку */}
            <p className="hidden text-caption text-ink-muted lg:block">
              Для будущих и&nbsp;молодых мам Челябинска и&nbsp;области
            </p>
          </div>
        </div>

        <BrandPanel />
      </div>
    </div>
  )
}

/** Три опоры сервиса — тихие «стеклянные» метки под слоганом панели. */
const PILLARS = [
  { Icon: Building2, label: 'Роддома' },
  { Icon: CalendarDays, label: 'Недели' },
  { Icon: HeartHandshake, label: 'Поддержка' },
] as const

/**
 * Правая половина на ПК — та же история, что и на телефоне: глубокий синий с мягким светом и живое
 * сердце (HeartHero: «тук-тук» и свечение), под ним слоган и три метки разделов. Без волн, фото и лиц.
 */
function BrandPanel() {
  return (
    <div className="hidden p-3 lg:block">
      <div className="sticky top-3 flex h-[calc(100dvh-1.5rem)] min-h-[36rem] flex-col items-center justify-center overflow-hidden rounded-xl bg-inverse bg-[radial-gradient(90%_65%_at_50%_40%,color-mix(in_srgb,var(--color-accent)_55%,var(--color-inverse))_0%,var(--color-inverse)_75%)] px-10 text-on-inverse">
        {/* Тонкий светлый кант по краю панели — объём без тени */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-on-inverse/10 ring-inset"
        />
        <HeartHero className="size-72 [@media(min-height:860px)]:size-96" />
        <div className="relative -mt-4 flex max-w-[30rem] flex-col items-center gap-4 text-center motion-safe:animate-rise motion-safe:[animation-delay:320ms]">
          <p className="font-display text-display-lg font-semibold text-balance">
            Рядом на всём пути
          </p>
          <p className="text-body text-balance text-on-inverse-muted">
            Роддома, неделя за неделей и поддержка в&nbsp;Челябинске и&nbsp;области.
          </p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {PILLARS.map(({ Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-2 rounded-pill bg-on-inverse/[0.08] px-4 py-2 text-body-sm font-medium text-on-inverse ring-1 ring-on-inverse/15 ring-inset"
              >
                <Icon
                  aria-hidden="true"
                  className="size-4 text-on-inverse-accent"
                  strokeWidth={2}
                />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
