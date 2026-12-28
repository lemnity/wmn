'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { deleteAccount } from '@/lib/auth/deleteAccount'

import { CONFIRM_WORD } from './confirm'

export type DeleteFormState = { error: string | null }

/** Удаление аккаунта одной кнопкой (rules.md 2.5): все личные записи, пользователь, выход. */
export async function deleteAccountAction(_prev: DeleteFormState, formData: FormData): Promise<DeleteFormState> {
  const user = await getSessionDoc()
  if (!user) redirect('/login?next=%2Fkabinet%2Fudalit')

  const word = String(formData.get('confirm') ?? '').trim().toLowerCase()
  if (word !== CONFIRM_WORD) return { error: `Чтобы подтвердить, введите слово «${CONFIRM_WORD}».` }

  const payload = await getPayloadClient()
  try {
    await deleteAccount(payload, user.id)
  } catch (err) {
    payload.logger.error({ msg: 'account deletion failed', userId: user.id, err })
    return { error: 'Не получилось удалить аккаунт. Попробуйте ещё раз чуть позже.' }
  }

  // Сессии удалены вместе с пользователем; снимаем и cookie в браузере.
  ;(await cookies()).delete(`${payload.config.cookiePrefix}-token`)
  redirect('/?akkaunt-udalen=1')
}
