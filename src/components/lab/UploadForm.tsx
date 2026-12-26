'use client'

import { CircleAlert, FileUp } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import { Button } from '../ui/Button'
import { controlClasses, FieldShell } from '../ui/Field'
import { Input } from '../ui/Input'
import { Textarea } from '../ui/Textarea'
import { KindPicker } from './KindPicker'
import { UPLOAD_ERRORS } from './labText'

/**
 * Загрузка бланка (screens.md, «Мои анализы»). Отправка — fetch в POST /api/lab/documents:
 * у server actions лимит тела 1 МБ. Имя файла на сервере не сохраняется.
 */
export function UploadForm({ today }: { today: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const form = new FormData(event.currentTarget)
    const file = form.get('file')
    if (!(file instanceof File) || file.size === 0) return setError(UPLOAD_ERRORS.no_file!)
    if (file.size > 10 * 1024 * 1024) return setError(UPLOAD_ERRORS.too_large!)
    setPending(true)
    try {
      const res = await fetch('/api/lab/documents', { method: 'POST', body: form })
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string }
      if (res.ok && data.id) {
        router.push(`/kabinet/analizy/${data.id}?zagruzheno=1`)
        return
      }
      setError(
        UPLOAD_ERRORS[data.error ?? ''] ??
          'Не получилось загрузить. Проверьте интернет и попробуйте ещё раз.',
      )
    } catch {
      setError('Не получилось загрузить. Проверьте интернет и попробуйте ещё раз.')
    }
    setPending(false)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <FieldShell
        id="lab-file"
        label="Фото или PDF бланка"
        hint="JPEG, PNG, WebP или PDF до 10 МБ. С фото удаляются геолокация и другие метаданные."
      >
        <input
          id="lab-file"
          name="file"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp,application/pdf"
          aria-describedby="lab-file-hint"
          className={`${controlClasses(false)} py-3 file:mr-3 file:rounded-pill file:border-0 file:bg-accent-soft file:px-4 file:py-2 file:text-body-sm file:font-semibold file:text-accent`}
        />
      </FieldShell>
      <Input
        label="Дата сдачи"
        name="takenAt"
        type="date"
        required
        max={today}
        defaultValue={today}
      />
      <KindPicker name="kind" />
      <Input label="Лаборатория" name="lab" optional maxLength={120} autoComplete="off" />
      <Textarea
        label="Заметка"
        name="note"
        optional
        rows={3}
        maxLength={2000}
        hint="Только для вас, хранится в зашифрованном виде."
      />
      {error ? (
        <p role="alert" className="flex items-start gap-2 px-1 text-body-sm font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={pending}
        loadingLabel="Загружаем…"
        icon={<FileUp aria-hidden="true" className="size-5" strokeWidth={2} />}
      >
        Сохранить в архив
      </Button>
    </form>
  )
}
