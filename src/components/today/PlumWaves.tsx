/**
 * Фон сливовой карточки «Путь»: три слоя мягких волн в нижней части, плывут с разной скоростью
 * (параллакс). Декор: aria-hidden, под контентом (родитель — `isolate`, волны `-z-10`).
 * Каждая волна — два одинаковых периода; слой шириной 200% сдвигается на −50% и повторяется
 * бесшовно. При reduced motion волны просто лежат.
 */
function wavePath(amp: number) {
  const a = (y: number) => 40 + (y - 40) * amp
  const one = `C 50 ${a(10)}, 150 ${a(70)}, 200 40 S 350 ${a(10)}, 400 40`
  const two = `C 450 ${a(10)}, 550 ${a(70)}, 600 40 S 750 ${a(10)}, 800 40`
  return `M0 40 ${one} ${two} V 120 H 0 Z`
}

const LAYERS = [
  {
    d: wavePath(1),
    className: 'fill-on-inverse-accent/[0.07] motion-safe:animate-wave-slow',
    top: '8%',
  },
  { d: wavePath(0.7), className: 'fill-peach/[0.07] motion-safe:animate-wave-mid', top: '30%' },
  {
    d: wavePath(0.5),
    className: 'fill-on-inverse-accent/[0.06] motion-safe:animate-wave-fast',
    top: '52%',
  },
]

export function PlumWaves() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[42%] overflow-hidden"
    >
      {LAYERS.map((l, i) => (
        <svg
          key={i}
          viewBox="0 0 800 120"
          preserveAspectRatio="none"
          className={`absolute left-0 h-full w-[200%] ${l.className}`}
          style={{ top: l.top }}
        >
          <path d={l.d} />
        </svg>
      ))}
    </div>
  )
}
