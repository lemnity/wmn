import { cn } from './cn'

export type StepperProps = {
  /** Короткие названия шагов: «Район», «Партнёр», «Совместное пребывание»… */
  steps: string[]
  /** Текущий шаг, с нуля. */
  current: number
  className?: string
}

/** Прогресс пошагового сценария (подбор роддома). Смысл передаётся текстом «Шаг 2 из 5», полоса — дублирует. */
export function Stepper({ steps, current, className }: StepperProps) {
  const total = steps.length
  const index = Math.min(Math.max(current, 0), total - 1)
  return (
    <nav aria-label="Шаги" className={cn('flex flex-col gap-2', className)}>
      <p className="text-caption font-medium text-ink-muted tabular-nums">
        Шаг {index + 1} из {total}
        <span className="text-ink"> · {steps[index]}</span>
      </p>
      <ol className="flex gap-1">
        {steps.map((step, i) => (
          <li key={step} aria-current={i === index ? 'step' : undefined} className="flex-1">
            <span
              aria-hidden="true"
              className={cn(
                'block h-1.5 rounded-pill transition-colors duration-200 ease-calm',
                i <= index ? 'bg-accent' : 'bg-surface-sunken',
              )}
            />
            <span className="sr-only">
              {step}
              {i < index ? ' — пройден' : i === index ? ' — текущий' : ''}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
