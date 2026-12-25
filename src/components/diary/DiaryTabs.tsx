import Link from 'next/link'

import { cn } from '../ui/cn'

/**
 * «Записи / Вопросы врачу» — вид SegmentedControl, но ссылками: вкладка живёт в URL (?tab=doctor),
 * её можно открыть с «Сегодня» и из профиля.
 */
export function DiaryTabs({ current }: { current: 'all' | 'doctor' }) {
  const tabs = [
    { value: 'all', label: 'Записи', href: '/kabinet/dnevnik' },
    { value: 'doctor', label: 'Вопросы врачу', href: '/kabinet/dnevnik?tab=doctor' },
  ] as const
  return (
    <nav aria-label="Разделы дневника" className="flex gap-1 rounded-md bg-surface-sunken p-1">
      {tabs.map((t) => {
        const active = t.value === current
        return (
          <Link
            key={t.value}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-tap flex-1 items-center justify-center rounded-sm px-3 text-center text-body-sm font-medium transition-colors duration-200 ease-calm',
              active ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink',
            )}
          >
            {t.label}
          </Link>
        )
      })}
    </nav>
  )
}
