import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Lora, Onest } from 'next/font/google'
import './styles.css'

import { AppHeader } from '@/components/shell/AppHeader'
import { BottomNav } from '@/components/shell/BottomNav'
import { Grain } from '@/components/editorial/Grain'
import { mockSession, shellVariant } from '@/components/mock'

const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest', display: 'swap' })
const lora = Lora({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-lora',
  style: ['normal', 'italic'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Скоро встреча',
  description: 'Роддома Челябинской области, экскурсии, мероприятия и ваша неделя беременности',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F7F3EC',
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props
  // TODO: заменить мок на сессию Payload (payload.auth): users.stage, users.quietMode.
  const variant = shellVariant(mockSession)
  const htmlClass = [onest.variable, lora.variable, variant === 'quiet' ? 'quiet' : ''].filter(Boolean).join(' ')

  return (
    <html lang="ru" className={htmlClass}>
      <body className="min-h-dvh bg-canvas text-ink antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:shadow-raised"
        >
          Перейти к содержимому
        </a>
        <Grain />
        <AppHeader variant={variant} />
        <main
          id="content"
          tabIndex={-1}
          className="relative z-10 mx-auto w-full max-w-[480px] px-gutter pt-4 pb-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom)+2rem)] focus:outline-none"
        >
          {children}
        </main>
        <BottomNav variant={variant} />
      </body>
    </html>
  )
}
