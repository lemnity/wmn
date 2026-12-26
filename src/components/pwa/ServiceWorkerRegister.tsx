'use client'

import { useEffect } from 'react'

/** Адрес service worker: в dev — режим «только push», без офлайн-кэша (см. public/sw.js). */
export const SW_URL = process.env.NODE_ENV === 'production' ? '/sw.js' : '/sw.js?mode=push'

/**
 * Регистрирует public/sw.js. В продакшене — с офлайн-кэшем «Срочно» и «Красных флагов».
 * В dev кэш мешал бы горячей перезагрузке, поэтому там ставится режим «только push»: так можно
 * проверить уведомления локально. Оставшийся от `pnpm start` полный SW этим же заменяется.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    const register = async () => {
      try {
        await navigator.serviceWorker.register(SW_URL, { scope: '/', updateViaCache: 'none' })
        if (process.env.NODE_ENV !== 'production') return
        const ready = await navigator.serviceWorker.ready
        // Просим освежить офлайн-копии «Срочно» и «Красных флагов» (SW сам ограничивает частоту).
        ready.active?.postMessage({ type: 'WARM' })
      } catch {
        // Без service worker сайт работает как обычно, только без офлайна и push.
      }
    }

    if (document.readyState === 'complete') void register()
    else {
      window.addEventListener('load', register, { once: true })
      return () => window.removeEventListener('load', register)
    }
  }, [])

  return null
}
