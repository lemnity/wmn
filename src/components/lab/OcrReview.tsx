'use client'

import { ScanText } from 'lucide-react'
import { useState, useTransition } from 'react'

import { Button, ButtonLink } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Notice } from '../ui/Notice'
import { ValuesForm } from './ValuesForm'

type RecognizeState =
  | { status: 'idle' }
  | {
      status: 'ok'
      rows: { indicator: string; label: string; value: string; unit: string; ref: string }[]
    }
  | { status: 'error'; message: string }

/**
 * Экран проверки распознанного: запуск распознавания по нажатию, затем строки для правки.
 * Ничего не сохраняется, пока женщина не отметит каждую строку и не нажмёт «Сохранить проверенное».
 */
export function OcrReview({
  documentId,
  recognize,
  save,
}: {
  documentId: string
  recognize: (id: number) => Promise<RecognizeState>
  save: (prev: { error?: string }, formData: FormData) => Promise<{ error?: string }>
}) {
  const [state, setState] = useState<RecognizeState>({ status: 'idle' })
  const [pending, startTransition] = useTransition()

  if (state.status === 'ok') {
    if (state.rows.length === 0) {
      return (
        <EmptyState
          title="Не нашли показателей на фото"
          description="Так бывает с бликами и мелким шрифтом. Можно ввести показатели вручную."
          action={
            <ButtonLink href={`/kabinet/analizy/dobavit?doc=${documentId}`}>
              Ввести вручную
            </ButtonLink>
          }
        />
      )
    }
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="info" title={`Нашли показателей: ${state.rows.length}`}>
          Сверьте каждую строку с бланком и исправьте, если нужно. Пока вы не нажмёте «Сохранить
          проверенное», ничего не сохраняется.
        </Notice>
        <ValuesForm
          mode="ocr"
          action={save}
          documentId={documentId}
          initialRows={state.rows.map((r) => ({
            indicator: r.label,
            value: r.value,
            unit: r.unit,
            ref: r.ref,
          }))}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {state.status === 'error' ? (
        <Notice tone="info" live>
          {state.message}
        </Notice>
      ) : null}
      <Button
        size="lg"
        fullWidth
        loading={pending}
        loadingLabel="Распознаём… это до минуты"
        icon={<ScanText aria-hidden="true" className="size-5" strokeWidth={2} />}
        onClick={() =>
          startTransition(async () => {
            try {
              setState(await recognize(Number(documentId)))
            } catch {
              setState({
                status: 'error',
                message:
                  'Не получилось распознать бланк. Попробуйте позже или введите показатели вручную.',
              })
            }
          })
        }
      >
        Распознать бланк
      </Button>
      <ButtonLink href={`/kabinet/analizy/dobavit?doc=${documentId}`} variant="ghost" fullWidth>
        Ввести вручную
      </ButtonLink>
    </div>
  )
}
