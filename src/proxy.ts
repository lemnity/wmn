import { NextResponse, type NextRequest } from 'next/server'

import { GUEST_PARAM, WELCOME_COOKIE, WELCOME_MAX_AGE } from '@/lib/welcome'

/**
 * Приветствие для гостя (src/lib/welcome.ts). Работает только на главной («/»):
 * - есть сессия Payload (payload-token) — пропускаем, у неё своя главная «Сегодня»;
 * - /?gost=1 — запоминаем «посмотреть без входа» и ведём на чистую главную;
 * - гость без отметки — на /privet.
 * Статичная демо-копия (GitHub Pages) proxy не выполняет, а её сборщик обходит главную — пропускаем.
 */
export function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_STATIC_DEMO === '1') return NextResponse.next()
  if (request.cookies.has('payload-token')) return NextResponse.next()

  const url = request.nextUrl.clone()
  if (url.searchParams.get(GUEST_PARAM) === '1') {
    url.searchParams.delete(GUEST_PARAM)
    const res = NextResponse.redirect(url)
    res.cookies.set(WELCOME_COOKIE, '1', { path: '/', maxAge: WELCOME_MAX_AGE, sameSite: 'lax' })
    return res
  }
  if (request.cookies.has(WELCOME_COOKIE)) return NextResponse.next()

  url.pathname = '/privet'
  url.search = ''
  return NextResponse.redirect(url)
}

export const config = {
  matcher: '/',
}
