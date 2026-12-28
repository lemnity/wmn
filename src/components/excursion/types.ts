/** Состояние формы записи (useActionState). Общее для server action и клиентской формы. */
export type BookingFieldErrors = Partial<Record<'excursion' | 'name' | 'phone' | 'consent', string>>

export type BookingValues = {
  excursion: string
  name: string
  phone: string
  remember: boolean
  consent: boolean
}

export type BookingState =
  | { status: 'idle' }
  | { status: 'error'; message?: string; fieldErrors: BookingFieldErrors; values: BookingValues }
  | { status: 'ok'; slotAt: string; maternityName: string; maternitySlug: string }
