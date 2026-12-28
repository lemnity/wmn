import React from 'react'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './styles.css'

import { AppHeader } from '@/components/shell/AppHeader'
import { BottomNav } from '@/components/shell/BottomNav'
import { SiteFooter } from '@/components/shell/SiteFooter'
import { FooterGate } from '@/components/shell/FooterGate'
import { DesktopSidebar } from '@/components/shell/DesktopSidebar'
import { THEME_SCRIPT } from '@/lib/theme'
import { WELCOME_SCRIPT } from '@/lib/welcome'
import { variantForSession } from '@/components/shell/variant'
import { getSession, type SessionUser } from '@/data/session'
import { InstallPrompt } from '@/components/pwa/InstallPrompt'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'

import { DEMO_GUEST_HREF, DEMO_USER_NAME, STATIC_DEMO } from '@/lib/demo'

/** Gilroy (веб-лицензия заказчика) — весь интерфейс: текст 400/500, заголовки и крупные числа 600/700. */
const gilroy = localFont({
  src: [
    { path: '../../fonts/gilroy/Gilroy-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../../fonts/gilroy/Gilroy-Medium.woff2', weight: '500', style: 'normal' },
    { path: '../../fonts/gilroy/Gilroy-Semibold.woff2', weight: '600', style: 'normal' },
    { path: '../../fonts/gilroy/Gilroy-Bold.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-gilroy',
  display: 'swap',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
})

export const metadata: Metadata = {
  title: 'Мама рядом — Челябинск и область',
  applicationName: 'Мама рядом',
  description: 'Роддома Челябинской области, экскурсии, мероприятия и ваша неделя беременности',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // По умолчанию светлая тема; тёмную скрипт темы (src/lib/theme.ts) подставит сам, если её выбрали в профиле.
  themeColor: '#E9D7C6',
}

/**
 * Сессия для шапки и навигации. Статические страницы (/srochno — офлайн) собираются без БД,
 * поэтому любая ошибка здесь даёт гостевой вид, а не падение страницы «Срочно».
 */
async function getShellSession(): Promise<SessionUser | null> {
  try {
    return await getSession()
  } catch {
    return null
  }
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  const session = await getShellSession()
  const variant = variantForSession(session)
  const htmlClass = [gilroy.variable, variant === 'quiet' ? 'quiet' : ''].filter(Boolean).join(' ')

  return (
    <html lang="ru" className={htmlClass} suppressHydrationWarning>
      <head>
        {/*
          Тема до первой отрисовки (src/lib/theme.ts): обычный блокирующий inline-скрипт в <head>.
          next/script beforeInteractive в App Router выполняется позже первой отрисовки — было бы мигание.
        */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Приветствие гостя, уже закрытое в этом сеансе, прячем до отрисовки (src/lib/welcome.ts) */}
        <script dangerouslySetInnerHTML={{ __html: WELCOME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-raised"
        >
          Перейти к содержимому
        </a>
        {STATIC_DEMO ? (
          <p className="relative z-[70] bg-inverse px-4 py-2 text-center text-caption text-on-inverse">
            {DEMO_USER_NAME ? (
              <>
                Демо: вы вошли как {DEMO_USER_NAME}. Формы здесь не сохраняются, данные — примеры.{' '}
                <a href={DEMO_GUEST_HREF} className="font-semibold underline underline-offset-4">
                  Выйти из демо
                </a>
              </>
            ) : (
              'Демо-версия для просмотра: запись и формы здесь не работают. Данные — примеры.'
            )}
          </p>
        ) : null}
        <AppHeader variant={variant} />
        {/* ПК (lg+): сайдбар закреплён слева на всю высоту, контент — во всю оставшуюся ширину; масштаб — от ширины окна (styles.css, «Автомасштаб»). */}
        <div className="lg:pl-[var(--spacing-sidebar)]">
          <DesktopSidebar variant={variant} userName={session ? (session.name ?? '') : null} />
          <main
            id="content"
            tabIndex={-1}
            className="relative z-10 mx-auto w-full max-w-[480px] px-gutter pt-4 pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+2rem)] focus:outline-none lg:mx-0 lg:max-w-[46rem] lg:px-12 lg:pt-10 lg:pb-6 xl:px-16 xl:pt-12 lg:has-[[data-wide]]:max-w-none"
          >
            {children}
            {/* На пошаговых экранах без нижнего меню подвала нет (FooterGate → isNavHidden). */}
            <FooterGate>
              <SiteFooter />
            </FooterGate>
          </main>
        </div>
        {/* BottomNav сам скрывается на пошаговых сценариях (/podbor и др., см. shell/nav.ts → navHiddenOn). */}
        <BottomNav variant={variant} />
        {STATIC_DEMO ? null : <InstallPrompt loggedIn={Boolean(session)} />}
        {STATIC_DEMO ? null : <ServiceWorkerRegister />}
      </body>
    </html>
  )
}
