'use client'

import { useEffect } from 'react'

import { saveMaternity, useStoredMaternity } from '../catalog/savedMaternity'

/**
 * Синхронизирует «Мой роддом» из профиля в localStorage `wmn:maternityPhone`, чтобы телефон
 * был в «Срочно» без интернета. Формат — как у кнопки «Сделать моим роддомом» (savedMaternity.ts).
 * Ничего не рендерит.
 */
export function MaternitySync({ phone, name, slug }: { phone?: string; name: string; slug: string }) {
  const stored = useStoredMaternity()
  const differs = !stored || stored.slug !== slug || stored.phone !== phone
  useEffect(() => {
    if (phone && differs) saveMaternity({ phone, name, slug })
  }, [phone, name, slug, differs])
  return null
}
