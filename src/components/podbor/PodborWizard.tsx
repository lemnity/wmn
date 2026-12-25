'use client'

import { ArrowRight, ChevronLeft, CircleCheck, Minus, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState, useTransition } from 'react'

import { DISTRICTS } from '@/data/labels'

import { MakeMineButton } from '../catalog/MakeMineButton'
import { MaternityRow } from '../catalog/MaternityRow'
import { formatRange } from '../mock'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Notice } from '../ui/Notice'
import { RadioGroup, type RadioOption } from '../ui/RadioGroup'
import { Stepper } from '../ui/Stepper'
import type { PodborAnswers, PodborResult } from './types'

type StepKey = keyof PodborAnswers

type Step = { key: StepKey; short: string; question: string; hint?: string; options: RadioOption[] }

/**
 * Подбор роддома за минуту — screens.md 3.5. Вопросы задаются на клиенте, по одному на экран;
 * расчёт — на сервере (server action с matchMaternities). Регистрация не нужна.
 */
export function PodborWizard({
  months,
  action,
}: {
  /** Варианты месяца родов `YYYY-MM` с подписями — считает сервер, чтобы не зависеть от часов телефона. */
  months: { value: string; label: string }[]
  action: (answers: PodborAnswers) => Promise<PodborResult>
}) {
  const steps: Step[] = [
    {
      key: 'district',
      short: 'Район',
      question: 'Где вы живёте?',
      hint: 'Поставим выше роддома рядом с домом.',
      options: DISTRICTS.map((d) => ({ value: d.value, label: d.label })),
    },
    {
      key: 'partnerBirth',
      short: 'Партнёрские роды',
      question: 'Нужны партнёрские роды?',
      options: [
        { value: 'yes', label: 'Да' },
        { value: 'no', label: 'Нет' },
        { value: 'unknown', label: 'Пока не знаю' },
      ],
    },
    {
      key: 'rooming',
      short: 'Совместное пребывание',
      question: 'Важно совместное пребывание с ребёнком?',
      hint: 'Это когда ребёнок с первых часов в палате рядом с вами.',
      options: [
        { value: 'yes', label: 'Да, важно' },
        { value: 'any', label: 'Не принципиально' },
      ],
    },
    {
      key: 'referral',
      short: 'Направление',
      question: 'Есть направление в конкретный роддом?',
      options: [
        {
          value: 'yes',
          label: 'Да, есть направление',
          description: 'Покажем все роддома, направление учтёте сами',
        },
        {
          value: 'no',
          label: 'Нет, хочу выбрать сама',
          description: 'Покажем роддома, которые принимают по ОМС без направления',
        },
        { value: 'unknown', label: 'Пока не знаю' },
      ],
    },
    {
      key: 'dueMonth',
      short: 'Дата родов',
      question: 'Когда примерно дата родов?',
      hint: 'Необязательно. Нужна, чтобы проверить, не закрыт ли роддом на мойку в эти дни.',
      options: [...months, { value: '', label: 'Пока не знаю' }],
    },
  ]

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<PodborAnswers>({})
  const [result, setResult] = useState<PodborResult | null>(null)
  const [failed, setFailed] = useState(false)
  const [pending, startTransition] = useTransition()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const mounted = useRef(false)

  // Фокус на вопрос при смене шага: диктор читает новый вопрос, клавиатура начинает с него.
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    headingRef.current?.focus()
  }, [index, result])

  const step = steps[index]
  const value = answers[step.key]
  const answered = value !== undefined
  const last = index === steps.length - 1

  const submit = (final: PodborAnswers) => {
    setFailed(false)
    startTransition(async () => {
      try {
        setResult(await action(final))
      } catch {
        setFailed(true)
      }
    })
  }

  const goNext = (skip: boolean) => {
    const next = skip ? { ...answers, [step.key]: undefined } : answers
    if (skip) setAnswers(next)
    if (last) submit(next)
    else setIndex(index + 1)
  }

  const restart = () => {
    setAnswers({})
    setResult(null)
    setIndex(0)
  }

  if (result) {
    return (
      <section aria-labelledby="podbor-result" className="flex flex-col gap-6 pt-4">
        <div className="flex flex-col gap-2">
          <h2
            id="podbor-result"
            ref={headingRef}
            tabIndex={-1}
            className="text-display font-semibold text-ink focus:outline-none"
          >
            Вам подойдут
          </h2>
          <p className="text-body-sm text-ink-muted">
            {result.exact
              ? 'Мы учли ваши ответы. Детали — в карточке роддома.'
              : 'Точного совпадения нет. Вот роддома, которые подходят по большинству пунктов.'}
          </p>
        </div>

        {result.items.length ? (
          <ol className="flex flex-col gap-4">
            {result.items.map((item) => (
              <Card as="li" key={item.maternity.id} padding="none" className="overflow-hidden">
                <ul>
                  <MaternityRow maternity={item.maternity} />
                </ul>
                <div className="flex flex-col gap-3 px-4 pb-4">
                  {item.reasons.length || item.missing.length ? (
                    <ul className="flex flex-col gap-1" aria-label="Почему подходит">
                      {item.reasons.map((r) => (
                        <li key={r} className="flex items-start gap-2 text-body-sm text-ink">
                          <CircleCheck aria-hidden="true" className="mt-1 size-4 shrink-0 text-success" strokeWidth={1.75} />
                          {r}
                        </li>
                      ))}
                      {item.missing.map((r) => (
                        <li key={r} className="flex items-start gap-2 text-body-sm text-ink-muted">
                          <Minus aria-hidden="true" className="mt-1 size-4 shrink-0" strokeWidth={1.75} />
                          <span>
                            <span className="sr-only">Не совпало: </span>
                            {r}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {item.washing ? (
                    <Notice tone="warning">
                      {formatRange(item.washing.startsAt, item.washing.endsAt)} — мойка, это близко к вашей дате.
                      Держите в запасе второй роддом.
                    </Notice>
                  ) : null}
                  <MakeMineButton
                    phone={item.maternity.emergencyPhone}
                    name={item.maternity.name}
                    slug={item.maternity.slug}
                  />
                </div>
              </Card>
            ))}
          </ol>
        ) : (
          <Card tone="sunken">
            <p className="text-body-sm text-ink">
              Пока в каталоге нет роддомов. Загляните позже — роддома добавляются по мере проверки.
            </p>
          </Card>
        )}

        <Button
          variant="ghost"
          className="self-start"
          onClick={restart}
          icon={<RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Пройти заново
        </Button>
        <p className="px-1 text-caption text-ink-muted">
          Подбор учитывает данные, которые прислали роддома. Перед родами уточните условия по телефону.
        </p>
      </section>
    )
  }

  return (
    <div className="flex flex-col">
      <div className="flex min-h-tap items-center">
        {index > 0 ? (
          <Button
            variant="ghost"
            onClick={() => setIndex(index - 1)}
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Назад
          </Button>
        ) : (
          <p className="text-caption font-medium text-ink-muted">Подбор роддома · 1 минута</p>
        )}
      </div>

      <Stepper steps={steps.map((s) => s.short)} current={index} className="mt-3" />

      <form
        className="mt-8 flex flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (answered) goNext(false)
        }}
      >
        <h2 ref={headingRef} tabIndex={-1} className="text-title font-semibold text-balance text-ink focus:outline-none">
          {step.question}
        </h2>
        {step.hint ? <p className="mt-2 text-body-sm text-ink-muted">{step.hint}</p> : null}

        <RadioGroup
          key={step.key}
          legend={step.question}
          hideLegend
          name={`podbor-${step.key}`}
          className="mt-6"
          options={step.options}
          value={value ?? undefined}
          onChange={(v) => setAnswers((a) => ({ ...a, [step.key]: v }))}
        />

        {failed ? (
          <Notice tone="info" className="mt-6" live>
            Не получилось подобрать. Проверьте интернет и нажмите «Показать роддома» ещё раз.
          </Notice>
        ) : null}

        {/* Липкая кнопка шага над нижней навигацией (screens.md 3.5) */}
        <div className="sticky bottom-[calc(var(--spacing-tabbar)+env(safe-area-inset-bottom))] z-20 mt-8 flex flex-col gap-1 bg-canvas py-3">
          <Button
            type="submit"
            size="lg"
            fullWidth
            disabled={!answered}
            loading={pending}
            loadingLabel="Подбираем…"
            icon={last ? undefined : <ArrowRight aria-hidden="true" className="size-5" />}
          >
            {last ? 'Показать роддома' : 'Дальше'}
          </Button>
          <Button variant="ghost" fullWidth onClick={() => goNext(true)} disabled={pending}>
            Пропустить вопрос
          </Button>
        </div>
      </form>
    </div>
  )
}
