'use client'

import { CircleAlert } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'

/** Общее состояние ошибки загрузки (screens.md 2): без красного, с повтором. Для error.tsx маршрутов. */
export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // В лог — только факт и digest, без данных пользовательницы (rules.md 2.9)
    const digest =
      typeof error === 'object' && error && 'digest' in error
        ? String((error as { digest?: string }).digest)
        : ''
    console.error('Ошибка загрузки страницы', digest)
  }, [error])

  return (
    <div className="pt-8">
      <h1 className="sr-only">Не получилось загрузить</h1>
      <EmptyState
        icon={<CircleAlert strokeWidth={1.75} />}
        title="Не получилось загрузить"
        description="Проверьте интернет и попробуйте ещё раз. «Срочно» в шапке работает и без сети."
        action={
          <Button variant="secondary" onClick={() => retry()}>
            Повторить
          </Button>
        }
      />
    </div>
  )
}
