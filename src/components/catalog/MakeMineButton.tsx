'use client'

import { Bookmark, BookmarkCheck } from 'lucide-react'
import { useState } from 'react'

import { buttonClasses } from '../ui/Button'
import { cn } from '../ui/cn'
import { Notice } from '../ui/Notice'
import { clearMaternity, saveMaternity, useStoredMaternity } from './savedMaternity'

/**
 * «Сделать моим роддомом»: телефон роддома попадает в лист «Срочно» и работает без интернета.
 * Повторное нажатие убирает роддом. Состояние читается из localStorage, поэтому до гидрации
 * кнопка показывает «не выбран» — это безопасно: данных о пользовательнице в HTML нет.
 */
export function MakeMineButton({
  phone,
  name,
  slug,
  variant = 'secondary',
  className,
}: {
  phone?: string
  name: string
  slug: string
  variant?: 'secondary' | 'ghost'
  className?: string
}) {
  const stored = useStoredMaternity()
  const [message, setMessage] = useState<'saved' | 'removed' | 'failed' | null>(null)
  const isMine = Boolean(
    stored && phone && (stored.slug ? stored.slug === slug : stored.phone === phone),
  )

  if (!phone) return null

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <button
        type="button"
        aria-pressed={isMine}
        onClick={() => {
          if (isMine) {
            clearMaternity()
            setMessage('removed')
            return
          }
          setMessage(saveMaternity({ phone, name, slug }) ? 'saved' : 'failed')
        }}
        className={cn(
          buttonClasses({ variant, fullWidth: true }),
          isMine && 'border-accent bg-accent-soft',
        )}
      >
        {isMine ? (
          <BookmarkCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
        ) : (
          <Bookmark aria-hidden="true" className="size-5" strokeWidth={1.75} />
        )}
        <span>{isMine ? 'Это мой роддом' : 'Сделать моим роддомом'}</span>
      </button>
      <div aria-live="polite" className="empty:hidden">
        {message === 'saved' ? (
          <Notice tone="success">
            Телефон роддома добавлен в «Срочно». Работает без интернета.
          </Notice>
        ) : message === 'removed' ? (
          <Notice tone="info">Роддом убран из «Срочно». Выбрать можно в любой карточке.</Notice>
        ) : message === 'failed' ? (
          <Notice tone="info">
            Не получилось сохранить на этом телефоне. Возможно, включён приватный режим браузера.
          </Notice>
        ) : null}
      </div>
    </div>
  )
}
