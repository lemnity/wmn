'use client'

import { CircleAlert, Mail } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Button, Checkbox, Input } from '@/components/ui'
import { DEMO_USER_HREF, STATIC_DEMO } from '@/lib/demo'

type Step = 'email' | 'code'

export type AuthMode = 'login' | 'signup'

/**
 * Вход и регистрация — один и тот же сервер: код на email, аккаунт создаётся при первой проверке кода
 * (/api/auth/verify), затем согласия (/soglasiya). Режим меняет только тексты и честно говорит, что с уже
 * зарегистрированным email регистрация просто впустит в аккаунт. Переключатель — строка внизу формы.
 */
const MODE_TEXT: Record<
  AuthMode,
  {
    title: string
    lead: string
    codeSubmit: string
    vk: string
    switchQuestion: string
    switchAction: string
  }
> = {
  login: {
    title: 'Вход',
    lead: 'Без пароля: пришлём код на почту.',
    codeSubmit: 'Войти',
    vk: 'Войти через VK ID',
    switchQuestion: 'Нет аккаунта?',
    switchAction: 'Зарегистрироваться',
  },
  signup: {
    title: 'Регистрация',
    lead: 'Нужен только email. Если аккаунт уже есть, вы просто войдёте.',
    codeSubmit: 'Создать аккаунт',
    vk: 'Продолжить через VK ID',
    switchQuestion: 'Уже есть аккаунт?',
    switchAction: 'Войти',
  },
}

const CODE_INPUT_ID = 'vhod-code'

/**
 * Демо-копия на GitHub Pages: сервера нет, поэтому вход имитируется — email и код тестовой мамы
 * уже подставлены, запросов нет, после «Войти» открывается копия кабинета Анны.
 */
const DEMO_EMAIL = 'anna@example.local'
const DEMO_CODE = '123456'
const DEMO_DELAY_MS = 600

