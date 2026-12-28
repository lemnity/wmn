'use server'

import { refresh, revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ValidationError } from 'payload'

import {
  createDiaryEntry,
  deleteDiaryEntry,
  isMood,
  setAskDoctor,
  updateDiaryEntry,
  validateDiaryInput,
  type DiaryInput,
} from '@/data/diary'
import {
  profileInputToData,
  setPreferredMaternity,
  setQuietMode,
  updateProfile,
  type ProfileInput,
} from '@/data/profile'
import { getSessionDoc } from '@/data/session'
import {
  PAST_DUE_SNOOZE_COOKIE,
  setTaskDone,
  switchToPostpartum,
  type MaternityRef,
} from '@/data/today'
import { todayLocalDay } from '@/data/dates'
import { hasHealthConsent } from '@/lib/auth/consents'
import type { User } from '@/payload-types'

/**
 * Server actions кабинета и «Сегодня». Каждая сама проверяет сессию: action доступен прямым POST
 * (Next 16, guides/server-actions). Действуем от имени пользовательницы — права проверяет Payload.
 * В ошибки и логи не попадают email, текст дневника и даты (rules.md 2.9).
 */

export type FormState = { error?: string; ok?: boolean }

const SNOOZE_SECONDS = 3 * 24 * 60 * 60

async function currentUser(): Promise<User> {
  const user = await getSessionDoc()
  if (!user) redirect('/login')
  return user
}

/** Данные о здоровье — только с отдельным согласием (rules.md 2.2): без него ведём на /soglasiya. */
async function requireHealthConsent(user: User, next: string): Promise<void> {
  if (!(await hasHealthConsent(user.id))) redirect(`/soglasiya?next=${encodeURIComponent(next)}`)
}

function str(formData: FormData, key: string): string {
  const v = formData.get(key)
  return typeof v === 'string' ? v : ''
}

function idFrom(value: unknown): number | null {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Ошибку Payload переводим в текст формы; неизвестную — общей фразой без подробностей. */
function messageOf(error: unknown, fallback: string): string {
  if (error instanceof ValidationError) {
    const first = error.data?.errors?.[0]?.message
    if (first) return first
  }
  return fallback
}

// ——— «Сегодня» ———

export async function toggleTaskAction(taskId: number, done: boolean): Promise<{ ok: boolean }> {
  const user = await currentUser()
  const id = idFrom(taskId)
  if (id === null || !(await hasHealthConsent(user.id))) return { ok: false }
  try {
    await setTaskDone(user, id, Boolean(done))
  } catch {
    return { ok: false }
  }
  refresh()
  return { ok: true }
}

export async function snoozePastDueAction(): Promise<void> {
  await currentUser()
  const store = await cookies()
  store.set(PAST_DUE_SNOOZE_COOKIE, '1', {
    maxAge: SNOOZE_SECONDS,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  })
  refresh()
}

export async function switchToPostpartumAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await currentUser()
  await requireHealthConsent(user, '/kabinet/etap')
  const birthDate = str(formData, 'birthDate')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return { error: 'Укажите дату родов.' }
  if (birthDate > todayLocalDay()) return { error: 'Дата родов не может быть в будущем.' }
  try {
    await switchToPostpartum(user, birthDate)
  } catch (error) {
    return { error: messageOf(error, 'Не получилось сохранить. Попробуйте ещё раз.') }
  }
  ;(await cookies()).delete(PAST_DUE_SNOOZE_COOKIE)
  redirect('/?etap=ok')
}

