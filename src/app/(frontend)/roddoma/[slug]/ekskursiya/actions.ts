'use server'

import { redirect } from 'next/navigation'
import { ValidationError } from 'payload'

import type { BookingFieldErrors, BookingState, BookingValues } from '@/components/excursion/types'
import { toLocalDateTime } from '@/data/dates'
import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { normalizePhone } from '@/lib/phone'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function str(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v.trim() : ''
}

/**
 * Создаёт заявку на экскурсию от имени вошедшей пользовательницы.
 * Все проверки, которые важны для безопасности и вместимости, — в access и хуках коллекции;
 * здесь только разбор формы и понятные сообщения.
 */
export async function submitExcursionRequest(
  slug: string,
  _prev: BookingState,
  formData: FormData,
): Promise<BookingState> {
  if (!SLUG_RE.test(slug)) redirect('/roddoma')
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/roddoma/${slug}/ekskursiya`)}`)

  const values: BookingValues = {
    excursion: str(formData, 'excursion'),
    name: str(formData, 'name').slice(0, 80),
    phone: str(formData, 'phone'),
    remember: formData.get('remember') === 'on',
    consent: formData.get('consent') === 'on',
  }

  const fieldErrors: BookingFieldErrors = {}
  if (!/^\d+$/.test(values.excursion)) fieldErrors.excursion = 'Выберите дату экскурсии.'
  if (!values.name) fieldErrors.name = 'Укажите имя, чтобы роддом знал, кого ждать.'
  const phone = normalizePhone(values.phone)
  if (!values.phone) fieldErrors.phone = 'Укажите телефон, чтобы роддом мог связаться.'
  else if (!phone)
    fieldErrors.phone = 'Проверьте номер: нужен российский телефон, 10 цифр после +7.'
  if (!values.consent) fieldErrors.consent = 'Без согласия мы не сможем передать заявку роддому.'
  if (Object.keys(fieldErrors).length > 0 || !phone) return { status: 'error', fieldErrors, values }

  const payload = await getPayloadClient()

  // Слот должен принадлежать роддому из адреса: иначе ссылка «на один роддом» записала бы в другой.
  const excursion = await payload
    .findByID({
      collection: 'excursions',
      id: Number(values.excursion),
      depth: 1,
      overrideAccess: false,
    })
    .catch(() => null)
  const maternity =
    excursion && typeof excursion.maternity === 'object' ? excursion.maternity : null
  if (!excursion || !maternity || maternity.slug !== slug) {
    return {
      status: 'error',
      fieldErrors: { excursion: 'Эта дата больше недоступна. Выберите другую.' },
      values,
    }
  }

  try {
    await payload.create({
      collection: 'excursion-requests',
      data: {
        excursion: excursion.id,
        name: values.name,
        phone,
        status: 'new',
        // Хук поставит своё серверное время; здесь — признак, что согласие получено.
        sharingConsentAt: new Date().toISOString(),
      },
      overrideAccess: false,
      user,
    })
  } catch (err) {
    if (err instanceof ValidationError) {
      const first = err.data.errors[0]
      const key = first?.path === 'sharingConsentAt' ? 'consent' : 'excursion'
      return {
        status: 'error',
        fieldErrors: { [key]: first?.message ?? 'Проверьте форму.' },
        values,
      }
    }
    payload.logger.error({
      err,
      msg: `Не удалось создать заявку на экскурсию, пользователь ${user.id}`,
    })
    return {
      status: 'error',
      message: 'Не получилось отправить заявку. Проверьте интернет и попробуйте ещё раз.',
      fieldErrors: {},
      values,
    }
  }

  if (values.remember && user.phone !== phone) {
    // Ошибка сохранения телефона в профиль не должна отменять уже отправленную заявку.
    await payload
      .update({ collection: 'users', id: user.id, data: { phone }, overrideAccess: false, user })
      .catch((err: unknown) =>
        payload.logger.warn({ err, msg: `Телефон не сохранён в профиль, пользователь ${user.id}` }),
      )
  }

  return {
    status: 'ok',
    slotAt: toLocalDateTime(excursion.startsAt),
    maternityName: maternity.name,
    maternitySlug: maternity.slug,
  }
}
