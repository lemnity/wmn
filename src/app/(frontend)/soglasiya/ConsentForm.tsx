'use client'

import { CircleAlert } from 'lucide-react'
import { useActionState } from 'react'

import { Button, Checkbox } from '@/components/ui'

import type { ConsentFormState } from './actions'

export function ConsentForm({
  action,
  next,
  hasPd,
  hasHealth,
}: {
  action: (prev: ConsentFormState, formData: FormData) => Promise<ConsentFormState>
  next: string
  hasPd: boolean
  hasHealth: boolean
}) {
  const [state, formAction, pending] = useActionState(action, { error: null })

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col rounded-md bg-surface px-4 py-2">
        <Checkbox
          name="pd"
          defaultChecked={hasPd}
          disabled={hasPd}
          label={
            <>
              Согласна на{' '}
              <a href="#politika" className="font-medium text-accent underline underline-offset-2">
                обработку персональных данных
              </a>
            </>
          }
          description={hasPd ? 'Согласие уже дано' : 'Обязательно'}
        />
        <div className="h-px bg-line" aria-hidden="true" />
        <Checkbox
          name="health"
          defaultChecked={hasHealth}
          disabled={hasHealth}
          label={
            <>
              Согласна на обработку{' '}
              <a href="#zdorovie" className="font-medium text-accent underline underline-offset-2">
                данных о здоровье
              </a>
              : срок беременности или дата родов
            </>
          }
          description={
            hasHealth
              ? 'Согласие уже дано'
              : 'Необязательно. Без него не сможем показать вашу неделю, вести дневник и предупредить о санитарных днях роддома.'
          }
        />
      </div>
      {/* Уже данное согласие отправляем скрыто: disabled-чекбоксы в форму не попадают. */}
      {hasPd ? <input type="hidden" name="pd" value="on" /> : null}
      {state.error ? (
        <p role="alert" className="flex items-start gap-2 px-1 text-body-sm font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Сохраняем…">
        Продолжить
      </Button>
    </form>
  )
}
