import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Onest } from 'next/font/google'
import './styles.css'

import { AppHeader } from '@/components/shell/AppHeader'
import { BottomNav } from '@/components/shell/BottomNav'
import { DesktopSidebar } from '@/components/shell/DesktopSidebar'
import { THEME_SCRIPT } from '@/lib/theme'
import { variantForSession } from '@/components/shell/variant'
import { getSession, type SessionUser } from '@/data/session'
import { InstallPrompt } from '@/components/pwa/InstallPrompt'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'

const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest', display: 'swap' })

export const metadata: Metadata = {
  title: 'Мама рядом — Челябинск и область',
  applicationName: 'Мама рядом',
  description: 'Роддома Челябинской области, экскурсии, мероприятия и ваша неделя беременности',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F3E2D3' },
    { media: '(prefers-color-scheme: dark)', color: '#3A2A22' },
  ],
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
  const htmlClass = [onest.variable, variant === 'quiet' ? 'quiet' : ''].filter(Boolean).join(' ')

  return (
    <html lang="ru" className={htmlClass} suppressHydrationWarning>
      <head>
        {/*
          Тема до первой отрисовки (src/lib/theme.ts): обычный блокирующий inline-скрипт в <head>.
          next/script beforeInteractive в App Router выполняется позже первой отрисовки — было бы мигание.
        */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink antialiased lg:bg-hero">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-raised"
        >
          Перейти к содержимому
        </a>
        <AppHeader variant={variant} />
        {/* ПК (lg+): левая колонка + контент, как own.page/barnie (docs/design/desktop.md). Мобила — без изменений. */}
        <div className="lg:mx-auto lg:grid lg:max-w-[90rem] lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:py-12 xl:grid-cols-[minmax(20rem,1fr)_minmax(0,2fr)] xl:gap-16 xl:px-16 xl:py-16">
          <DesktopSidebar variant={variant} userName={session ? session.name ?? '' : null} />
          <main
            id="content"
            tabIndex={-1}
            className="relative z-10 mx-auto w-full max-w-[480px] px-gutter pt-4 pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+2rem)] focus:outline-none lg:mx-0 lg:max-w-[40rem] lg:p-0 lg:pb-16 lg:has-[[data-wide]]:max-w-none"
          >
            {children}
          </main>
        </div>
        {/* BottomNav сам скрывается на пошаговых сценариях (/podbor и др., см. shell/nav.ts → navHiddenOn). */}
        <BottomNav variant={variant} />
        <InstallPrompt loggedIn={Boolean(session)} />
        <ServiceWorkerRegister />
      </body>
    </html>
  )
}
