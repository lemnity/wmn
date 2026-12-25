import Link from 'next/link'

/** Плейсхолдер словесного знака на цветной шапке. После выбора названия меняется только этот компонент. */
export function Logo() {
  return (
    <Link href="/" aria-label="Скоро встреча — на главную" className="inline-flex min-h-tap items-center gap-2 rounded-sm">
      <svg aria-hidden="true" viewBox="0 0 28 28" className="size-7 shrink-0">
        <circle cx="14" cy="14" r="13" className="fill-on-hero/20" />
        <path d="M7 15.5 C 10 12, 13 19, 21 13" className="stroke-on-hero" strokeWidth="2.25" fill="none" strokeLinecap="round" />
      </svg>
      <span className="text-body font-bold leading-tight whitespace-nowrap text-on-hero max-[379px]:sr-only">Скоро встреча</span>
    </Link>
  )
}
