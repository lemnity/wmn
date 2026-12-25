'use client'

import { CircleAlert, Mail } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Button, Card, Input } from '@/components/ui'

type Step = 'email' | 'code'

const CODE_INPUT_ID = 'vhod-code'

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
  const word = mod10 === 1 && mod100 !== 11 ? 'попытка' : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'попытки' : 'попыток'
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

async function postJson(url: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  return { status: res.status, data }
}

export function LoginForm({ next, vkEnabled, vkError }: { next: string; vkEnabled: boolean; vkError: boolean }) {
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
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

  if (step === 'code') {
    return (
      <Card padding="lg" className="flex flex-col gap-5">
        <form method="post" onSubmit={onCodeSubmit} className="flex flex-col gap-5" noValidate>
          <p className="text-body text-ink">
            Код отправлен на <span className="font-semibold">{maskEmail(email)}</span>. Письмо приходит за минуту,
            загляните и в «Спам».
          </p>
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
            Войти
          </Button>
        </form>
        <div className="flex flex-col items-stretch gap-1">
          <Button variant="ghost" fullWidth disabled={wait > 0 || loading} onClick={sendCode}>
            {wait > 0 ? `Отправить ещё раз через ${formatWait(wait)}` : 'Отправить ещё раз'}
          </Button>
          <Button
            variant="ghost"
            fullWidth
            onClick={() => {
              setStep('email')
              setError(null)
              setCode('')
            }}
          >
            Изменить email
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card padding="lg" className="flex flex-col gap-5">
      <form method="post" onSubmit={onEmailSubmit} className="flex flex-col gap-5" noValidate>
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
        />
        {errorBox}
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          loadingLabel="Отправляем…"
          disabled={!email.trim() || wait > 0}
          icon={<Mail aria-hidden="true" className="size-5" strokeWidth={2} />}
        >
          {wait > 0 ? `Получить код — через ${formatWait(wait)}` : 'Получить код'}
        </Button>
      </form>

      {vkEnabled ? (
        <>
          <div className="flex items-center gap-3 text-caption text-ink-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-line" />
            или
            <span className="h-px flex-1 bg-line" />
          </div>
          {/* Обычная ссылка, а не next/link: маршрут отвечает редиректом на id.vk.com. */}
          <a
            href={`/api/auth/vk/start?next=${encodeURIComponent(next)}`}
            className="inline-flex min-h-tap-lg w-full items-center justify-center gap-2 rounded-pill bg-[#0077FF] px-6 text-body-sm font-semibold text-white transition-colors duration-200 ease-calm hover:bg-[#0069E0]"
          >
            <VkLogo />
            Войти через VK ID
          </a>
        </>
      ) : null}

      <p className="text-caption text-ink-muted">
        Нажимая «Получить код», вы соглашаетесь с{' '}
        <a href="/soglasiya#politika" className="font-medium text-accent underline underline-offset-2">
          политикой обработки данных
        </a>
        . Код придёт письмом с темой «Код для входа».
      </p>
    </Card>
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
