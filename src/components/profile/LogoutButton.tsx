'use client'

import { buttonClasses } from '../ui/Button'
import { cn } from '../ui/cn'
import { clearAllChecklists } from '../today/weekChecklistStore'

/**
 * «Выйти»: POST на /api/auth/logout (маршрут входа). Перед уходом стираем с телефона
 * отметки чек-листов недель — на общем устройстве по ним видно срок.
 * Телефон роддома для «Срочно» оставляем: он нужен и без входа.
 */
export function LogoutButton() {
  return (
    <form method="post" action="/api/auth/logout" onSubmit={() => clearAllChecklists()}>
      <button type="submit" className={cn(buttonClasses({ variant: 'secondary', size: 'lg', fullWidth: true }), 'border-0')}>
        Выйти
      </button>
    </form>
  )
}
