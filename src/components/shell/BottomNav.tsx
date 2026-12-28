'use client'

import { ChevronRight, Menu } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import type { ShellVariant } from '../mock'
import { cn } from '../ui/cn'
import { Sheet } from '../ui/Sheet'
import { bottomNav, isActive, isNavHidden, moreNav } from './nav'

/** 5 колонок по ~72px на 360px: подпись 12px, без переноса и обрезки («Специалисты» — самая длинная). */
const tabClasses =
  'flex h-full min-h-tap w-full flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[0.75rem] leading-4 tracking-[-0.01em] transition-colors duration-200 ease-calm'

/**
 * Нижняя навигация: 4 раздела + «Ещё» (лист) — 5 колонок. 64px + safe-area снизу, подписи обязательны.
 * v4: «молоко» с тонкой линией сверху; активная вкладка — лавандовая пилюля под иконкой,
 * которая мягко раскрывается при переходе (motion-safe), подпись — тёмная лаванда.
 */
export function BottomNav({ variant }: { variant: ShellVariant }) {
  const pathname = usePathname() ?? '/'
  const [moreOpen, setMoreOpen] = useState(false)
  const items = bottomNav[variant]
  const sections = moreNav[variant]
  const moreActive = !items.some((item) => isActive(pathname, item.href)) && pathname !== '/kit'

  if (isNavHidden(pathname)) return null

  return (
    <>
      <nav
        data-shell
        aria-label="Основная навигация"
        className="fixed inset-x-0 bottom-0 z-30 border-t lg:hidden border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid h-tabbar max-w-[480px] grid-cols-5">
          {items.map((item) => {
            const active = isActive(pathname, item.href)
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(tabClasses, active ? 'font-semibold text-accent-ink' : 'text-ink-muted hover:text-ink')}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'inline-flex h-8 w-14 items-center justify-center rounded-pill',
                      active && 'bg-accent-soft text-accent motion-safe:animate-bar-grow-x',
                    )}
                  >
                    <Icon className="size-6" strokeWidth={1.75} />
                  </span>
                  {item.label}
                </Link>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen(true)}
              className={cn(tabClasses, moreActive || moreOpen ? 'font-semibold text-accent-ink' : 'text-ink-muted hover:text-ink')}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex h-8 w-14 items-center justify-center rounded-pill',
                  (moreActive || moreOpen) && 'bg-accent-soft text-accent',
                )}
              >
                <Menu className="size-6" strokeWidth={1.75} />
              </span>
              Ещё
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Ещё">
        <div className="flex flex-col gap-6">
          {sections.map((section, index) => (
            <section key={section.title ?? index} aria-label={section.title}>
              {section.title ? <h3 className="mb-2 text-caption font-medium text-ink-muted">{section.title}</h3> : null}
              {/* Разделители с отступом под иконку — как в ListGroup */}
              <ul className="overflow-hidden rounded-lg bg-canvas">
                {section.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <li
                      key={item.href}
                      className="relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-[3.125rem] not-first:before:h-px not-first:before:bg-line"
                    >
                      <Link
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                        className="flex min-h-tap-lg items-center gap-3 px-4 text-body text-ink transition-colors duration-200 ease-calm hover:bg-surface-sunken aria-[current=page]:font-semibold"
                      >
                        <Icon aria-hidden="true" className="size-[22px] shrink-0 text-accent" strokeWidth={1.75} />
                        <span className="flex-1">{item.label}</span>
                        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      </Sheet>
    </>
  )
}
