import { BrandMark } from '../shell/Logo'
import { cn } from '../ui/cn'

/**
 * «Сердце» — герой синего экрана входа на телефоне: крупный знак стоит ровно и бьётся «тук-тук» с паузой
 * (heart-lub, 2 с), за ним в такт вспыхивает свет. Слои: широкий неподвижный ореол (глубина фона),
 * пульсирующее свечение и сам знак. Без волн и колец. Только CSS; при «уменьшить движение» всё стоит.
 * Размер задаёт родитель через className (по умолчанию 14rem).
 */
export function HeartHero({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative grid size-56 place-items-center motion-safe:animate-heart-in',
        className,
      )}
    >
      {/* Ореол: мягкий свет, в котором «висит» сердце, — неподвижный */}
      <span className="absolute -inset-[35%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-on-inverse-accent)_20%,transparent),transparent)]" />
      {/* Свечение: вспыхивает на «тук» и чуть слабее на «тук» второй */}
      <span className="absolute inset-[6%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-on-inverse-accent)_55%,transparent)_0%,color-mix(in_srgb,var(--color-on-inverse-accent)_18%,transparent)_55%,transparent)] motion-safe:animate-heart-glow" />
      <BrandMark
        className="relative h-auto w-[58%] text-on-inverse drop-shadow-[0_0_10px_color-mix(in_srgb,var(--color-on-inverse-accent)_80%,transparent)] motion-safe:animate-heart-lub"
        strokeWidth={2.2}
      />
    </span>
  )
}
