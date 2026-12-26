'use client'

import { CircleAlert, Plus, X } from 'lucide-react'
import { useActionState, useId, useState } from 'react'

import { ALL_UNITS, defaultUnit, INDICATORS, normalizeIndicator } from '@/lib/lab/indicators'

import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { controlClasses } from '../ui/Field'
import { Input } from '../ui/Input'

type State = { error?: string }

export type ValueRowInput = { indicator: string; value: string; unit: string; ref: string }

const emptyRow = (): ValueRowInput => ({ indicator: '', value: '', unit: '', ref: '' })

/**
 * Ввод показателей строками: название (подсказки из справочника), значение, единицы, диапазон с бланка.
 * mode="ocr" — экран проверки распознанного: каждую строку нужно отметить «Сверила с бланком».
 * Строки уходят в server action одним JSON в скрытом поле.
 */
export function ValuesForm({
  action,
  documentId,
  today,
  initialRows,
  mode = 'manual',
}: {
  action: (prev: State, formData: FormData) => Promise<State>
  documentId: string | null
  /** Без бланка нужна дата сдачи. */
  today?: string
  initialRows?: ValueRowInput[]
  mode?: 'manual' | 'ocr'
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const [rows, setRows] = useState<ValueRowInput[]>(
    initialRows?.length ? initialRows : [emptyRow()],
  )
  const [confirmed, setConfirmed] = useState<boolean[]>(() => rows.map(() => false))
  const listId = useId()
  const unitsId = useId()
  const ocr = mode === 'ocr'
  const allConfirmed = !ocr || (rows.length > 0 && confirmed.every(Boolean))

  const update = (i: number, patch: Partial<ValueRowInput>) => {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)))
    // Правка распознанной строки снимает отметку: сверить нужно то, что сохранится.
    if (ocr) setConfirmed((cs) => cs.map((c, j) => (j === i ? false : c)))
  }
  const remove = (i: number) => {
    setRows((rs) => rs.filter((_, j) => j !== i))
    setConfirmed((cs) => cs.filter((_, j) => j !== i))
  }
  const add = () => {
    setRows((rs) => [...rs, emptyRow()])
    setConfirmed((cs) => [...cs, false])
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="rows" value={JSON.stringify(rows)} />
      <input type="hidden" name="source" value={ocr ? 'ocr_confirmed' : 'manual'} />
      <input type="hidden" name="allConfirmed" value={allConfirmed ? '1' : '0'} />
      {documentId ? <input type="hidden" name="documentId" value={documentId} /> : null}
      {!documentId && today ? (
        <Input
          label="Дата сдачи"
          name="takenAt"
          type="date"
          required
          max={today}
          defaultValue={today}
        />
      ) : null}

      <datalist id={listId}>
        {INDICATORS.map((i) => (
          <option key={i.key} value={i.name} />
        ))}
      </datalist>
      <datalist id={unitsId}>
        {ALL_UNITS.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>

      <ol className="flex flex-col gap-3">
        {rows.map((row, i) => {
          const n = i + 1
          return (
            <li key={i} className="flex flex-col gap-3 rounded-lg bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption font-medium text-ink-muted">Показатель {n}</span>
                {rows.length > 1 || ocr ? (
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Убрать показатель ${n}`}
                    className="inline-flex size-tap items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunken"
                  >
                    <X aria-hidden="true" className="size-5" />
                  </button>
                ) : null}
              </div>
              <label className="flex flex-col gap-1.5 text-body-sm font-medium text-ink">
                Название
                <input
                  list={listId}
                  value={row.indicator}
                  maxLength={120}
                  required
                  placeholder="Например, Гемоглобин"
                  onChange={(e) => {
                    const indicator = e.target.value
                    const key = normalizeIndicator(indicator)
                    update(i, {
                      indicator,
                      ...(key && !row.unit ? { unit: defaultUnit(key) } : {}),
                    })
                  }}
                  className={`${controlClasses(false)} h-12 font-normal`}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-body-sm font-medium text-ink">
                  Значение
                  <input
                    value={row.value}
                    inputMode="decimal"
                    maxLength={40}
                    required
                    placeholder="12,5"
                    onChange={(e) => update(i, { value: e.target.value })}
                    className={`${controlClasses(false)} h-12 font-normal tabular-nums`}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-body-sm font-medium text-ink">
                  Единицы
                  <input
                    list={unitsId}
                    value={row.unit}
                    maxLength={30}
                    placeholder="г/л"
                    onChange={(e) => update(i, { unit: e.target.value })}
                    className={`${controlClasses(false)} h-12 font-normal`}
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1.5 text-body-sm font-medium text-ink">
                <span>
                  Диапазон с бланка
                  <span className="font-normal text-ink-muted"> — необязательно</span>
                </span>
                <input
                  value={row.ref}
                  maxLength={40}
                  placeholder="Как напечатано: 120–140 или <5"
                  onChange={(e) => update(i, { ref: e.target.value })}
                  className={`${controlClasses(false)} h-12 font-normal`}
                />
              </label>
              {ocr ? (
                <Checkbox
                  label="Сверила с бланком"
                  checked={confirmed[i] ?? false}
                  onChange={(e) =>
                    setConfirmed((cs) => cs.map((c, j) => (j === i ? e.target.checked : c)))
                  }
                />
              ) : null}
            </li>
          )
        })}
      </ol>

      <Button
        variant="secondary"
        onClick={add}
        icon={<Plus aria-hidden="true" className="size-5" strokeWidth={2} />}
      >
        Добавить показатель
      </Button>

      {state.error ? (
        <p role="alert" className="flex items-start gap-2 px-1 text-body-sm font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          {state.error}
        </p>
      ) : null}
      {ocr && !allConfirmed && rows.length > 0 ? (
        <p className="px-1 text-caption text-ink-muted">
          Чтобы сохранить, отметьте каждую строку. Ошибки распознавания можно исправить прямо здесь.
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={pending}
        loadingLabel="Сохраняем…"
        disabled={!allConfirmed || rows.length === 0}
      >
        {ocr ? 'Сохранить проверенное' : 'Сохранить'}
      </Button>
    </form>
  )
}
