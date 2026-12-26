'use client'

import { Flag } from 'lucide-react'
import { useActionState, useState } from 'react'

import type { ReportState } from '@/app/(frontend)/obyavleniya/actions'
import { LISTING_REPORT_REASONS, type ListingReportReason } from '@/lib/listings/options'

import { Button } from '../ui/Button'
import { Notice } from '../ui/Notice'
import { RadioGroup } from '../ui/RadioGroup'
import { Sheet } from '../ui/Sheet'
import { Textarea } from '../ui/Textarea'

/** Ghost «Пожаловаться» → лист с причинами. Жалобу видит только модератор. */
export function ReportButton({
  id,
  action,
}: {
  id: string
  action: (prev: ReportState, formData: FormData) => Promise<ReportState>
}) {
  const [state, formAction, pending] = useActionState(action, { status: 'idle' } as ReportState)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ListingReportReason | ''>('')

  if (state.status === 'ok') {
    return (
      <Notice tone="success" live>
        Спасибо, жалоба у модератора. Если объявление нарушает правила, его снимут.
      </Notice>
    )
  }

  return (
    <>
      <Button
        variant="ghost"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="-ml-4 self-start"
        icon={<Flag aria-hidden="true" className="size-5" strokeWidth={1.75} />}
      >
        Пожаловаться
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Пожаловаться на объявление"
        description="Модератор проверит объявление. Автор не узнает, кто пожаловался."
      >
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={id} />
          <RadioGroup<ListingReportReason>
            legend="Причина"
            name="reason"
            value={reason || undefined}
            onChange={setReason}
            options={LISTING_REPORT_REASONS.map((r) => ({ value: r.value, label: r.label }))}
          />
          <Textarea label="Комментарий" name="comment" optional rows={3} maxLength={1000} />
          {state.status === 'error' ? (
            <p role="alert" className="text-body-sm font-medium text-ink">
              {state.message}
            </p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={pending}
            loadingLabel="Отправляем…"
            disabled={!reason}
          >
            Отправить жалобу
          </Button>
        </form>
      </Sheet>
    </>
  )
}
