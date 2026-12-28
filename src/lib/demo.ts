/**
 * Статичная демо-копия для GitHub Pages (scripts/pages-demo.mjs).
 * Гостевая копия — https://lemnity.github.io/wmn/, копия «вход как Анна» — …/wmn/anna/
 * (решение заказчика 28.12.2026: «открой демо доступ сразу к anna@example.local»).
 * Сервера там нет: формы и действия не сохраняются, это только просмотр экранов.
 */
export const STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === '1'

/** Имя демо-пользователя, под которым снята копия (пусто — гостевая копия). */
export const DEMO_USER_NAME = process.env.NEXT_PUBLIC_DEMO_USER_NAME || ''

/**
 * Переходы между копиями — обычными <a> с полным путём от корня сайта: basePath у копий разный,
 * а next/link дописал бы свой. Сборщик демо ссылки на /wmn… не переписывает.
 */
export const DEMO_GUEST_HREF = '/wmn/'
export const DEMO_USER_HREF = '/wmn/anna/kabinet'
