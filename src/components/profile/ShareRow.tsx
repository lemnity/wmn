'use client'

import { Share2 } from 'lucide-react'
import { useState } from 'react'

import { ListRow } from '../ui/ListGroup'

/** «Поделиться приложением»: системный лист, а где его нет — копируем ссылку. */
export function ShareRow() {
  const [copied, setCopied] = useState(false)
  return (
    <ListRow
      icon={<Share2 strokeWidth={1.75} />}
      label="Поделиться приложением"
      value={copied ? 'Ссылка скопирована' : undefined}
      onClick={() => {
        const url = window.location.origin
        if (navigator.share) {
          void navigator.share({ title: 'Мама рядом', url }).catch(() => {})
          return
        }
        void navigator.clipboard
          ?.writeText(url)
          .then(() => setCopied(true))
          .catch(() => {})
      }}
    />
  )
}
