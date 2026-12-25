import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Onest } from 'next/font/google'
import './styles.css'

import { AppHeader } from '@/components/shell/AppHeader'
import { BottomNav } from '@/components/shell/BottomNav'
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
  const variant = variantForSession(await getShellSession())
  const htmlClass = [onest.variable, variant === 'quiet' ? 'quiet' : ''].filter(Boolean).join(' ')

  return (
    <html lang="ru" className={htmlClass}>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-raised"
        >
          Перейти к содержимому
        </a>
        <AppHeader variant={variant} />
        <main
          id="content"
          tabIndex={-1}
          className="relative z-10 mx-auto w-full max-w-[480px] px-gutter pt-4 pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+2rem)] focus:outline-none"
        >
          {children}
        </main>
        {/* BottomNav сам скрывается на пошаговых сценариях (/podbor и др., см. shell/nav.ts → navHiddenOn). */}
        <BottomNav variant={variant} />
        <InstallPrompt />
        <ServiceWorkerRegister />
      </body>
    </html>
  )
}
