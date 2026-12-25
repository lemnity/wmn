'use client'

import { useActionState, useState } from 'react'

import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { SegmentedControl } from '../ui/SegmentedControl'

type State = { error?: string }

export type ProfileFormValues = {
  name: string
  city: string
  stage: 'pregnant' | 'postpartum'
  dueDate: string
  birthDate: string
  week: number | null
}

/**
 * Имя, город, этап и даты (screens.md 3.17, 4.1). Для беременности — ПДР или «какая сейчас неделя»
 * (ПДР посчитает сервер через dueDateFromWeek). Смена этапа на «Уже родила» — сразу с датой родов.
 */
export function ProfileForm({
  values,
  today,
  action,
  hideStage,
}: {
  values: ProfileFormValues
  today: string
  action: (prev: State, formData: FormData) => Promise<State>
  /** Тихий режим: этап и даты не показываем. */
  hideStage?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const [stage, setStage] = useState(values.stage)
  const [dueMode, setDueMode] = useState<'date' | 'week'>(values.dueDate ? 'date' : 'week')

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Input label="Имя" name="name" autoComplete="given-name" maxLength={80} defaultValue={values.name} optional />
      <Input label="Город" name="city" autoComplete="address-level2" maxLength={80} defaultValue={values.city} optional />

      {hideStage ? (
        <>
          <input type="hidden" name="stage" value={values.stage} />
          <input type="hidden" name="dueMode" value="date" />
          <input type="hidden" name="dueDate" value={values.dueDate} />
          <input type="hidden" name="birthDate" value={values.birthDate} />
        </>
      ) : (
        <>
          <input type="hidden" name="stage" value={stage} />
          <SegmentedControl
            label="Этап"
            value={stage}
            onChange={setStage}
            options={[
              { value: 'pregnant', label: 'Жду малыша' },
              { value: 'postpartum', label: 'Уже родила' },
            ]}
          />

          {stage === 'pregnant' ? (
            <>
              <input type="hidden" name="dueMode" value={dueMode} />
              <SegmentedControl
                label="Как указать срок"
                value={dueMode}
                onChange={setDueMode}
                options={[
                  { value: 'date', label: 'Знаю ПДР' },
                  { value: 'week', label: 'Знаю неделю' },
                ]}
              />
              {dueMode === 'date' ? (
                <Input
                  key="due"
                  label="Предполагаемая дата родов"
                  name="dueDate"
                  type="date"
                  required
                  defaultValue={values.dueDate}
                  hint="Её ставит врач на приёме — она есть в обменной карте."
                />
              ) : (
                <Input
                  key="week"
                  label="Какая сейчас неделя"
                  name="week"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={42}
                  required
                  defaultValue={values.week ?? ''}
                  hint="Посчитаем дату родов от сегодняшнего дня. Потом её можно уточнить."
                />
              )}
            </>
          ) : (
            <Input
              key="birth"
              label="Когда родился ребёнок?"
              name="birthDate"
              type="date"
              required
              max={today}
              defaultValue={values.birthDate || today}
            />
          )}
        </>
      )}

      {state.error ? (
        <p role="alert" className="text-body-sm font-medium text-ink">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Сохраняем…">
        Сохранить
      </Button>
    </form>
  )
}
