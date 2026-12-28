import { useId } from 'react'

import type { EggStage } from '@/lib/eggProgress'

import { cn } from '../ui/cn'

/**
 * Рисунок «Яичко» (art-direction.md, раздел 11). Поле 48×56, низ яйца — y 53, тень на земле — y 54.
 * Стиль — как у знака логотипа: тонкая терракотовая линия с маленьким разрывом у макушки,
 * плоская кремовая заливка, мягкая тень-полумесяц справа, блик слева. Градиентов нет.
 * Цвета — токены --color-egg-* / --color-chick-* (светлая и тёмная тема). Декоративный: aria-hidden.
 */

const EGG = 'M24 5C34.5 5 42 22 42 34C42 45.5 34 53 24 53C14 53 6 45.5 6 34C6 22 13.5 5 24 5Z'
/** Контур с разрывом у макушки — как незамкнутая линия знака. */
const EGG_OUTLINE =
  'M29.35 6.52C36.96 10.96 42 24.16 42 34C42 45.5 34 53 24 53C14 53 6 45.5 6 34C6 22 13.5 5 24 5C24.84 5 25.66 5.11 26.46 5.32'
/** Тень-полумесяц на правом боку. */
const SHADE =
  'M31.5 8.5C38.5 15 42 25 42 34C42 45.5 34 53 24 53C18.5 53 14 51 10.8 47.4C15.6 49.6 21.4 49.8 26.4 47.8C33.6 44.8 37.6 37.6 37.6 29.6C37.6 21.6 35.2 14 31.5 8.5Z'

/** Линия раскола для «hatching»: крышечка отделяется по ней. */
const SPLIT = [
  [2, 28.5],
  [8.5, 26],
  [12.5, 30],
  [17, 26.4],
  [21, 30.4],
  [25.5, 26.4],
  [29.5, 30.4],
  [34, 26.6],
  [38, 30],
  [46, 27],
] as const
/** Край половинки скорлупы у птенчика — мелкие зубчики, ниже линии раскола. */
const RIM_FRONT = [
  [2, 33],
  [6.5, 34.6],
  [9.5, 32],
  [13, 35],
  [16.5, 32.2],
  [20, 35.2],
  [23.5, 32.4],
  [27, 35.2],
  [30.5, 32.2],
  [34, 35],
  [37.5, 32],
  [41, 34.4],
  [46, 32.6],
] as const
/** Задняя стенка — внутренняя сторона скорлупы видна чуть выше переднего края. */
const RIM_BACK = RIM_FRONT.map(([x, y], i) => [x, y - (i % 2 ? 1.2 : 3.2)] as const)

