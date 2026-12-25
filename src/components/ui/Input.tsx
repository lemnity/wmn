'use client'

import { useId, type InputHTMLAttributes } from 'react'

import { cn } from './cn'
import { controlClasses, describedBy, FieldShell } from './Field'

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  label: string
  hint?: string
  error?: string
  optional?: boolean
  id?: string
}

export function Input({ label, hint, error, optional, id, className, ...rest }: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <FieldShell id={inputId} label={label} hint={hint} error={error} optional={optional} className={className}>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        className={cn(controlClasses(Boolean(error)), 'h-12')}
        {...rest}
      />
    </FieldShell>
  )
}
