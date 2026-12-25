'use client'

import { useEffect } from 'react'

/**
 * Регистрирует public/sw.js в продакшене. В dev service worker мешает горячей перезагрузке,
 * поэтому там он не ставится, а оставшийся от `pnpm start` — снимается.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV !== 'production') {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => void r.unregister()))
      return
    }

    const register = async () => {
      try {
        await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
        const ready = await navigator.serviceWorker.ready
        // Просим освежить офлайн-копии «Срочно» и «Красных флагов» (SW сам ограничивает частоту).
        ready.active?.postMessage({ type: 'WARM' })
      } catch {
        // Без service worker сайт работает как обычно, только без офлайна.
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
