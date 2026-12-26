'use client'

import { WifiOff } from 'lucide-react'
import { useMemo, useSyncExternalStore } from 'react'

import { MATERNITY_PHONE_KEY } from '@/components/shell/phone'
import { readSavedMaternity, UrgentActions } from '@/components/shell/UrgentSheet'
import { Notice } from '@/components/ui/Notice'

function subscribeStorage(onChange: () => void) {
  // Роддом могли выбрать в соседней вкладке.
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/** Тело страницы /srochno: те же действия, что в листе «Срочно», плюс пометка об офлайне. */
export function UrgentPanel() {
  // Снимок — сырая строка: она стабильна между рендерами, в отличие от разобранного объекта.
  const raw = useSyncExternalStore(
    subscribeStorage,
    () => window.localStorage.getItem(MATERNITY_PHONE_KEY),
    () => null,
  )
  const maternity = useMemo(() => (raw ? readSavedMaternity() : null), [raw])
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  )

  return (
    <div className="flex flex-col gap-4">
      {online ? null : (
        <Notice tone="info" icon={<WifiOff strokeWidth={1.75} />} title="Нет интернета" live>
          Звонки на 103, 112 и в ваш роддом всё равно работают.
        </Notice>
      )}
      <UrgentActions maternity={maternity} />
    </div>
  )
}
