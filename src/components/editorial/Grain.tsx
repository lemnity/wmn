/**
 * Льняное зерно поверх фона: SVG-шум feTurbulence, data-URI, без запросов.
 * Фиксированный слой, не ловит клики, скрыт от диктора. Светлая тема — multiply, тёмная — screen.
 */
const noise =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .38 0 0 0 0 .28 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

export function Grain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-[0.22] mix-blend-multiply in-[.quiet]:opacity-[0.12] dark:opacity-[0.10] dark:mix-blend-screen"
      style={{ backgroundImage: noise, backgroundSize: '220px 220px' }}
    />
  )
}
