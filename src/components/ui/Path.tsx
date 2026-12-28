import type { CSSProperties, ReactNode } from 'react'

import { cn } from './cn'

/**
 * «Тропинка» (art-direction-v4.md, «Главный элемент»): плавная SVG-линия пути с прогрессом 0..1,
 * вехами и слотом для яичка/птенчика в текущей точке.
 *
 * Движение — один оркестрованный момент: пройденная часть прорисовывается (stroke-dashoffset, 1 с),
 * вехи и маркер проявляются в конце. Всё через motion-safe: при reduced-motion сразу финал.
 * Серверный компонент: точки считаются математически, без getPointAtLength — SSR сразу верный.
 *
 * Доступность: <figure role="img" aria-label={label}> — диктор читает одну фразу целиком
 * («Путь до ПДР: 25 неделя из 40, впереди экскурсия и ПДР»), сама графика скрыта.
 * В тихом режиме тропинки нет (in-[.quiet]:hidden — страховка, экраны её не рендерят).
 */

export type PathMilestone = {
  /** Положение на пути, 0..1 (например, 13/40). */
  at: number
  /** Короткая подпись: «13 нед», «Экскурсия», «ПДР». */
  label: string
  /** Подпись над линией (по умолчанию под). Чередуйте у близких вех. */
  placement?: 'above' | 'below'
}

export type PathShape = 'wave' | 'arc' | 'line'

export type PathProps = {
  /** Пройденная доля пути, 0..1. */
  progress: number
  /** Полное текстовое описание для диктора — обязательно. */
  label: string
  milestones?: PathMilestone[]
  /** Слот в текущей точке: <EggFigure/>, птенчик. Без него — точка. Ставится нижним краем на линию. */
  marker?: ReactNode
  /** Фон под тропинкой: light — овёс/молоко/шапка; plum — сливовый блок (inverse). */
  tone?: 'light' | 'plum'
  /** Цвет пройденного: pregnancy — персик/терракота, postpartum — голубой. */
  stage?: 'pregnancy' | 'postpartum'
  /** Форма: wave — мягкая волна (по умолчанию), arc — дуга-подъём, line — почти прямая. */
  shape?: PathShape
  /** Отношение ширины к высоте рисунка (без полей под маркер и подписи). По умолчанию 4 (на 360px — 90px). */
  aspect?: number
  /** Прорисовка при монтировании (только motion-safe). */
  animate?: boolean
  className?: string
}

const VIEW_W = 360
const PAD_X = 14
const SAMPLES = 160
const CURVE_POINTS = 18

/** Точка линии при параметре t ∈ [0,1] в координатах viewBox. */
function shapePoint(shape: PathShape, t: number, h: number): [number, number] {
  const x = PAD_X + t * (VIEW_W - PAD_X * 2)
  let y: number
  // Линия занимает высоту рисунка от 12% до 88%: место под маркер и подписи даёт обёртка (pt/pb).
  if (shape === 'arc') {
    // Подъём слева-снизу вправо-вверх: мягкая S-образная дуга.
    y = h * (0.88 - 0.76 * (0.5 - 0.5 * Math.cos(Math.PI * t)))
  } else if (shape === 'line') {
    y = h * (0.5 - 0.12 * Math.sin(Math.PI * 2 * t))
  } else {
    // Волна: полтора периода, начинается снизу и приходит наверх, к цели.
    y = h * (0.5 + 0.34 * Math.cos(Math.PI * 3 * t))
  }
  return [x, y]
}

