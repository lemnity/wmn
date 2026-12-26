import { cn } from '../ui/cn'

/**
 * Условная карта для карточки «Подобрать роддом» (ПК-главная гостя). Это иллюстрация в духе «Тропинки»,
 * а не схема города: мягкие пятна районов, тонкие горизонтали, тропинка от «вы здесь» к подходящему
 * роддому и две метки других роддомов. Без названий и без реальной географии.
 * Цвета берутся из токенов, поэтому тёмная тема подхватывается сама.
 * fill — фон всей карточки (absolute inset-0, slice: рисунок обрезается, не искажается); подложку под текст
 * рисует карточка.
 */
export function PodborMap({ fill = false, className }: { fill?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      // fill: высокий кадр (−20…200) — сердце и «подходит» в верхней трети, низ уходит под подложку с текстом
      viewBox={fill ? '0 -20 360 220' : '0 0 360 120'}
      // fill: привязка к правому верху — сердце и «подходит» видны при любой пропорции карточки
      preserveAspectRatio={fill ? 'xMaxYMin slice' : 'xMidYMid slice'}
      className={cn(
        'block w-full bg-surface',
        fill ? 'absolute inset-0 h-full' : 'h-28 xl:h-32 rounded-lg',
        className,
      )}
    >
      {/* Мягкие пятна районов */}
      <path
        d="M-10 70 C 20 40, 70 46, 96 70 S 120 130, 60 134 S -30 110, -10 70 Z"
        className="fill-peach/25"
      />
      <path
        d="M228 -12 C 270 -6, 300 18, 286 44 S 230 70, 214 40 S 196 -16, 228 -12 Z"
        className="fill-accent-tint"
      />
      <path
        d="M300 78 C 330 66, 372 80, 370 104 S 330 134, 300 124 S 274 88, 300 78 Z"
        className="fill-done-soft"
      />

      {/* Горизонтали: фактура без лишних деталей */}
      <g className="fill-none stroke-line-strong/70" strokeWidth="1">
        <path d="M-10 22 C 60 6, 120 34, 190 18 S 300 4, 370 16" />
        <path d="M-10 104 C 70 92, 150 116, 230 98 S 320 86, 370 96" />
        <path d="M120 -6 C 150 30, 140 60, 170 84 S 200 116, 196 130" />
      </g>

      {fill ? (
        // Дополнительные горизонтали и пятно для высокого кадра: без них верх и низ пустые
        <>
          <path
            d="M120 150 C 160 132, 220 140, 250 160 S 280 190, 200 192 S 90 176, 120 150 Z"
            className="fill-peach/20"
          />
          <g className="fill-none stroke-line-strong/70" strokeWidth="1">
            <path d="M-10 -6 C 70 -18, 150 4, 230 -10 S 320 -20, 370 -12" />
            <path d="M-10 146 C 60 134, 130 158, 210 142 S 320 128, 370 140" />
          </g>
        </>
      ) : null}

      {/* Тропинка: пройденная часть сплошная, остаток — пунктиром */}
      <path
        d="M70 84 C 110 84, 120 56, 162 56 S 212 50, 244 32"
        className="fill-none stroke-path-track"
        strokeWidth="3"
        strokeDasharray="2 7"
        strokeLinecap="round"
      />
      <path
        d="M70 84 C 110 84, 120 56, 162 56"
        className="fill-none stroke-path"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* «Вы здесь» */}
      <circle cx="70" cy="84" r="10" className="fill-path/15" />
      <circle cx="70" cy="84" r="5" className="fill-path stroke-surface" strokeWidth="2.5" />

      {/* Другие роддома — тихие метки */}
      <Marker x={40} y={34} />
      <Marker x={318} y={98} />
      <Marker x={186} y={100} />

      {/* Подходящий роддом */}
      <g transform="translate(244 32)">
        <circle r="17" className="fill-accent/12" />
        <circle r="11" className="fill-accent stroke-surface" strokeWidth="2.5" />
        {/* Сердечко */}
        <path
          d="M0 4.2 C -4.6 1, -5.4 -1.6, -3.6 -3.2 C -2.2 -4.4, -0.6 -3.6, 0 -2.4 C 0.6 -3.6, 2.2 -4.4, 3.6 -3.2 C 5.4 -1.6, 4.6 1, 0 4.2 Z"
          className="fill-surface"
        />
      </g>
      <g transform="translate(264 22)">
        <rect
          width="62"
          height="20"
          rx="10"
          className="fill-surface stroke-line-strong"
          strokeWidth="1"
        />
        <text
          x="31"
          y="14"
          textAnchor="middle"
          className="fill-accent-ink text-[10px] font-semibold"
        >
          подходит
        </text>
      </g>
    </svg>
  )
}

function Marker({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="7" className="fill-surface stroke-line-strong" strokeWidth="2" />
      <circle r="2.5" className="fill-accent/45" />
    </g>
  )
}
