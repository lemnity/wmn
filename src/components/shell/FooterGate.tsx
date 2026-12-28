'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { isNavHidden } from './nav'

/**
 * Подвал не показываем на пошаговых экранах без нижнего меню (/podbor, /login и др., nav.ts → isNavHidden):
 * там внизу липкая кнопка шага, а ссылки на документы отвлекают от сценария.
 * Сам SiteFooter остаётся серверным — сюда он приходит готовым children (атрибут data-shell сохраняется).
 */
export function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/'
  return isNavHidden(pathname) ? null : children
}
