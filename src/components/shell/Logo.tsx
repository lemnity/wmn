import Link from 'next/link'

/** Плейсхолдер словесного знака. После выбора названия меняется только этот компонент. */
export function Logo() {
  return (
    <Link href="/" aria-label="Скоро встреча — на главную" className="inline-flex min-h-tap items-center gap-2 rounded-sm">
      <svg aria-hidden="true" viewBox="0 0 28 28" className="size-7 shrink-0">
        <circle cx="14" cy="14" r="13" className="fill-accent-soft" />
        <path d="M5 18 C 10 14, 16 20, 23 15" className="stroke-accent" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="font-display text-body font-semibold leading-tight text-ink">Скоро встреча</span>
    </Link>
  )
}
