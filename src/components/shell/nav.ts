import {
  Building2,
  CalendarDays,
  CircleUser,
  HeartHandshake,
  House,
  Luggage,
  MessageCircle,
  Newspaper,
  NotebookPen,
  Sun,
  Ticket,
  TriangleAlert,
  UsersRound,
  Wallet,
  LogIn,
  type LucideIcon,
} from 'lucide-react'

import type { ShellVariant } from '../mock'

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * Нижняя навигация: 4 вкладки (art-direction 4), последняя — «Ещё» (открывает лист, а не страницу).
 * Гость: всё, что открыто без регистрации. Вошедшая: ежедневные экраны. Тихий режим: без недели и роддомов в табах.
 */
export const bottomNav: Record<ShellVariant, NavItem[]> = {
  guest: [
    { href: '/', label: 'Главная', icon: House },
    { href: '/roddoma', label: 'Роддома', icon: Building2 },
    { href: '/sobytiya', label: 'Афиша', icon: Ticket },
  ],
  pregnancy: [
    { href: '/', label: 'Сегодня', icon: Sun },
    { href: '/roddoma', label: 'Роддома', icon: Building2 },
    { href: '/kabinet/nedelya', label: 'Неделя', icon: CalendarDays },
  ],
  /** После родов: роддома, мойка, экскурсии и подбор уходят в «Ещё»; вперёд — поддержка и чат кормящих. */
  postpartum: [
    { href: '/', label: 'Сегодня', icon: Sun },
    { href: '/kabinet/nedelya', label: 'Неделя', icon: CalendarDays },
    { href: '/podderzhka', label: 'Поддержка', icon: HeartHandshake },
  ],
  quiet: [
    { href: '/', label: 'Главная', icon: House },
    { href: '/podderzhka', label: 'Поддержка', icon: HeartHandshake },
    { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
  ],
}

export type MoreSection = { title?: string; items: NavItem[] }

/** Содержимое листа «Ещё». */
export const moreNav: Record<ShellVariant, MoreSection[]> = {
  guest: [
    {
      items: [
        { href: '/vhod', label: 'Войти или зарегистрироваться', icon: LogIn },
      ],
    },
    {
      title: 'Безопасность',
      items: [
        { href: '/flagi', label: 'Красные флаги', icon: TriangleAlert },
        { href: '/podderzhka', label: 'Куда обратиться за поддержкой', icon: HeartHandshake },
      ],
    },
    {
      title: 'Подготовка',
      items: [
        { href: '/podbor', label: 'Подбор роддома', icon: Building2 },
        { href: '/sumka', label: 'Сумка в роддом', icon: Luggage },
        { href: '/specialisty', label: 'Помогающие специалисты', icon: UsersRound },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
      ],
    },
  ],
  pregnancy: [
    {
      title: 'Моё',
      items: [
        { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
        { href: '/kabinet/zapisi', label: 'Мои записи', icon: Ticket },
        { href: '/chat', label: 'Спросить ИИ-помощника', icon: MessageCircle },
        { href: '/kabinet', label: 'Профиль и настройки', icon: CircleUser },
        { href: '/kabinet/podpiska', label: 'Доступ и оплата', icon: Wallet },
      ],
    },
    {
      title: 'Безопасность',
      items: [
        { href: '/flagi', label: 'Красные флаги', icon: TriangleAlert },
        { href: '/podderzhka', label: 'Куда обратиться за поддержкой', icon: HeartHandshake },
      ],
    },
    {
      title: 'Подготовка',
      items: [
        { href: '/sobytiya', label: 'Афиша мероприятий', icon: CalendarDays },
        { href: '/sumka', label: 'Сумка в роддом', icon: Luggage },
        { href: '/specialisty', label: 'Помогающие специалисты', icon: UsersRound },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
      ],
    },
  ],
  postpartum: [
    {
      title: 'Моё',
      items: [
        { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
        { href: '/chat', label: 'Спросить ИИ-помощника', icon: MessageCircle },
        { href: '/kabinet', label: 'Профиль и настройки', icon: CircleUser },
        { href: '/kabinet/podpiska', label: 'Доступ и оплата', icon: Wallet },
      ],
    },
    {
      title: 'Безопасность',
      items: [
        { href: '/flagi', label: 'Красные флаги после родов', icon: TriangleAlert },
      ],
    },
    {
      title: 'Ещё разделы',
      items: [
        { href: '/specialisty', label: 'Помогающие специалисты', icon: UsersRound },
        { href: '/sobytiya', label: 'Афиша мероприятий', icon: CalendarDays },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
        { href: '/roddoma', label: 'Роддома', icon: Building2 },
      ],
    },
  ],
  quiet: [
    {
      items: [
        { href: '/chat', label: 'Поговорить с ИИ-помощником', icon: MessageCircle },
        // Тихий режим: из каталога только психологи (страница сама сужает список).
        { href: '/specialisty?spec=psychologist', label: 'Психологи', icon: UsersRound },
        { href: '/roddoma', label: 'Роддома и контакты', icon: Building2 },
        { href: '/flagi', label: 'Красные флаги', icon: TriangleAlert },
        { href: '/kabinet', label: 'Профиль и тихий режим', icon: CircleUser },
      ],
    },
  ],
}

export function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Пошаговые сценарии без нижней навигации (screens.md, 2.2): внизу у них липкая кнопка шага. */
export const navHiddenOn = ['/podbor', '/vhod', '/soglasiya', '/obyavleniya/new', '/kabinet/dnevnik/novaya', '/chat', '/specialisty/zayavka']

/** Пошаговые сценарии с динамическим сегментом: запись на экскурсию /roddoma/<slug>/ekskursiya. */
const navHiddenPatterns = [/^\/roddoma\/[^/]+\/ekskursiya(\/|$)/]

export function isNavHidden(pathname: string): boolean {
  return (
    navHiddenOn.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    navHiddenPatterns.some((re) => re.test(pathname))
  )
}