function pause(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function DemoNote({ children }: { children: string }) {
  return (
    <p className="rounded-lg bg-accent-soft px-4 py-3 text-body-sm text-pretty text-accent-ink">
      {children}
    </p>
  )
}

const TITLE = 'font-display text-display font-semibold text-ink lg:text-display-lg'

/** Тихое текстовое действие (переключение режима, «Изменить email»): тап-зона 44px, без фона. */
const TEXT_ACTION =
  'inline-flex min-h-tap items-center rounded-pill px-2 text-body-sm font-semibold text-accent transition-colors duration-200 ease-calm hover:text-accent-ink disabled:cursor-not-allowed disabled:font-medium disabled:text-ink-muted'

/** Спокойные тексты ошибок (screens.md 3.15): ink + иконка, без красного и восклицаний. */
function codeError(error: string, attemptsLeft?: number): string {
  switch (error) {
    case 'invalid':
      return `Код не подходит. ${attemptsLeftText(attemptsLeft ?? 0)}`
    case 'expired':
      return 'Код устарел, отправьте новый.'
    case 'too_many_attempts':
      return 'Слишком много попыток. Отправьте новый код.'
    case 'invalid_input':
      return 'Введите 6 цифр из письма.'
    default:
      return 'Не получилось проверить код. Проверьте интернет и попробуйте ещё раз.'
  }
}

function attemptsLeftText(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  const word =
    mod10 === 1 && mod100 !== 11
      ? 'попытка'
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? 'попытки'
        : 'попыток'
  return `Осталось ${n} ${word}.`
}

function formatWait(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function maskEmail(email: string): string {
  const [name, domain] = email.split('@')
  if (!domain) return email
  return `${name.slice(0, Math.min(4, Math.max(1, name.length - 1)))}…@${domain}`
}

async function postJson(
  url: string,
  body: unknown,
): Promise<{ status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  return { status: res.status, data }
}

export function LoginForm({
  next,
  initialMode = 'login',
  vkEnabled,
  vkError,
}: {
  next: string
  initialMode?: AuthMode
  vkEnabled: boolean
  vkError: boolean
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const text = MODE_TEXT[mode]
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState(STATIC_DEMO ? DEMO_EMAIL : '')
  // Согласие с политикой (152-ФЗ): без отметки код не отправляем и VK ID не открываем.
  // Запись согласия в базе по-прежнему делает /soglasiya после первого входа.
  const [agreed, setAgreed] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(
    vkError ? 'Не получилось войти через VK ID. Попробуйте ещё раз или войдите по коду.' : null,
  )
  const [loading, setLoading] = useState(false)
  const [wait, setWait] = useState(0)

  // Таймер повторной отправки
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  useEffect(() => {
    if (step === 'code') document.getElementById(CODE_INPUT_ID)?.focus()
  }, [step])

  async function sendCode() {
    setError(null)
    setLoading(true)
    if (STATIC_DEMO) {
      await pause(DEMO_DELAY_MS)
      setStep('code')
      setCode(DEMO_CODE)
      setWait(59)
      setLoading(false)
      return
    }
    try {
      const { status, data } = await postJson('/api/auth/code', { email })
      if (status === 200) {
        setStep('code')
        setCode('')
        setWait(Number(data.resendAfterSec) || 60)
      } else if (status === 429) {
        const sec = Number(data.retryAfterSec) || 60
        setWait(sec)
        setError(
          sec > 120
            ? 'Слишком много запросов. Попробуйте через час.'
            : `Код уже отправлен. Новый можно запросить через ${formatWait(sec)}.`,
        )
        // Код мог прийти раньше — даём его ввести.
        if (step === 'email' && sec <= 120) setStep('code')
      } else if (data.error === 'invalid_email') {
        setError('Проверьте email: похоже, в нём опечатка.')
      } else {
        setError('Не получилось отправить письмо. Попробуйте ещё раз чуть позже.')
      }
    } catch {
      setError('Нет связи. Проверьте интернет и попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  // method="post" у форм: если нажать до гидрации, email не попадёт в адресную строку и логи.
  async function onEmailSubmit(e: FormEvent) {
    e.preventDefault()
    if (!agreed) {
      setError('Отметьте согласие с политикой обработки данных.')
      return
    }
    await sendCode()
  }

  async function onCodeSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!/^\d{6}$/.test(code)) {
      setError('Введите 6 цифр из письма.')
      return
    }
    setLoading(true)
    if (STATIC_DEMO) {
      await pause(DEMO_DELAY_MS)
      // Обычный переход: копия Анны лежит на другом basePath (/wmn/anna).
      window.location.assign(DEMO_USER_HREF)
      return
    }
    try {
      const { status, data } = await postJson('/api/auth/verify', { email, code, next })
      if (status === 200 && typeof data.next === 'string') {
        // Полная загрузка: шапка и навигация должны перечитать сессию.
        window.location.assign(data.next)
        return
      }
      setError(codeError(String(data.error ?? ''), Number(data.attemptsLeft)))
      setLoading(false)
    } catch {
      setError('Нет связи. Проверьте интернет и попробуйте ещё раз.')
      setLoading(false)
    }
  }

  const errorBox = error ? (
    <p role="alert" className="flex items-start gap-2 text-body-sm font-medium text-ink">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
      {error}
    </p>
  ) : null

  function switchMode() {
    const m: AuthMode = mode === 'login' ? 'signup' : 'login'
    setMode(m)
    setError(null)
    // Адрес следует за режимом: обновление страницы и «Назад» не сбрасывают выбор.
    const url = new URL(window.location.href)
    if (m === 'signup') url.searchParams.set('tab', 'registraciya')
    else url.searchParams.delete('tab')
    window.history.replaceState(window.history.state, '', url)
  }

  if (step === 'code') {
    return (
      <div className="flex flex-col gap-8 motion-safe:animate-rise">
        <div className="flex flex-col gap-2">
          <h1 className={TITLE}>Введите код</h1>
          <p className="text-body text-ink-muted">
            Письмо «Код для входа» ушло на{' '}
            <span className="font-semibold whitespace-nowrap text-ink">{maskEmail(email)}</span>.
            Если его нет — загляните в «Спам».
          </p>
        </div>
        {STATIC_DEMO ? (
          <DemoNote>Демо: письма нет, код уже подставлен — нажмите «Войти».</DemoNote>
        ) : null}
        <form method="post" onSubmit={onCodeSubmit} className="flex flex-col gap-5" noValidate>
          <Input
            id={CODE_INPUT_ID}
            label="Код из письма"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="[&_input]:text-center [&_input]:text-title-sm [&_input]:tracking-[0.5em] [&_input]:tabular-nums"
          />
          {errorBox}
          <Button type="submit" size="lg" fullWidth loading={loading} loadingLabel="Проверяем…">
            {text.codeSubmit}
          </Button>
        </form>
        <p className="-my-3 flex flex-wrap items-center justify-center gap-x-1 text-body-sm text-ink-muted">
          <button
            type="button"
            className={TEXT_ACTION}
            onClick={() => {
              setStep('email')
              setError(null)
              setCode('')
            }}
          >
            Изменить email
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className={`${TEXT_ACTION} tabular-nums`}
            disabled={wait > 0 || loading}
            onClick={sendCode}
          >
            {wait > 0 ? `Новый код через ${formatWait(wait)}` : 'Отправить ещё раз'}
          </button>
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8 motion-safe:animate-rise">
      <div className="flex flex-col gap-2">
        <h1 className={TITLE}>{text.title}</h1>
        <p className="text-body text-pretty text-ink-muted">{text.lead}</p>
      </div>
      {STATIC_DEMO ? (
        <DemoNote>Демо: письма не будет, данные тестовой мамы Анны уже подставлены.</DemoNote>
      ) : null}

      {vkEnabled ? (
        <div className="flex flex-col gap-6">
          {/* Обычная ссылка, а не next/link: маршрут отвечает редиректом на id.vk.com. */}
          {/* Без согласия ссылка неактивна: не кликается и не берёт фокус */}
          <a
            href={agreed ? `/api/auth/vk/start?next=${encodeURIComponent(next)}` : undefined}
            aria-disabled={!agreed}
            tabIndex={agreed ? undefined : -1}
            className={`inline-flex min-h-tap-lg w-full items-center justify-center gap-2 rounded-pill bg-[#0077FF] px-6 text-body-sm font-semibold text-white transition-colors duration-200 ease-calm hover:bg-[#0069E0] ${agreed ? '' : 'pointer-events-none opacity-50'}`}
          >
            <VkLogo />
            {text.vk}
          </a>
          <div className="flex items-center gap-3 text-caption text-ink-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            или по почте
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>
      ) : null}

      <form method="post" onSubmit={onEmailSubmit} className="flex flex-col gap-5" noValidate>
        {/* Значок почты внутри поля: у этого поля нет подсказки и ошибки под ним, поэтому низ обёртки
            совпадает с низом поля (h-12) — значок стоит по его центру. */}
        <div className="relative">
          <Input
            label="Email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.ru"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="[&_input]:pl-11"
          />
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3.5 left-4 size-5 text-ink-muted"
            strokeWidth={1.75}
          />
        </div>
        <Checkbox
          name="agree"
          className="-my-2"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked)
            setError(null)
          }}
          label={
            <span className="block text-body-sm text-balance">
              Я соглашаюсь с {/* Новая вкладка: введённый email не теряется */}
              <a
                href="/soglasiya#politika"
                target="_blank"
                rel="noopener"
                className="font-medium text-accent underline underline-offset-2"
              >
                политикой обработки данных
              </a>
            </span>
          }
        />
        {errorBox}
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          loadingLabel="Отправляем…"
          disabled={!email.trim() || !agreed || wait > 0}
        >
          {wait > 0 ? `Получить код через ${formatWait(wait)}` : 'Получить код'}
        </Button>
      </form>

      <p className="-my-3 flex flex-wrap items-center justify-center gap-x-1 text-body-sm text-ink-muted">
        {text.switchQuestion}
        <button type="button" className={`${TEXT_ACTION} -ml-2`} onClick={switchMode}>
          {text.switchAction}
        </button>
      </p>
    </div>
  )
}

/** Знак VK по гайдлайну VK ID: белый на фирменном синем #0077FF. */
function VkLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
      <path d="M12.79 17.5c-5.47 0-8.59-3.75-8.72-9.99h2.74c.09 4.58 2.11 6.52 3.71 6.92V7.51h2.58v3.95c1.58-.17 3.24-1.97 3.8-3.95h2.58c-.43 2.44-2.23 4.24-3.51 4.98 1.28.6 3.33 2.17 4.11 5.01h-2.84c-.61-1.9-2.13-3.37-4.14-3.57v3.57h-.31Z" />
    </svg>
  )
}
