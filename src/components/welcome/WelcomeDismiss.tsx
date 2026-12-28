'use client'

import { useRouter } from 'next/navigation'

import { WELCOME_STORAGE_KEY, WELCOMED_ATTR } from '@/lib/welcome'

/**
 * «Посмотреть без входа»: запоминает выбор до конца сеанса и прячет приветствие.
 * На главной (gate) — сразу показывает её, на /privet (page) — переводит на главную.
 */
export function WelcomeDismiss({ mode, className }: { mode: 'gate' | 'page'; className?: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        try {
          sessionStorage.setItem(WELCOME_STORAGE_KEY, '1')
        } catch {
          // приватный режим без хранилища: просто прячем экран на эту загрузку
        }
        document.documentElement.setAttribute(WELCOMED_ATTR, '')
        if (mode === 'page') router.push('/')
        else window.scrollTo({ top: 0 })
      }}
    >
      Посмотреть без входа
    </button>
  )
}
