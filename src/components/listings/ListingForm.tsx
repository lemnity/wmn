'use client'

import { CircleAlert, Clock, ImagePlus, Send, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

import { DISTRICTS } from '@/data/labels'
import {
  LISTING_CATEGORIES,
  LISTING_PHOTO_TYPES,
  LISTING_TYPES,
  MAX_ACTIVE_SELL_LISTINGS,
  MAX_LISTING_PHOTOS,
  MAX_LISTING_PHOTO_BYTES,
  parseListingInput,
  type ListingCategory,
  type ListingContactKind,
  type ListingInputErrors,
  type ListingType,
} from '@/lib/listings/options'

import { Button, ButtonLink } from '../ui/Button'
import { controlClasses, FieldShell } from '../ui/Field'
import { Input } from '../ui/Input'
import { Notice } from '../ui/Notice'
import { SegmentedControl } from '../ui/SegmentedControl'
import { Textarea } from '../ui/Textarea'
import { CarSeatNotice } from './CarSeatNotice'

const ERRORS: Record<string, string> = {
  unauthorized: 'Сессия закончилась. Войдите ещё раз и повторите.',
  quiet: 'В тихом режиме доска объявлений скрыта.',
  too_large: 'Фото слишком большие. Каждое — до 10 МБ.',
  too_many_photos: `Можно приложить не больше ${MAX_LISTING_PHOTOS} фото.`,
  photo_bad_type: 'Подходят фото JPEG, PNG или WebP.',
  photo_too_large: 'Одно из фото больше 10 МБ.',
  photo_broken: 'Одно из фото не открывается. Попробуйте другое.',
  sell_limit: `Можно держать не больше ${MAX_ACTIVE_SELL_LISTINGS} активных объявлений «Продам». Снимите одно из старых в «Моих объявлениях».`,
  invalid_input: 'Проверьте поля формы.',
}

const CONTACT_KINDS: { value: ListingContactKind; label: string }[] = [
  { value: 'phone', label: 'Телефон' },
  { value: 'vk', label: 'ВКонтакте' },
]

type Photo = { file: File; url: string }

/**
 * Форма «Разместить» (screens.md 3.14). Отправка — fetch в POST /api/obyavleniya (multipart):
 * у server actions лимит тела 1 МБ. Проверка полей — те же правила, что на сервере (parseListingInput).
 * После отправки — экран «Объявление на проверке».
 */
export function ListingForm({ activeSell }: { activeSell: number }) {
  const [type, setType] = useState<ListingType>('give')
  const [category, setCategory] = useState<ListingCategory | ''>('')
  const [contactKind, setContactKind] = useState<ListingContactKind>('phone')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [errors, setErrors] = useState<ListingInputErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [doneId, setDoneId] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const photosRef = useRef<Photo[]>([])

  useEffect(() => {
    photosRef.current = photos
  }, [photos])
  // Освобождаем превью при уходе со страницы.
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), [])

  const sellBlocked = type === 'sell' && activeSell >= MAX_ACTIVE_SELL_LISTINGS
  const typeOptions = useMemo(
    () => LISTING_TYPES.map((t) => ({ value: t.value, label: t.label })),
    [],
  )

  function addPhotos(list: FileList | null) {
    if (!list) return
    setError(null)
    const next = [...photos]
    for (const file of Array.from(list)) {
      if (next.length >= MAX_LISTING_PHOTOS) {
        setError(ERRORS.too_many_photos!)
        break
      }
      if (!(LISTING_PHOTO_TYPES as readonly string[]).includes(file.type)) {
        setError(ERRORS.photo_bad_type!)
        continue
      }
      if (file.size > MAX_LISTING_PHOTO_BYTES) {
        setError(ERRORS.photo_too_large!)
        continue
      }
      next.push({ file, url: URL.createObjectURL(file) })
    }
    setPhotos(next)
    if (fileRef.current) fileRef.current.value = ''
  }

  function removePhoto(i: number) {
    const p = photos[i]
    if (p) URL.revokeObjectURL(p.url)
    setPhotos(photos.filter((_, j) => j !== i))
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const form = new FormData(event.currentTarget)
    form.set('type', type)
    form.set('contactKind', contactKind)
    if (type !== 'sell') form.delete('price')
    form.delete('photos')
    const raw = Object.fromEntries(
      Array.from(form.entries()).filter(([, v]) => typeof v === 'string') as [string, string][],
    )
    const parsed = parseListingInput(raw)
    if (!parsed.ok) {
      setErrors(parsed.errors)
      setError('Проверьте отмеченные поля.')
      return
    }
    setErrors({})
    for (const p of photos) form.append('photos', p.file)
    setPending(true)
    try {
      const res = await fetch('/api/obyavleniya', { method: 'POST', body: form })
      const data = (await res.json().catch(() => ({}))) as {
        id?: number
        error?: string
        fields?: ListingInputErrors
      }
      if (res.ok && data.id) {
        setDoneId(data.id)
        window.scrollTo({ top: 0 })
        return
      }
      if (data.fields) setErrors(data.fields)
      setError(
        ERRORS[data.error ?? ''] ??
          'Не получилось отправить. Проверьте интернет и попробуйте ещё раз.',
      )
    } catch {
      setError('Не получилось отправить. Проверьте интернет и попробуйте ещё раз.')
    }
    setPending(false)
  }

  if (doneId) {
    return (
      <section
        aria-live="polite"
        className="flex flex-col items-center gap-3 px-4 py-10 text-center"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-pill bg-accent-soft text-accent [&_svg]:size-7"
        >
          <Clock strokeWidth={1.75} />
        </span>
        <h2 className="text-title-sm font-semibold text-ink">Объявление на проверке</h2>
        <p className="max-w-[34ch] text-body text-ink-muted">
          Обычно это занимает до суток. Статус — в «Моих объявлениях».
        </p>
        <div className="mt-2 flex flex-col gap-2 self-stretch">
          <ButtonLink href="/obyavleniya/moi" fullWidth>
            Мои объявления
          </ButtonLink>
          <ButtonLink href="/obyavleniya" variant="ghost" fullWidth>
            На доску
          </ButtonLink>
        </div>
      </section>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Notice tone="info">
        Нельзя размещать лекарства, грудное молоко, вскрытые смеси, медизделия и тесты.
      </Notice>

      <div className="flex flex-col gap-1.5">
        <p className="text-body-sm font-medium text-ink">Тип объявления</p>
        <SegmentedControl
          label="Тип объявления"
          options={typeOptions}
          value={type}
          onChange={setType}
        />
      </div>

      {sellBlocked ? (
        <Notice tone="info" title="Лимит «Продам»">
          {ERRORS.sell_limit}{' '}
          <Link href="/obyavleniya/moi" className="font-semibold underline underline-offset-4">
            Мои объявления
          </Link>
        </Notice>
      ) : null}

      <Input
        label="Заголовок"
        name="title"
        required
        maxLength={120}
        autoComplete="off"
        placeholder={
          type === 'need' ? 'Например: ищу автокресло 0+' : 'Например: комбинезон на 68–74'
        }
        error={errors.title}
      />
      <Textarea
        label="Описание"
        name="body"
        required
        rows={5}
        maxLength={3000}
        hint="Размер, состояние, где забрать. Не пишите адрес дома — договоритесь о встрече лично."
        error={errors.body}
      />
      {type === 'sell' ? (
        <Input
          label="Цена, ₽"
          name="price"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={7}
          autoComplete="off"
          hint="Целое число. Приложение оплату не принимает — расчёты напрямую."
          error={errors.price}
        />
      ) : null}

      <FieldShell id="listing-category" label="Категория" error={errors.category}>
        <select
          id="listing-category"
          name="category"
          aria-required="true"
          value={category}
          onChange={(e) => setCategory(e.target.value as ListingCategory | '')}
          aria-invalid={errors.category ? true : undefined}
          className={`${controlClasses(Boolean(errors.category))} min-h-tap-lg`}
        >
          <option value="" disabled>
            Выберите категорию
          </option>
          {LISTING_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </FieldShell>

      {category === 'strollers' ? <CarSeatNotice forAuthor /> : null}

      <FieldShell
        id="listing-photos"
        label={`Фото — до ${MAX_LISTING_PHOTOS}`}
        optional
        hint="JPEG, PNG или WebP до 10 МБ. Геолокацию и другие метаданные с фото удаляем. Не снимайте детей и документы."
      >
        <div className="flex flex-wrap gap-2">
          {photos.map((p, i) => (
            <div
              key={p.url}
              className="relative aspect-[4/3] w-28 overflow-hidden rounded-md bg-surface-sunken"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- локальное превью blob: */}
              <img src={p.url} alt={`Фото ${i + 1}`} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`Убрать фото ${i + 1}`}
                className="absolute top-1 right-1 inline-flex size-8 items-center justify-center rounded-pill bg-surface/90 text-ink shadow-xs hover:bg-surface"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={2} />
              </button>
            </div>
          ))}
          {photos.length < MAX_LISTING_PHOTOS ? (
            <label
              htmlFor="listing-photos"
              className="inline-flex aspect-[4/3] w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line-strong bg-surface text-caption font-medium text-accent transition-colors duration-200 ease-calm hover:border-accent hover:bg-accent-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
            >
              <ImagePlus aria-hidden="true" className="size-6" strokeWidth={1.75} />
              Добавить
              <input
                ref={fileRef}
                id="listing-photos"
                type="file"
                multiple
                accept={LISTING_PHOTO_TYPES.join(',')}
                aria-describedby="listing-photos-hint"
                onChange={(e) => addPhotos(e.target.files)}
                className="sr-only"
              />
            </label>
          ) : null}
        </div>
      </FieldShell>

      <FieldShell id="listing-district" label="Район" error={errors.district}>
        <select
          id="listing-district"
          name="district"
          aria-required="true"
          defaultValue=""
          aria-invalid={errors.district ? true : undefined}
          className={`${controlClasses(Boolean(errors.district))} min-h-tap-lg`}
        >
          <option value="" disabled>
            Выберите район
          </option>
          {DISTRICTS.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </FieldShell>

      <div className="flex flex-col gap-3">
        <p className="text-body-sm font-medium text-ink">Как с вами связаться</p>
        <SegmentedControl
          label="Способ связи"
          options={CONTACT_KINDS}
          value={contactKind}
          onChange={setContactKind}
        />
        <Input
          key={contactKind}
          label={contactKind === 'vk' ? 'Ссылка на страницу ВКонтакте' : 'Телефон'}
          name="contactValue"
          required
          type={contactKind === 'vk' ? 'url' : 'tel'}
          inputMode={contactKind === 'vk' ? 'url' : 'tel'}
          autoComplete={contactKind === 'vk' ? 'url' : 'tel'}
          placeholder={contactKind === 'vk' ? 'vk.com/имя' : '+7 900 000-00-00'}
          hint="Контакт видят только вошедшие пользовательницы. Email не показываем никому."
          error={errors.contactValue}
        />
      </div>

      {error ? (
        <p role="alert" className="flex items-start gap-2 px-1 text-body-sm font-medium text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={pending}
          loadingLabel="Отправляем…"
          disabled={sellBlocked}
          icon={<Send aria-hidden="true" className="size-5" strokeWidth={1.75} />}
        >
          Отправить на проверку
        </Button>
        <p className="px-4 text-center text-caption text-ink-muted">
          Модератор проверит объявление — обычно до суток. Оно провисит 30 дней.
        </p>
      </div>
    </form>
  )
}
