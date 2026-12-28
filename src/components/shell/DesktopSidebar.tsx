'use client'

import { LogIn, TriangleAlert, Wallet } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { ShellVariant } from '../mock'
import { ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'
import { BRAND_NAME, BRAND_TAGLINE } from './brand'
import { BrandMark } from './Logo'
import { PHASE_PARAM } from '../flags/phaseParam'
import { isActive, sidebarNav, type NavItem } from './nav'
import { UrgentButton } from './UrgentButton'

/**
 * Левая колонка на ПК (lg ≥1024, docs/design/desktop.md; референс own.page/barnie). Три яруса:
 *  1. Шапка — статична и компактна: знак с названием в строку, «Срочно» и «Красные флаги» рядом.
 *  2. Навигация — сгруппирована по смыслу (sidebarNav в nav.ts); если не влезает по высоте,
 *     прокручивается сама, шапка и подвал остаются на месте.
 *  3. Подвал — вход или профиль и «Доступ и оплата».
 * На мобиле и планшете её нет — там AppHeader и BottomNav.
 */
export function DesktopSidebar({
  variant,
  userName,
}: {
  variant: ShellVariant
  userName: string | null
}) {
  const pathname = usePathname() ?? '/'
  const sections = sidebarNav[variant]
  const quiet = variant === 'quiet'
  const flagsHref =
    variant === 'postpartum' ? `/flagi?etap=${PHASE_PARAM.postpartum}` : '/flagi'
  const flagsActive = isActive(pathname, '/flagi')
  const profileActive = pathname === '/kabinet' || pathname.startsWith('/kabinet/izmenit')

  // Сайдбар закреплён на всю высоту окна (fixed): при прокрутке не сдвигается ни на пиксель.
  // Ширина — токен --spacing-sidebar, такой же отступ у контента в layout.tsx.
  return (
    <aside data-shell className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[var(--spacing-sidebar)] lg:flex-col lg:border-r lg:border-line lg:bg-canvas lg:px-6 lg:pt-8 lg:pb-6 xl:px-8 xl:pt-10">
      {/* 1. Шапка — статичная и компактная: знак с названием в строку, «Срочно» и флаги рядом */}
      <div className="flex shrink-0 flex-col gap-4 pb-4">
        <Link
          href="/"
          aria-label={`${BRAND_NAME} — на главную`}
          className="flex w-fit items-center gap-3 rounded-pill pr-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          {quiet ? null : (
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill bg-hero">
              <BrandMark className="h-9 w-10 text-brand-mark" strokeWidth={2.2} />
            </span>
          )}
          <span className="flex flex-col">
            <span className="font-display text-title-sm leading-tight font-semibold tracking-[-0.02em] text-ink">
              {BRAND_NAME}
            </span>
            <span className="text-caption text-ink-muted">{BRAND_TAGLINE}</span>
          </span>
        </Link>
        <div className="grid grid-cols-1 gap-2 xl:grid-cols-[auto_1fr] [&_a]:whitespace-nowrap [&_button]:whitespace-nowrap">
          <UrgentButton
            size="side"
            className="px-4! dark:ring-2 dark:ring-on-hero/70 in-[.quiet]:ring-2 in-[.quiet]:ring-on-hero/70"
          />
          <Link
            href={flagsHref}
            aria-current={flagsActive ? 'page' : undefined}
            className={cn(
              'flex min-h-12 items-center justify-center gap-2 rounded-pill bg-urgent-soft px-3 text-center text-body-sm leading-tight font-semibold text-urgent-ink transition-shadow duration-200 ease-calm hover:ring-1 hover:ring-urgent/30',
              flagsActive && 'ring-1 ring-urgent/40',
            )}
          >
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
            {variant === 'postpartum' ? 'Флаги после родов' : 'Красные флаги'}
          </Link>
        </div>
      </div>

      {/* 2. Навигация — прокручивается сама, если не влезает */}
      <nav
        aria-label="Основная навигация"
        className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain border-t border-line px-1 py-3 [scrollbar-width:thin]"
      >
        {sections.map((s, i) => (
          <div key={s.title ?? i} className="flex flex-col gap-1">
            {s.title ? (
              <p className="px-3 pb-0.5 text-caption font-medium text-ink-muted">{s.title}</p>
            ) : null}
            <NavList items={s.items} pathname={pathname} />
          </div>
        ))}
      </nav>

      {/* 3. Подвал */}
      <div className="shrink-0 border-t border-line pt-3">
        {userName === null ? (
          <ButtonLink
            href="/login"
            variant="secondary"
            fullWidth
            icon={<LogIn strokeWidth={1.75} />}
          >
            Войти
          </ButtonLink>
        ) : (
          <div className="flex items-center gap-1">
            <Link
              href="/kabinet"
              aria-current={profileActive ? 'page' : undefined}
              className={cn(
                'flex min-h-tap min-w-0 flex-1 items-center gap-3 rounded-pill px-2 transition-colors duration-200 ease-calm',
                profileActive ? 'bg-accent-soft' : 'hover:bg-surface',
              )}
            >
              <span
                aria-hidden="true"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-pill bg-accent-tint text-body-sm font-bold text-accent-ink"
              >
                {(userName.trim()[0] ?? 'П').toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-body-sm font-medium text-ink">
                  {userName.trim() || 'Профиль'}
                </span>
                <span className="truncate text-caption text-ink-muted">
                  {quiet ? 'Профиль и тихий режим' : 'Профиль и настройки'}
                </span>
              </span>
            </Link>
            {quiet ? null : (
              <Link
                href="/kabinet/podpiska"
                aria-label="Доступ и оплата"
                title="Доступ и оплата"
                aria-current={isActive(pathname, '/kabinet/podpiska') ? 'page' : undefined}
                className="inline-flex size-tap shrink-0 items-center justify-center rounded-pill text-accent transition-colors duration-200 ease-calm hover:bg-surface aria-[current=page]:bg-surface"
              >
                <Wallet aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </Link>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}

function NavList({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <ul className="flex flex-col">
      {items.map((item) => {
        const active = isActive(pathname, item.href.split('?')[0]!)
        const Icon = item.icon
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-tap items-center gap-3 rounded-pill px-3 text-body-sm transition-colors duration-200 ease-calm',
                active ? 'bg-accent-soft font-semibold text-accent-ink' : 'font-medium text-ink hover:bg-surface',
              )}
            >
              <Icon
                aria-hidden="true"
                className="size-5 shrink-0 text-accent"
                strokeWidth={1.75}
              />
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