// ——— Профиль ———

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await currentUser()
  const input: ProfileInput = {
    name: str(formData, 'name'),
    city: str(formData, 'city'),
    stage: str(formData, 'stage') === 'postpartum' ? 'postpartum' : 'pregnant',
    dueMode: str(formData, 'dueMode') === 'week' ? 'week' : 'date',
    dueDate: str(formData, 'dueDate') || undefined,
    week: str(formData, 'week') ? Number(str(formData, 'week')) : undefined,
    birthDate: str(formData, 'birthDate') || undefined,
  }
  // Без согласия на данные о здоровье этап и даты не принимаем — только имя и город.
  if (!(await hasHealthConsent(user.id))) {
    try {
      await updateProfile(user, { name: input.name.trim().slice(0, 80) || null, city: input.city.trim().slice(0, 80) || null })
    } catch (error) {
      return { error: messageOf(error, 'Не получилось сохранить. Попробуйте ещё раз.') }
    }
    redirect('/kabinet?sohraneno=1')
  }
  const result = profileInputToData(input)
  if ('error' in result) return { error: result.error }
  try {
    await updateProfile(user, result.data)
  } catch (error) {
    return { error: messageOf(error, 'Не получилось сохранить. Попробуйте ещё раз.') }
  }
  const switched = user.stage !== 'postpartum' && input.stage === 'postpartum'
  redirect(switched ? '/kabinet?etap=ok' : '/kabinet?sohraneno=1')
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Email для тех, кому VK его не отдал (адрес вида vk-<id>@vk.invalid). */
export async function updateEmailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await currentUser()
  const email = str(formData, 'email').trim().toLowerCase()
  if (!EMAIL_RE.test(email) || email.length > 254 || email.endsWith('@vk.invalid')) {
    return { error: 'Проверьте адрес: в нём должны быть @ и домен, например name@mail.ru.' }
  }
  try {
    await updateProfile(user, { email })
  } catch (error) {
    // Занятый адрес — частый случай; сам адрес в сообщение и логи не пишем.
    const msg = messageOf(error, '')
    return { error: msg ? 'Этот адрес уже используется. Укажите другой или войдите по нему.' : 'Не получилось сохранить. Попробуйте ещё раз.' }
  }
  redirect('/kabinet?sohraneno=1')
}

export async function setMaternityAction(
  maternityId: number | null,
): Promise<{ ok: boolean; maternity: MaternityRef | null }> {
  const user = await currentUser()
  const id = maternityId === null ? null : idFrom(maternityId)
  if (maternityId !== null && id === null) return { ok: false, maternity: null }
  try {
    const maternity = await setPreferredMaternity(user, id)
    refresh()
    return { ok: true, maternity }
  } catch {
    return { ok: false, maternity: null }
  }
}

/** Включение — одним нажатием, без вопросов «почему» (rules.md 1.6). */
export async function enableQuietModeAction(): Promise<void> {
  const user = await currentUser()
  await setQuietMode(user, true)
  // Палитра и нижняя навигация тихого режима — в корневом layout (класс .quiet на <html>):
  // без инвалидации layout после мягкого перехода оставался старый вариант до перезагрузки.
  revalidatePath('/', 'layout')
  redirect('/kabinet/tihiy-rezhim?vklyuchen=1')
}

export async function disableQuietModeAction(): Promise<void> {
  const user = await currentUser()
  await setQuietMode(user, false)
  revalidatePath('/', 'layout')
  redirect('/kabinet?tihiy=vykl')
}

// ——— Дневник ———

function diaryInputFrom(formData: FormData): DiaryInput {
  const mood = str(formData, 'mood')
  return {
    date: str(formData, 'date') || undefined,
    body: str(formData, 'body'),
    mood: isMood(mood) ? mood : null,
    askDoctor: formData.get('askDoctor') === 'on',
  }
}

export async function saveDiaryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await currentUser()
  await requireHealthConsent(user, '/kabinet/dnevnik')
  const input = diaryInputFrom(formData)
  const invalid = validateDiaryInput(input)
  if (invalid) return { error: invalid }
  const id = idFrom(str(formData, 'id'))
  try {
    if (id) await updateDiaryEntry(user, id, input)
    else await createDiaryEntry(user, input)
  } catch (error) {
    // Текст записи в сообщение не попадает: messageOf берёт только ошибку валидации поля.
    return { error: messageOf(error, 'Не получилось сохранить запись. Попробуйте ещё раз.') }
  }
  redirect('/kabinet/dnevnik?sohraneno=1')
}

export async function deleteDiaryAction(formData: FormData): Promise<void> {
  const user = await currentUser()
  const id = idFrom(str(formData, 'id'))
  if (id) {
    try {
      await deleteDiaryEntry(user, id)
    } catch {
      // Чужая или уже удалённая запись — показывать нечего, просто возвращаемся к ленте.
    }
  }
  redirect('/kabinet/dnevnik?udaleno=1')
}

export async function markAskedAction(entryId: number, asked: boolean): Promise<{ ok: boolean }> {
  const user = await currentUser()
  const id = idFrom(entryId)
  if (id === null || !(await hasHealthConsent(user.id))) return { ok: false }
  try {
    await setAskDoctor(user, id, !asked)
  } catch {
    return { ok: false }
  }
  refresh()
  return { ok: true }
}
