'use server'

import { headers } from 'next/headers'
import { APIError, ValidationError } from 'payload'

import type { ApplicationState, ApplicationValues } from '@/components/specialists/applicationTypes'
import { getPayloadClient } from '@/data/payload'
import { clientIp } from '@/lib/auth/ip'
import { validateApplicationInput } from '@/lib/specialists/application'

function str(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

/**
 * Заявка «Хочу в каталог» — доступна гостям. Проверки, важные для безопасности
 * (согласие, частота, статус), — в хуке коллекции; здесь только разбор формы и понятные сообщения.
 */
export async function submitSpecialistApplication(
  _prev: ApplicationState,
  formData: FormData,
): Promise<ApplicationState> {
  const values: ApplicationValues = {
    name: str(formData, 'name').slice(0, 200),
    specializations: formData.getAll('specializations').filter((v): v is string => typeof v === 'string'),
    phone: str(formData, 'phone').slice(0, 40),
    email: str(formData, 'email').slice(0, 200),
    about: str(formData, 'about').slice(0, 3100),
    consent: formData.get('consent') === 'on',
  }

  const { errors, value } = validateApplicationInput(values)
  if (!value) return { status: 'error', fieldErrors: errors, values }

  const payload = await getPayloadClient()
  try {
    await payload.create({
      collection: 'specialist-applications',
      overrideAccess: false,
      context: { clientIp: clientIp(await headers()) },
      data: {
        name: value.name,
        specializations: value.specializations,
        phone: value.phone,
        email: value.email,
        about: value.about || null,
        // Статус для гостя всё равно выставит хук коллекции.
        status: 'new',
        // Хук поставит своё серверное время; здесь — признак, что согласие получено.
        consentAt: new Date().toISOString(),
      },
    })
  } catch (err) {
    if (err instanceof APIError && err.status === 429) {
      return { status: 'error', message: err.message, fieldErrors: {}, values }
    }
    if (err instanceof ValidationError) {
      return {
        status: 'error',
        message: 'Проверьте поля формы и попробуйте ещё раз.',
        fieldErrors: {},
        values,
      }
    }
    payload.logger.error({ err, msg: 'Не удалось сохранить заявку специалиста' })
    return {
      status: 'error',
      message: 'Не получилось отправить заявку. Проверьте интернет и попробуйте ещё раз.',
      fieldErrors: {},
      values,
    }
  }
  return { status: 'ok' }
}
