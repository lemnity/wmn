'use client'

import { CircleAlert } from 'lucide-react'
import { useActionState } from 'react'

import { Button, ButtonLink } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { LAB_OCR_CONSENT } from './labText'

/** Отдельное согласие на передачу фото бланка в GigaChat (consents.type = lab_ocr). */
export function OcrConsentForm({
  documentId,
  action,
}: {
  documentId: string
  action: (prev: { error?: string }, formData: FormData) => Promise<{ error?: string }>
}) {
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="documentId" value={documentId} />
      <section className="flex flex-col gap-3 rounded-md bg-surface p-4">
        <h2 className="text-body font-semibold text-ink">{LAB_OCR_CONSENT.title}</h2>
        <p className="text-caption text-ink-muted">{LAB_OCR_CONSENT.placeholder}</p>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-body-sm text-ink">
          {LAB_OCR_CONSENT.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className="h-px bg-line" aria-hidden="true" />
        <Checkbox
          name="consent"
          label="Согласна передать фото бланка в GigaChat для распознавания"
        />
      </section>
      {state.error ? (
        <p role="alert" className="flex items-start gap-2 px-1 text-body-sm font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          {state.error}
        </p>
      ) : null}
      <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Сохраняем…">
        Продолжить
      </Button>
      <ButtonLink href={`/kabinet/analizy/dobavit?doc=${documentId}`} variant="ghost" fullWidth>
        Ввести вручную
      </ButtonLink>
    </form>
  )
}
