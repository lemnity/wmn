'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ValidationError } from 'payload'

import type {
  SpecialistBookingFieldErrors,
  SpecialistBookingState,
} from '@/components/specialists/bookingTypes'
import { toLocalDateTime } from '@/data/dates'
import { getPayloadClient } from '@/data/payload'
import { getSessionDoc } from '@/data/session'
import { getSpecialistBySlug } from '@/data/specialists'
import { BOOKING_ERRORS } from '@/hooks/specialistBookings'
import { normalizePhone } from '@/lib/phone'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function str(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v.trim() : ''
}

/**
 * Запись к специалисту от имени вошедшей пользовательницы. Оплаты нет — нужен только вход.
 * Занятость, прошедшее время и согласие проверяют access и хук коллекции под блокировкой окна;
 * здесь — разбор формы, принадлежность окна специалисту из адреса и понятные сообщения.
 */
export async function submitSpecialistBooking(
  slug: string,
  _prev: SpecialistBookingState,
  formData: FormData,
): Promise<SpecialistBookingState> {
  if (!SLUG_RE.test(slug)) redirect('/specialisty')
  const page = `/specialisty/${slug}`
  const user = await getSessionDoc()
  if (!user) redirect(`/login?next=${encodeURIComponent(`${page}#zapis`)}`)

  const slotRaw = str(formData, 'slot')
  const name = str(formData, 'name').slice(0, 80)
  const phoneRaw = str(formData, 'phone')
  const comment = str(formData, 'comment')
  const consent = formData.get('consent') === 'on'
  const remember = formData.get('remember') === 'on'

  const fieldErrors: SpecialistBookingFieldErrors = {}
  if (!/^\d+$/.test(slotRaw)) fieldErrors.slot = 'Выберите день и время.'
  if (!name) fieldErrors.name = 'Укажите имя, чтобы специалист знал, как к вам обращаться.'
  const phone = normalizePhone(phoneRaw)
  if (!phoneRaw) fieldErrors.phone = 'Укажите телефон, чтобы специалист мог связаться.'
  else if (!phone)
    fieldErrors.phone = 'Проверьте номер: нужен российский телефон, 10 цифр после +7.'
  if (comment.length > 500) fieldErrors.comment = 'Комментарий — до 500 символов.'
  if (!consent) fieldErrors.consent = 'Без согласия мы не сможем передать заявку специалисту.'
  if (Object.keys(fieldErrors).length > 0 || !phone) return { status: 'error', fieldErrors }

  const payload = await getPayloadClient()
  const specialist = await getSpecialistBySlug(slug, null)
  if (!specialist) redirect('/specialisty')

  // Окно должно принадлежать специалисту из адреса: иначе ссылка на одну карточку записала бы к другому.
  const slot = await payload
    .findByID({
      collection: 'specialist-slots',
      id: Number(slotRaw),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  const slotSpecialist = slot
    ? typeof slot.specialist === 'object'
      ? slot.specialist?.id
      : slot.specialist
    : null
  if (!slot || String(slotSpecialist) !== specialist.id) {
    revalidatePath(page)
    return {
      status: 'error',
      conflict: true,
      message: 'Это время больше недоступно. Выберите другое.',
      fieldErrors: {},
    }
  }

  try {
    await payload.create({
      collection: 'specialist-bookings',
      data: {
        slot: slot.id,
        name,
        phone,
        comment: comment || undefined,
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
      if (first?.path === 'sharingConsentAt') {
        return { status: 'error', fieldErrors: { consent: first.message } }
      }
      // Окно заняли, закрыли или время прошло (в том числе срабатывание уникального индекса).
      revalidatePath(page)
      const known = Object.values(BOOKING_ERRORS) as string[]
      return {
        status: 'error',
        conflict: true,
        message: first && known.includes(first.message) ? first.message : BOOKING_ERRORS.taken,
        fieldErrors: {},
      }
    }
    payload.logger.error({
      err,
      msg: `Не удалось создать запись к специалисту, пользователь ${user.id}`,
    })
    return {
      status: 'error',
      message: 'Не получилось отправить заявку. Проверьте интернет и попробуйте ещё раз.',
      fieldErrors: {},
    }
  }

  if (remember && user.phone !== phone) {
    await payload
      .update({ collection: 'users', id: user.id, data: { phone }, overrideAccess: false, user })
      .catch((err: unknown) =>
        payload.logger.warn({ err, msg: `Телефон не сохранён в профиль, пользователь ${user.id}` }),
      )
  }

  revalidatePath(page)
  revalidatePath('/kabinet/zapisi')
  return { status: 'ok', slotAt: toLocalDateTime(slot.startsAt), specialistName: specialist.name }
}
