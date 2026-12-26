import {
  Building2,
  CalendarDays,
  CircleUser,
  Clapperboard,
  HeartHandshake,
  House,
  Luggage,
  MessageCircle,
  Newspaper,
  NotebookPen,
  Search,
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
    { href: '/sobytiya', label: 'События', icon: Ticket },
  ],
  pregnancy: [
    { href: '/', label: 'Сегодня', icon: Sun },
    { href: '/roddoma', label: 'Роддома', icon: Building2 },
    { href: '/kabinet/nedelya', label: 'Неделя', icon: CalendarDays },
  ],
  /** После родов: роддома, санитарные дни, экскурсии и подбор уходят в «Ещё»; вперёд — поддержка и чат кормящих. */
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
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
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
        { href: '/sobytiya', label: 'События', icon: CalendarDays },
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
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
        { href: '/sobytiya', label: 'События', icon: CalendarDays },
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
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

/**
 * Навигация левой колонки на ПК (docs/design/desktop.md, «Сайдбар»). Своя схема, не склейка
 * bottomNav + moreNav: на ПК нет «Ещё», поэтому разделы сгруппированы по смыслу.
 *  — первая группа без заголовка: то, чем пользуются каждый день;
 *  — «Роддом»: выбор, запись, сборы — всё про роды в одном месте;
 *  — «Подготовка» / «Полезное»: афиша и видеокурс;
 *  — «Поддержка»: люди и помощь.
 * «Красные флаги» и «Срочно» — в статичной шапке колонки, профиль и вход — в подвале,
 * поэтому в списках их нет (без дублей).
 */
export const sidebarNav: Record<ShellVariant, MoreSection[]> = {
  guest: [
    {
      items: [
        { href: '/', label: 'Главная', icon: House },
        { href: '/roddoma', label: 'Роддома', icon: Building2 },
        { href: '/podbor', label: 'Подбор роддома', icon: Search },
        { href: '/sumka', label: 'Сумка в роддом', icon: Luggage },
      ],
    },
    {
      title: 'Подготовка',
      items: [
        { href: '/sobytiya', label: 'События', icon: Ticket },
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
      ],
    },
    {
      title: 'Поддержка',
      items: [
        { href: '/podderzhka', label: 'Куда обратиться', icon: HeartHandshake },
        { href: '/specialisty', label: 'Помогающие специалисты', icon: UsersRound },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
      ],
    },
  ],
  pregnancy: [
    {
      items: [
        { href: '/', label: 'Сегодня', icon: Sun },
        { href: '/kabinet/nedelya', label: 'Моя неделя', icon: CalendarDays },
        { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
        { href: '/chat', label: 'ИИ-помощник', icon: MessageCircle },
      ],
    },
    {
      title: 'Роддом',
      items: [
        { href: '/roddoma', label: 'Роддома', icon: Building2 },
        { href: '/podbor', label: 'Подбор роддома', icon: Search },
        { href: '/kabinet/zapisi', label: 'Мои записи', icon: Ticket },
        { href: '/sumka', label: 'Сумка в роддом', icon: Luggage },
      ],
    },
    {
      title: 'Подготовка',
      items: [
        { href: '/sobytiya', label: 'События', icon: CalendarDays },
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
      ],
    },
    {
      title: 'Поддержка',
      items: [
        { href: '/podderzhka', label: 'Куда обратиться', icon: HeartHandshake },
        { href: '/specialisty', label: 'Помогающие специалисты', icon: UsersRound },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
      ],
    },
  ],
  postpartum: [
    {
      items: [
        { href: '/', label: 'Сегодня', icon: Sun },
        { href: '/kabinet/nedelya', label: 'Моя неделя', icon: CalendarDays },
        { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
        { href: '/chat', label: 'ИИ-помощник', icon: MessageCircle },
      ],
    },
    {
      title: 'Поддержка',
      items: [
        { href: '/podderzhka', label: 'Куда обратиться', icon: HeartHandshake },
        { href: '/specialisty', label: 'Помогающие специалисты', icon: UsersRound },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
      ],
    },
    {
      title: 'Полезное',
      items: [
        { href: '/sobytiya', label: 'События', icon: CalendarDays },
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
        { href: '/roddoma', label: 'Роддома', icon: Building2 },
      ],
    },
  ],
  quiet: [
    {
      items: [
        { href: '/', label: 'Главная', icon: House },
        { href: '/podderzhka', label: 'Куда обратиться', icon: HeartHandshake },
        { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
        { href: '/chat', label: 'Поговорить с ИИ-помощником', icon: MessageCircle },
        { href: '/specialisty?spec=psychologist', label: 'Психологи', icon: UsersRound },
        { href: '/roddoma', label: 'Роддома и контакты', icon: Building2 },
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
