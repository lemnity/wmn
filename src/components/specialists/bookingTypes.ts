/** Состояние формы записи к специалисту (useActionState). Общее для server action и клиента. */
export type SpecialistBookingFieldErrors = Partial<
  Record<'slot' | 'name' | 'phone' | 'comment' | 'consent', string>
>

export type SpecialistBookingState =
  | { status: 'idle' }
  | {
      status: 'error'
      message?: string
      fieldErrors: SpecialistBookingFieldErrors
      /** Время заняли, пока она заполняла форму: вернуть к выбору, слоты уже обновлены. */
      conflict?: boolean
    }
  | { status: 'ok'; slotAt: string; specialistName: string }
