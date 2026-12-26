'use client'

import { Trash2 } from 'lucide-react'
import { useActionState, useState } from 'react'

import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { Chip, ChipGroup } from '../ui/Chip'
import { Input } from '../ui/Input'
import { Textarea } from '../ui/Textarea'
import { MOODS, type MoodValue } from './moods'

type State = { error?: string }

export type DiaryFormValues = {
  id?: string
  date: string
  body: string
  mood: MoodValue | null
  askDoctor: boolean
}

/**
 * Запись дневника (screens.md 3.12): дата, настроение словами, текст, «Спросить врача».
 * Текст уходит только в server action; на клиенте не логируется и не попадает в URL.
 */
export function DiaryForm({
  values,
  today,
  saveAction,
  deleteAction,
}: {
  values: DiaryFormValues
  today: string
  saveAction: (prev: State, formData: FormData) => Promise<State>
  deleteAction?: (formData: FormData) => Promise<void>
}) {
  const [state, formAction, pending] = useActionState(saveAction, {})
  const [mood, setMood] = useState<MoodValue | null>(values.mood)
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      <form action={formAction} className="flex flex-col gap-5">
        {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
        <input type="hidden" name="mood" value={mood ?? ''} />

        <Input label="Дата" name="date" type="date" required max={today} defaultValue={values.date} />

        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-2 text-body-sm font-medium text-ink">
            Настроение<span className="font-normal text-ink-muted"> — необязательно</span>
          </legend>
          <ChipGroup label="Настроение">
            {MOODS.map((m) => (
              <Chip key={m.value} selected={mood === m.value} onClick={() => setMood(mood === m.value ? null : m.value)}>
                {m.label}
              </Chip>
            ))}
          </ChipGroup>
        </fieldset>

        <Textarea
          label="Как вы сегодня?"
          name="body"
          rows={8}
          required
          maxLength={10_000}
          defaultValue={values.body}
          hint="Видите только вы. Текст хранится в зашифрованном виде."
          error={state.error}
        />

        <Checkbox
          name="askDoctor"
          label="Спросить врача"
          description="Запись появится в списке «Вопросы врачу» к следующему приёму."
          defaultChecked={values.askDoctor}
        />

        <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel="Сохраняем…">
          Сохранить
        </Button>
      </form>

      {values.id && deleteAction ? (
        confirmDelete ? (
          <form action={deleteAction} className="flex flex-col gap-3 rounded-lg bg-surface p-4">
            <input type="hidden" name="id" value={values.id} />
            <p className="text-body-sm text-ink">Удалить запись? Вернуть её не получится.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirmDelete(false)}>
                Оставить
              </Button>
              <Button type="submit" variant="ghost" icon={<Trash2 aria-hidden="true" className="size-5" strokeWidth={1.75} />}>
                Удалить
              </Button>
            </div>
          </form>
        ) : (
          <Button
            variant="ghost"
            fullWidth
            onClick={() => setConfirmDelete(true)}
            icon={<Trash2 aria-hidden="true" className="size-5" strokeWidth={1.75} />}
          >
            Удалить запись
          </Button>
        )
      ) : null}
    </div>
  )
}
