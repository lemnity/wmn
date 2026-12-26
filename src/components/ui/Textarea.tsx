'use client'

import { useId, type TextareaHTMLAttributes } from 'react'

import { cn } from './cn'
import { controlClasses, describedBy, FieldShell } from './Field'

export type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
  label: string
  hint?: string
  error?: string
  optional?: boolean
  id?: string
}

export function Textarea({ label, hint, error, optional, id, className, rows = 4, ...rest }: TextareaProps) {
  const autoId = useId()
  const fieldId = id ?? autoId
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} optional={optional} className={className}>
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        className={cn(controlClasses(Boolean(error)), 'min-h-24 resize-y py-3')}
        {...rest}
      />
    </FieldShell>
  )
}
