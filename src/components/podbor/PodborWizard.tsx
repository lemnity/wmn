'use client'

import { ArrowRight, Check, ChevronLeft, Minus, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'

import { DISTRICTS } from '@/data/labels'

import { MakeMineButton } from '../catalog/MakeMineButton'
import { formatRange } from '../mock'
import { Button, ButtonLink } from '../ui/Button'
import { cn } from '../ui/cn'
import { Notice } from '../ui/Notice'
import { RadioGroup, type RadioOption } from '../ui/RadioGroup'
import { Stepper } from '../ui/Stepper'
import type { PodborAnswers, PodborItem, PodborResult } from './types'

type StepKey = keyof PodborAnswers

type Criterion = { key: string; label: string; miss: string; test: (item: PodborItem) => boolean }

/**
 * Пункты, которые она отметила, — для полоски совпадений в результате. Только то, о чём просила:
 * пропущенные вопросы и «не важно» не считаем. Описательно, без оценок.
 */
function matchCriteria(a: PodborAnswers): Criterion[] {
  const list: Criterion[] = []
  if (a.district && DISTRICTS.some((d) => d.value === a.district))
    list.push({
      key: 'district',
      label: 'В вашем районе',
      miss: 'В другом районе',
      test: (i) => i.maternity.districtValue === a.district,
    })
  if (a.partnerBirth === 'yes')
    list.push({
      key: 'partner',
      label: 'Партнёрские роды',
      miss: 'Партнёрские роды не указаны',
      test: (i) => i.maternity.serviceValues.includes('partner_birth'),
    })
  if (a.rooming === 'yes')
    list.push({
      key: 'rooming',
      label: 'Совместное пребывание',
      miss: 'Совместное пребывание не указано',
      test: (i) => i.maternity.serviceValues.includes('joint_stay'),
    })
  if (a.referral === 'no')
    list.push({
      key: 'referral',
      label: 'Принимает без направления',
      miss: 'Без направления не принимает',
      test: (i) => i.maternity.serviceValues.includes('oms_no_referral'),
    })
  if (a.dueMonth)
    list.push({
      key: 'washing',
      label: 'Нет санитарных дней рядом с датой родов',
      miss: 'Санитарные дни рядом с датой родов',
      test: (i) => !i.washing,
    })
  return list
}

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
      hint: 'Необязательно. Нужна, чтобы проверить, не закрыт ли роддом на санитарные дни в это время.',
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
    const criteria = matchCriteria(answers)
    return (
      <section aria-labelledby="podbor-result" className="flex flex-col gap-6 pt-4 lg:pt-0">
        <div className="flex flex-col gap-2">
          <h2
            id="podbor-result"
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-title font-semibold tracking-[-0.02em] text-ink focus:outline-none sm:text-display"
          >
            Вам подойдут
          </h2>
          <p className="max-w-[60ch] text-body-sm text-ink-muted">
            {result.exact
              ? 'Мы учли ваши ответы. Подробности в карточке роддома.'
              : 'Точного совпадения нет. Вот роддома, которые подходят по большинству пунктов.'}
          </p>
        </div>

        {result.items.length ? (
          <ol className="grid gap-4 xl:grid-cols-2">
            {result.items.map((item) => {
              const rows = criteria.map((c) => ({ ...c, ok: c.test(item) }))
              const matched = rows.filter((r) => r.ok).length
              return (
                <li
                  key={item.maternity.id}
                  className="relative flex flex-col gap-4 rounded-lg bg-surface p-5"
                >
                  <div className="flex flex-col gap-1">
                    <h3 className="text-title-sm font-semibold text-balance text-ink">
                      <Link
                        href={`/roddoma/${item.maternity.slug}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {item.maternity.name}
                      </Link>
                    </h3>
                    <p className="text-body-sm text-ink-muted">{item.maternity.district}</p>
                    <p className="text-body-sm text-ink-muted">{item.maternity.address}</p>
                  </div>

                  {rows.length ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-2">
                        <p className="text-body-sm font-semibold text-ink tabular-nums">
                          Совпало {matched} из {rows.length}
                        </p>
                        <span aria-hidden="true" className="flex gap-1">
                          {rows.map((r, i) => (
                            <span
                              key={r.key}
                              className={cn(
                                'h-2 flex-1 origin-left rounded-pill',
                                r.ok ? 'bg-accent motion-safe:animate-bar-grow-x' : 'bg-viz-track',
                              )}
                              style={r.ok ? { animationDelay: `${i * 80}ms` } : undefined}
                            />
                          ))}
                        </span>
                      </div>
                      <ul className="flex flex-col gap-1.5" aria-label="Ваши пункты">
                        {rows.map((r) => (
                          <li
                            key={r.key}
                            className={cn(
                              'flex items-start gap-2 text-body-sm',
                              r.ok ? 'text-ink' : 'text-ink-muted',
                            )}
                          >
                            {r.ok ? (
                              <Check
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-accent"
                                strokeWidth={2.25}
                              />
                            ) : (
                              <Minus
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0"
                                strokeWidth={1.75}
                              />
                            )}
                            <span>
                              <span className="sr-only">{r.ok ? 'Совпало: ' : 'Не совпало: '}</span>
                              {r.ok ? r.label : r.miss}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : item.reasons.length ? (
                    <ul className="flex flex-col gap-1.5" aria-label="Почему подходит">
                      {item.reasons.map((r) => (
                        <li key={r} className="flex items-start gap-2 text-body-sm text-ink">
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-accent"
                            strokeWidth={2.25}
                          />
                          {r}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {item.washing ? (
                    <Notice tone="warning">
                      Санитарные дни {formatRange(item.washing.startsAt, item.washing.endsAt)}, это
                      близко к вашей дате. Держите в запасе второй роддом.
                    </Notice>
                  ) : null}
                  <MakeMineButton
                    phone={item.maternity.emergencyPhone}
                    name={item.maternity.name}
                    slug={item.maternity.slug}
                    className="mt-auto"
                  />
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="rounded-lg bg-surface-sunken p-4 text-body-sm text-ink">
            Пока в каталоге нет роддомов. Загляните позже: роддома добавляются по мере проверки.
          </p>
        )}

        <Button
          variant="ghost"
          className="-ml-4 self-start"
          onClick={restart}
          icon={<RotateCcw aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Пройти заново
        </Button>
        <p className="max-w-[60ch] text-caption text-ink-muted">
          Подбор учитывает данные, которые прислали роддома. Перед родами уточните условия по
          телефону.
        </p>
      </section>
    )
  }

  return (
    <div className="flex flex-col lg:max-w-[36rem]">
      <div className="flex min-h-tap items-center">
        {index > 0 ? (
          <Button
            variant="ghost"
            className="-ml-4"
            onClick={() => setIndex(index - 1)}
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Назад
          </Button>
        ) : (
          // Первый шаг: нижнего меню здесь нет, поэтому выход из подбора — явной ссылкой (не тупик).
          <ButtonLink
            href="/roddoma"
            variant="ghost"
            className="-ml-4"
            icon={<ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Роддома
          </ButtonLink>
        )}
        <p className="ml-auto font-display text-body-sm font-semibold text-ink-muted">Подбор роддома</p>
      </div>

      <Stepper steps={steps.map((s) => s.short)} current={index} className="mt-3" />

      <form
        key={index}
        className="mt-8 flex flex-col motion-safe:animate-fade-in"
        onSubmit={(e) => {
          e.preventDefault()
          if (answered) goNext(false)
        }}
      >
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-title font-semibold tracking-[-0.02em] text-balance text-ink focus:outline-none"
        >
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

        {/* Липкая кнопка шага у нижнего края: навигации на этом сценарии нет (screens.md 3.5) */}
        <div className="sticky bottom-0 z-20 mt-8 flex flex-col gap-1 bg-canvas pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:pb-3 lg:flex-row-reverse lg:justify-start lg:gap-3 lg:bg-transparent">
          <Button
            type="submit"
            size="lg"
            fullWidth
            className="lg:w-auto"
            disabled={!answered}
            loading={pending}
            loadingLabel="Подбираем…"
            icon={last ? undefined : <ArrowRight aria-hidden="true" className="size-5" />}
            iconPosition="end"
          >
            {last ? 'Показать роддома' : 'Дальше'}
          </Button>
          <Button
            variant="ghost"
            fullWidth
            className="lg:w-auto"
            onClick={() => goNext(true)}
            disabled={pending}
          >
            Пропустить вопрос
          </Button>
        </div>
      </form>
    </div>
  )
}