type Pts = readonly (readonly [number, number])[]
const line = (pts: Pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
const below = (pts: Pts) => `${line(pts)}L50 60L-2 60Z`
const above = (pts: Pts) => `${line(pts)}L50 -4L-2 -4Z`

const HAIRLINE = 'M31.6 14.8L33.5 18.2L31.7 20.4L34.1 24'
/** Сетка трещин: основная ломаная вокруг яйца и тонкие ответвления — как паутинка, не как разлом. */
const CRACKS = [
  'M13.5 25.6L16.4 27.4L19 25L21.8 27.6L24.6 25.2L27.4 27.8L30.2 25.4L32.6 26.8',
  'M32.6 26.8L34.1 24.6L33.4 22L35 19.6',
  'M33.4 22L31.6 20.8',
  'M21.8 27.6L21.2 30.2L22.4 32',
  'M27.4 27.8L28.6 30.4',
  'M13.5 25.6L12.2 23.4',
  'M16.4 27.4L15.8 29.6',
]

const stroke = {
  fill: 'none',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export type EggFigureProps = {
  stage: EggStage
  /** Ступень роста птенчика 0..2 (stage = chick). */
  growth?: 0 | 1 | 2
  /** Покачивание крышечки (hatching) и прыжки птенчика (chick) — только motion-safe. */
  animate?: boolean
  className?: string
}

export function EggFigure({ stage, growth = 0, animate = true, className }: EggFigureProps) {
  const uid = useId().replace(/:/g, '')
  const id = (name: string) => `egg-${uid}-${name}`
  const url = (name: string) => `url(#${id(name)})`

  /** Скорлупа: заливка, тень-полумесяц, блик, контур. */
  const shell = (withHighlight = true) => (
    <>
      <path d={EGG} className="fill-egg-shell" />
      <path d={SHADE} className="fill-egg-shade" clipPath={url('egg')} />
      {withHighlight ? (
        <ellipse
          cx="16.2"
          cy="19.5"
          rx="2.6"
          ry="6.2"
          transform="rotate(24 16.2 19.5)"
          className="fill-white/70"
        />
      ) : null}
      <path d={EGG_OUTLINE} {...stroke} strokeWidth={1.5} className="stroke-egg-line" />
    </>
  )

  return (
    <svg aria-hidden="true" viewBox="0 0 48 56" className={cn('block overflow-visible', className)}>
      <defs>
        <clipPath id={id('egg')}>
          <path d={EGG} />
        </clipPath>
        <clipPath id={id('top')}>
          <path d={above(SPLIT)} />
        </clipPath>
        <clipPath id={id('bottom')}>
          <path d={below(SPLIT)} />
        </clipPath>
        <clipPath id={id('front')}>
          <path d={below(RIM_FRONT)} />
        </clipPath>
        <clipPath id={id('back')}>
          <path d={below(RIM_BACK)} />
        </clipPath>
        <clipPath id={id('chick')}>
          <ellipse cx="28.5" cy="41" rx="11" ry="9.8" />
          <circle cx="31" cy="26.5" r="8" />
        </clipPath>
      </defs>

      {/* Тень на земле — нейтральная, видна и на бежевом, и на тёмном */}
      <ellipse
        cx="24"
        cy="54.3"
        rx="12.5"
        ry="1.7"
        className={cn('fill-black/15', stage === 'chick' && 'hidden')}
      />

      {stage === 'whole' || stage === 'hairline' || stage === 'cracked' ? (
        <g>
          {shell()}
          {stage === 'hairline' ? (
            <path d={HAIRLINE} {...stroke} strokeWidth={0.9} className="stroke-egg-crack" />
          ) : null}
          {stage === 'cracked' ? (
            <g clipPath={url('egg')} {...stroke} strokeWidth={0.85} className="stroke-egg-crack">
              {CRACKS.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
          ) : null}
        </g>
      ) : null}

      {stage === 'hatching' ? (
        <g>
          {/* Сквозь щель видно жёлтое — кто-то внутри */}
          <g clipPath={url('egg')}>
            <rect x="0" y="14" width="48" height="20" className="fill-chick" />
            <path d="M6 31L42 31" {...stroke} strokeWidth={6} className="stroke-chick-shade" />
          </g>
          {/* Нижняя часть скорлупы */}
          <g clipPath={url('bottom')}>{shell(false)}</g>
          <path
            d={line(SPLIT)}
            clipPath={url('egg')}
            {...stroke}
            strokeWidth={1}
            className="stroke-egg-crack"
          />
          {/* Крышечка: приподнята, на шарнире слева */}
          <g className={cn(animate && 'motion-safe:animate-egg-peek')}>
            <g transform="rotate(-12 7.4 27.4)">
              <g clipPath={url('top')}>{shell()}</g>
              <path
                d={line(SPLIT)}
                clipPath={url('egg')}
                {...stroke}
                strokeWidth={1}
                className="stroke-egg-crack"
              />
            </g>
          </g>
          {/* Пара осколков у основания */}
          <path
            d="M38.6 52.6L41.4 51.2L42.4 53.4Z"
            strokeWidth={0.8}
            {...stroke}
            className="fill-egg-shell stroke-egg-line"
          />
          <path
            d="M5.4 53.2L7.2 51.4L8.8 53.6Z"
            strokeWidth={0.8}
            {...stroke}
            className="fill-egg-shell stroke-egg-line"
          />
        </g>
      ) : null}

      {stage === 'chick' ? <Chick growth={growth} animate={animate} url={url} /> : null}
    </svg>
  )
}

/**
 * После родов птенчик уже снаружи: стоит на лапках рядом с пустой половинкой скорлупы
 * и время от времени подпрыгивает (только motion-safe; иначе просто стоит).
 * Растёт ступенями: growth 0 → 1 → 2 (14-я и 28-я недели после родов).
 */
const CHICK_SCALE = [0.8, 0.9, 1] as const

function Chick({
  growth,
  animate,
  url,
}: {
  growth: 0 | 1 | 2
  animate: boolean
  url: (name: string) => string
}) {
  const s = CHICK_SCALE[growth]
  const grow = `translate(29 53) scale(${s}) translate(-29 -53)`
  const body = { cx: 28.5, cy: 41, rx: 11, ry: 9.8 }
  const head = { cx: 31, cy: 26.5, r: 8 }
  return (
    <g>
      {/* Пустая половинка скорлупы — уменьшенная копия нижней части яйца */}
      <g transform="translate(0.5 31.6) scale(0.42)">
        <g clipPath={url('egg')}>
          <path d={below(RIM_BACK)} className="fill-egg-shade" />
        </g>
        <g clipPath={url('front')}>
          <path d={EGG} className="fill-egg-shell" />
          <path d={SHADE} className="fill-egg-shade" clipPath={url('egg')} />
          <path d={EGG_OUTLINE} {...stroke} strokeWidth={3.4} className="stroke-egg-line" />
        </g>
        <path
          d={line(RIM_FRONT)}
          clipPath={url('egg')}
          {...stroke}
          strokeWidth={2.6}
          className="stroke-egg-line"
        />
      </g>
      {/* Осколок рядом */}
      <path
        d="M41.6 53.4L43.8 51.6L45.2 53.6Z"
        strokeWidth={0.8}
        {...stroke}
        className="fill-egg-shell stroke-egg-line"
      />

      {/* Тень птенчика: сжимается, когда он в прыжке */}
      <ellipse
        cx="29"
        cy="54.3"
        rx={9 * s}
        ry="1.5"
        className={cn(
          'fill-black/15 [transform-box:fill-box] origin-center',
          animate && 'motion-safe:animate-chick-shadow',
        )}
      />

      <g transform={grow}>
        <g
          className={cn(
            '[transform-box:fill-box] origin-bottom',
            animate && 'motion-safe:animate-chick-hop',
          )}
        >
          {/* Лапки */}
          <g {...stroke} strokeWidth={1.2} className="stroke-chick-beak">
            <path d="M25.5 49.5L25 53.2M23 53.4L27 53.4" />
            <path d="M31.5 49.5L32 53.2M30 53.4L34 53.4" />
          </g>
          {/* Контур тела и головы одной линией: толстая обводка под заливкой */}
          <g strokeWidth={2.6} className="fill-egg-line stroke-egg-line">
            <ellipse {...body} />
            <circle {...head} />
          </g>
          {/* Клюв */}
          <path d="M38 24.6L42.6 26.6L38 28.4Z" className="fill-chick-beak" />
          {/* Заливка с мягкой тенью справа-снизу */}
          <g clipPath={url('chick')}>
            <rect x="10" y="10" width="40" height="45" className="fill-chick-shade" />
            <ellipse cx={body.cx - 1.2} cy={body.cy - 1.2} rx={body.rx - 0.6} ry={body.ry - 0.6} className="fill-chick" />
            <circle cx={head.cx - 1} cy={head.cy - 1} r={head.r - 0.6} className="fill-chick" />
          </g>
          {/* Хохолок */}
          <path
            d="M29.6 18.6C29 16.4 30.2 14.7 32.1 15"
            {...stroke}
            strokeWidth={1.2}
            className="stroke-egg-line"
          />
          <path
            d="M32 18.7C32.6 17.2 34 16.7 35.2 17.3"
            {...stroke}
            strokeWidth={1.2}
            className="stroke-egg-line"
          />
          {/* Глаз с бликом, щёчка */}
          <circle cx="34.3" cy="25" r="1.35" className="fill-chick-eye" />
          <circle cx="34.75" cy="24.55" r="0.42" className="fill-white" />
          <circle cx="35.6" cy="29.4" r="1.6" className="fill-chick-beak/25" />
          {/* Крылышко; подрастает вместе с птенчиком */}
          <path
            d={
              growth === 0
                ? 'M21.5 38C20.2 41 21.8 44.2 25.6 44.4C25.8 41.6 24.3 39.3 21.5 38Z'
                : 'M20.6 37C18.6 40.8 20.8 45 25.8 45.2C26.2 41.6 24.2 38.6 20.6 37Z'
            }
            strokeWidth={1.1}
            {...stroke}
            className="fill-chick-shade stroke-egg-line"
          />
          {/* Хвостик — на последней ступени */}
          {growth === 2 ? (
            <path
              d="M17.8 39.2L14.6 36.8L15.6 40.6L13.8 41.6L17.6 42.4"
              {...stroke}
              strokeWidth={1.1}
              className="fill-chick stroke-egg-line"
            />
          ) : null}
        </g>
      </g>
    </g>
  )
}
