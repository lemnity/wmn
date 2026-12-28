import type { ApplicationErrors } from '@/lib/specialists/application'

/** Состояние формы «Хочу в каталог» (useActionState): общее для server action и клиента. */
export type ApplicationValues = {
  name: string
  specializations: string[]
  phone: string
  email: string
  about: string
  consent: boolean
}

export type ApplicationState =
  | { status: 'idle' }
  | { status: 'error'; message?: string; fieldErrors: ApplicationErrors; values: ApplicationValues }
  | { status: 'ok' }
