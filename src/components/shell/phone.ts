/** Общие утилиты для телефонов (без 'use client' — можно вызывать на сервере). */

export const MATERNITY_PHONE_KEY = 'wmn:maternityPhone'

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}
