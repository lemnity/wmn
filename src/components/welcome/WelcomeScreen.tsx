import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { WELCOME_LOGIN_HREF } from '@/lib/welcome'

import { BrandMark } from '../shell/Logo'
import { UrgentButton } from '../shell/UrgentButton'
import { WelcomeDismiss } from './WelcomeDismiss'

/**
 * Приветственный экран — стартовый для гостя (src/lib/welcome.ts). mode="gate" — поверх главной,
 * прячется после «Посмотреть без входа» до конца сеанса; mode="page" — отдельный адрес /privet.
 * Слива во весь экран, «парящая» плитка со знаком в мягких кольцах,
 * заголовок и одна главная кнопка «Начать» → вход → кабинет. «Срочно» есть и здесь (правило продукта:
 * всегда на виду). Экран лежит внутри <main> (свой слой z-10), поэтому оболочку — шапку, сайдбар, подвал
 * и нижнее меню с [data-shell] — прячут правила «Приветствие» в styles.css.
 * Цвета — пары inverse/on-inverse, поэтому экран одинаково читается в светлой и тёмной теме.
 */
export function WelcomeScreen({ mode }: { mode: 'gate' | 'page' }) {
  return (
    <div
      data-welcome={mode}
      className="fixed inset-0 z-[65] overflow-y-auto bg-inverse text-on-inverse"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-6 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] lg:max-w-[34rem] lg:justify-center lg:py-12">
        <header className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-8 text-on-inverse-accent" strokeWidth={2.4} />
            <span className="flex flex-col leading-tight">
              <span className="font-display text-body font-semibold whitespace-nowrap">
                Мама рядом
              </span>
              <span className="text-caption text-on-inverse-muted max-[359px]:hidden">
                Челябинск и область
              </span>
            </span>
          </span>
          <UrgentButton />
        </header>

        {/* Иллюстрация: кольца — тихий фон, плитка — единственный акцент экрана */}
        <div
          aria-hidden="true"
          className="relative grid min-h-[19rem] flex-1 place-items-center py-8 lg:min-h-[22rem] lg:flex-none [@media(max-height:700px)]:min-h-[13rem] [@media(max-height:700px)]:py-2"
        >
          <span className="relative grid place-items-center [@media(max-height:700px)]:scale-[0.68]">
            <span className="absolute size-[19rem] rounded-full bg-on-inverse-accent/[0.06]" />
            <span className="absolute size-[14rem] rounded-full bg-on-inverse-accent/[0.08]" />
            <span className="absolute size-[9.5rem] rounded-full bg-on-inverse-accent/[0.1]" />
            <span className="relative grid size-40 -rotate-8 place-items-center rounded-[2.75rem] bg-on-inverse shadow-[0_12px_0_0_var(--color-on-inverse-muted),0_36px_60px_-12px_rgb(0_0_0/0.45)] motion-safe:animate-float">
              <BrandMark className="h-20 w-24 text-inverse" strokeWidth={2.6} />
              <span className="absolute -right-3 -bottom-2 size-11 rounded-full bg-peach shadow-[0_6px_0_0_rgb(0_0_0/0.12)]" />
            </span>
          </span>
        </div>

        <div className="flex flex-col items-center gap-3 text-center">
          <h1 className="font-display text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.02em] text-balance">
            Рядом на всём пути
          </h1>
          <p className="max-w-[30ch] text-body text-on-inverse-muted text-pretty">
            Роддома Челябинска и области, ваша неделя и куда обратиться за помощью.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-2">
          <Link
            href={WELCOME_LOGIN_HREF}
            className="group flex min-h-16 items-center rounded-pill bg-on-inverse py-2 pr-2 pl-8 text-inverse transition-[scale] duration-200 ease-calm motion-safe:active:scale-[0.98]"
          >
            <span className="flex-1 text-center text-body font-semibold">Начать</span>
            <span className="grid size-12 place-items-center rounded-pill bg-inverse text-on-inverse transition-transform duration-200 ease-calm group-hover:translate-x-0.5">
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2} />
            </span>
          </Link>
          <p className="text-center text-caption text-on-inverse-muted">
            Вход по email или через VK ID
          </p>
          <WelcomeDismiss
            mode={mode}
            className="mt-2 inline-flex min-h-tap items-center self-center px-3 text-body-sm font-medium text-on-inverse underline-offset-4 hover:underline"
          />
        </div>
      </div>
    </div>
  )
}
