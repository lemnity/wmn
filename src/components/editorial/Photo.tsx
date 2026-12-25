import { cn } from '../ui/cn'

type Ratio = '16/9' | '4/3' | '4/5' | '3/2'

const ratioClass: Record<Ratio, string> = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '4/5': 'aspect-[4/5]',
  '3/2': 'aspect-[3/2]',
}

/**
 * Плейсхолдер собственного фото (стоков нет — art-direction 5). Правильные пропорции,
 * подпись-«alt» видна мелко внутри кадра; ниже — редакционная подпись с источником.
 * Заменяется на next/image с тем же aspect и тем же alt.
 */
export function Photo({
  ratio = '16/9',
  alt,
  caption,
  bleed,
  className,
}: {
  ratio?: Ratio
  /** Описание кадра, как будущий alt: «Двухместная палата, окно во двор». */
  alt: string
  caption?: string
  /** На всю ширину экрана, за поля. */
  bleed?: boolean
  className?: string
}) {
  return (
    <figure className={cn(bleed && '-mx-gutter', className)}>
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'relative overflow-hidden bg-surface-sunken',
          ratioClass[ratio],
          bleed ? 'rounded-none' : 'rounded-xl',
        )}
      >
        {/* тонкая штриховка вместо стоковой картинки */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, transparent 0 11px, color-mix(in srgb, var(--color-ink) 7%, transparent) 11px 12px)',
          }}
        />
        <p
          aria-hidden="true"
          className="absolute bottom-3 left-4 right-4 text-caption text-ink-muted"
        >
          <span className="uppercase tracking-[0.12em]">Кадр</span> · {alt}
        </p>
      </div>
      {caption ? (
        <figcaption className={cn('mt-2 text-caption text-ink-muted', bleed && 'px-gutter')}>{caption}</figcaption>
      ) : null}
    </figure>
  )
}