/** Катмулл-Ром → кубические Безье: гладкая кривая через точки. */
function smoothPath(points: Array<[number, number]>): string {
  const p = points
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i]
    const p1 = p[i]
    const p2 = p[i + 1]
    const p3 = p[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

/** Геометрия пути: d и функция «точка на доле длины». Экспорт — для своих визуализаций экранов. */
export function pathGeometry(shape: PathShape = 'wave', aspect = 4) {
  const h = VIEW_W / aspect
  const dense: Array<[number, number]> = []
  for (let i = 0; i <= SAMPLES; i++) dense.push(shapePoint(shape, i / SAMPLES, h))
  const lengths = [0]
  for (let i = 1; i < dense.length; i++) {
    lengths.push(
      lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]),
    )
  }
  const total = lengths[lengths.length - 1]
  const curve: Array<[number, number]> = []
  for (let i = 0; i <= CURVE_POINTS; i++) curve.push(shapePoint(shape, i / CURVE_POINTS, h))

  /** Точка на доле f ∈ [0,1] длины пути. */
  const pointAt = (f: number): [number, number] => {
    const target = Math.min(Math.max(f, 0), 1) * total
    let i = 1
    while (i < lengths.length - 1 && lengths[i] < target) i++
    const seg = lengths[i] - lengths[i - 1] || 1
    const k = (target - lengths[i - 1]) / seg
    return [
      dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * k,
      dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * k,
    ]
  }
  return { width: VIEW_W, height: h, d: smoothPath(curve), pointAt }
}

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`

export function Path({
  progress,
  label,
  milestones = [],
  marker,
  tone = 'light',
  stage = 'pregnancy',
  shape = 'wave',
  aspect = 4,
  animate = true,
  className,
}: PathProps) {
  const p = Math.min(Math.max(Number.isFinite(progress) ? progress : 0, 0), 1)
  const { width, height, d, pointAt } = pathGeometry(shape, aspect)
  const [mx, my] = pointAt(p)
  const plum = tone === 'plum'
  const postpartum = stage === 'postpartum'

  const doneStroke = postpartum
    ? plum
      ? 'stroke-on-inverse-secondary'
      : 'stroke-secondary'
    : plum
      ? 'stroke-path-on-plum'
      : 'stroke-path'
  const doneFill = postpartum
    ? plum
      ? 'bg-on-inverse-secondary'
      : 'bg-secondary'
    : plum
      ? 'bg-path-on-plum'
      : 'bg-path'
  const trackStroke = plum ? 'stroke-path-track-on-plum' : 'stroke-path-track'
  const ringColor = plum ? 'border-inverse' : 'border-surface'
  const labelColor = plum ? 'text-on-inverse-muted' : 'text-ink-muted'
  const reveal = animate ? 'motion-safe:animate-path-fade' : undefined

  return (
    <figure
      role="img"
      aria-label={label}
      className={cn(
        'relative m-0 in-[.quiet]:hidden',
        marker ? 'pt-12' : 'pt-3',
        milestones.some((m) => (m.placement ?? 'below') === 'below') ? 'pb-8' : 'pb-3',
        className,
      )}
    >
      <div className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 size-full overflow-visible"
          fill="none"
        >
          {/* Весь путь: мягкий пунктир «впереди» */}
          <path
            d={d}
            className={trackStroke}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="0.1 9"
          />
          {/* Пройденное: сплошная линия, прорисовывается при монтировании */}
          <path
            d={d}
            pathLength={1}
            className={cn(doneStroke, animate && 'motion-safe:animate-path-draw')}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={`${p} 2`}
            style={{ '--path-dash': p } as CSSProperties}
          />
        </svg>

        {/* Вехи: точка на линии + подпись. HTML поверх SVG — текст не масштабируется вместе с рисунком. */}
        {milestones.map((m) => {
          const [x, y] = pointAt(m.at)
          const passed = m.at <= p + 1e-6
          const above = m.placement === 'above'
          const edge = m.at < 0.1 ? 'start' : m.at > 0.9 ? 'end' : 'center'
          return (
            <span
              key={`${m.at}-${m.label}`}
              aria-hidden="true"
              className={cn('absolute', reveal)}
              style={{ left: pct(x, width), top: pct(y, height) }}
            >
              <span
                className={cn(
                  'absolute top-0 left-0 block size-3 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2',
                  passed
                    ? cn(doneFill, ringColor)
                    : cn(
                        plum
                          ? 'bg-inverse border-path-track-on-plum'
                          : 'bg-surface border-path-track',
                      ),
                )}
              />
              <span
                className={cn(
                  'absolute text-caption leading-tight whitespace-nowrap',
                  labelColor,
                  above ? 'bottom-3' : 'top-3',
                  edge === 'start'
                    ? '-left-1.5'
                    : edge === 'end'
                      ? '-right-1.5'
                      : 'left-0 -translate-x-1/2',
                )}
              >
                {m.label}
              </span>
            </span>
          )
        })}

        {/* Маркер текущей точки: нижним краем на линии; приходит, когда линия дорисована */}
        <span
          aria-hidden="true"
          className={cn(
            'absolute flex -translate-x-1/2 items-end justify-center',
            marker ? '-translate-y-[88%]' : '-translate-y-1/2',
          )}
          style={{ left: pct(mx, width), top: pct(my, height) }}
        >
          {/* Анимация — на внутреннем узле: egg-enter меняет translate и не должен сбить центрирование */}
          <span
            className={cn(
              'flex items-end justify-center',
              animate && 'motion-safe:animate-[egg-enter_480ms_var(--ease-soft-out)_760ms_both]',
            )}
          >
            {marker ?? (
              <span className={cn('block size-5 rounded-pill border-4', doneFill, ringColor)} />
            )}
          </span>
        </span>
      </div>
    </figure>
  )
}
