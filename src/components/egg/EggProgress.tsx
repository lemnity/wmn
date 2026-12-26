import type { CSSProperties } from 'react'

import {
  EGG_TICKS,
  eggCaption,
  eggValueText,
  getEggProgress,
  tickPosition,
  type EggPhase,
} from '@/lib/eggProgress'

import { cn } from '../ui/cn'
import { EggFigure } from './EggFigure'

export type EggProgressProps = {
  phase?: EggPhase
  week: number
  /** День недели 1–7; без него (листаем другую неделю) бегунок стоит в начале недели. */
  day?: number
  isPastDue?: boolean
  isOver?: boolean
  /** hero — крупная цифра (шапка «Сегодня», «Моя неделя»); compact — строка поменьше. */
  size?: 'hero' | 'compact'
  /** onHero — по бежевой шапке; onInverse — на тёмной бенто-карточке (ПК); default — на светлом фоне. */
  tone?: 'default' | 'onHero' | 'onInverse'
  className?: string
}

/**
 * «Яичко» — индикатор срока (art-direction.md, раздел 11): неделя и день + дорожка-ползунок,
 * по которой каждый день чуть-чуть продвигается яйцо. К 36 неделям появляется трещинка,
 * к 38 — сетка трещин, с 40 крышечка приподнята; после родов — птенчик в половинке скорлупы.
 * Это индикатор, а не контрол: role="meter", фокуса нет. Тихий режим: не показывается.
 */
export function EggProgress({
  phase = 'pregnancy',
  week,
  day,
  isPastDue = false,
  isOver = false,
  size = 'hero',
  tone = 'default',
  className,
}: EggProgressProps) {
  const egg = getEggProgress({ phase, week, day, isPastDue, isOver })
  const postpartum = phase === 'postpartum'
  const caption = eggCaption(egg.stage)
  const onHero = tone === 'onHero'
  const onInverse = tone === 'onInverse'
  const hero = size === 'hero'

  const numberColor = onHero
    ? 'text-on-hero'
    : onInverse
      ? postpartum
        ? 'text-on-inverse-secondary'
        : 'text-on-inverse'
      : postpartum
        ? 'text-secondary'
        : 'text-accent'
  const textColor = onHero ? 'text-on-hero' : onInverse ? 'text-on-inverse' : 'text-ink'
  const mutedColor = onHero
    ? 'text-on-hero-muted'
    : onInverse
      ? 'text-on-inverse-muted'
      : 'text-ink-muted'
  const fill = onInverse
    ? postpartum
      ? 'bg-on-inverse-secondary'
      : 'bg-on-inverse-accent'
    : postpartum
      ? 'bg-secondary'
      : 'bg-accent'
  const empty = onHero ? 'bg-on-hero/15' : onInverse ? 'bg-on-inverse/20' : 'bg-ink/10'
  const tick = onHero ? 'bg-on-hero/45' : onInverse ? 'bg-on-inverse/50' : 'bg-ink/35'

  const line1 = postpartum ? 'неделя после родов' : day ? `неделя · ${day} день` : 'неделя'
  const line2 = postpartum ? (day ? `${day} день · из 40` : 'из 40') : (caption ?? 'из 40')

  // Бегунок шириной --egg-w: его центр ходит от w/2 до (100% − w/2), чтобы у 0% и 100% яйцо не вылезало.
  const at = (p: number) => `calc(var(--egg-w) / 2 + ${p.toFixed(5)} * (100% - var(--egg-w)))`
  const vars = { '--egg-w': hero ? '3rem' : '2.5rem' } as CSSProperties

  return (
    <div className={cn('flex flex-col gap-3 in-[.quiet]:hidden', className)}>
      <div aria-hidden="true" className="flex items-end gap-3">
        <span
          className={cn(
            'font-bold leading-[0.85] tracking-[-0.03em] tabular-nums',
            numberColor,
            hero ? 'text-[5.5rem]' : 'text-[3rem]',
          )}
        >
          {week}
        </span>
        <span className="flex flex-col pb-1 text-left">
          <span className={cn('text-body font-semibold tabular-nums', textColor)}>{line1}</span>
          <span className={cn('text-caption tabular-nums', mutedColor)}>{line2}</span>
        </span>
      </div>

      <div
        role="meter"
        aria-label={postpartum ? 'Время после родов' : 'Срок беременности'}
        aria-valuemin={0}
        aria-valuemax={egg.totalDays}
        aria-valuenow={Math.min(egg.elapsedDays, egg.totalDays)}
        aria-valuetext={eggValueText({ phase, week, day }, egg.stage)}
        style={vars}
        className="flex flex-col gap-1.5"
      >
        <div className={cn('relative', hero ? 'h-[3.75rem]' : 'h-[3.125rem]')}>
          {/* Дорожка */}
          <div
            className={cn('absolute inset-x-0 bottom-0 h-1.5 overflow-hidden rounded-pill', empty)}
          >
            <div
              className={cn('absolute inset-y-0 left-0 rounded-pill', fill)}
              style={{ width: at(egg.position) }}
            />
          </div>
          {/* Отметки триместров / каждые 10 недель */}
          {EGG_TICKS[phase].map((w) => {
            const p = tickPosition(w, egg.totalDays)
            return (
              <span
                key={w}
                className={cn(
                  'absolute -bottom-0.5 h-2.5 w-0.5 -translate-x-1/2 rounded-pill',
                  tick,
                )}
                style={{ left: at(p) }}
              />
            )
          })}
          {/* Бегунок-яйцо: стоит на дорожке ровно в своей позиции */}
          <div
            className="absolute bottom-0.5 -translate-x-1/2"
            style={{ left: at(egg.position), width: 'var(--egg-w)' }}
          >
            <div className="motion-safe:animate-egg-enter">
              <div
                className={cn(
                  'origin-bottom',
                  egg.stage === 'hatching' && 'motion-safe:animate-egg-sway',
                )}
                style={{ scale: egg.scale.toFixed(3) }}
              >
                <EggFigure stage={egg.stage} growth={egg.growth} />
              </div>
            </div>
          </div>
        </div>
        {/* Подписи отметок */}
        <div
          aria-hidden="true"
          className={cn('relative h-5 text-caption tabular-nums', mutedColor)}
        >
          {EGG_TICKS[phase].map((w) => (
            <span
              key={w}
              className="absolute top-0 -translate-x-1/2 leading-5"
              style={{ left: at(tickPosition(w, egg.totalDays)) }}
            >
              {w}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
