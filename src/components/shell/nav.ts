import {
  Building2,
  CalendarDays,
  CircleUser,
  Clapperboard,
  HeartHandshake,
  House,
  Luggage,
  Newspaper,
  NotebookPen,
  Search,
  Sparkles,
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
 * Нижняя навигация: 4 раздела + «Ещё» (лист, а не страница) — всего 5 колонок.
 * Логика одна для всех вариантов: сначала «домой», затем то, чем пользуются каждый день, потом каталог.
 *  — гость: Главная · Роддома · События · Специалисты — всё, что открыто без регистрации;
 *  — беременность: Сегодня · Неделя · Дневник · Роддома;
 *  — после родов: Сегодня · Неделя · Дневник · Поддержка (роддома уходят в «Ещё»);
 *  — тихий режим: только то, что разрешено (rules.md 1.6): без недель, событий и объявлений.
 * Пункты вкладок в листе «Ещё» не повторяются.
 */
export const bottomNav: Record<ShellVariant, NavItem[]> = {
  guest: [
    { href: '/', label: 'Главная', icon: House },
    { href: '/roddoma', label: 'Роддома', icon: Building2 },
    { href: '/sobytiya', label: 'События', icon: Ticket },
    { href: '/specialisty', label: 'Специалисты', icon: UsersRound },
  ],
  pregnancy: [
    { href: '/', label: 'Сегодня', icon: Sun },
    { href: '/kabinet/nedelya', label: 'Неделя', icon: CalendarDays },
    { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
    { href: '/roddoma', label: 'Роддома', icon: Building2 },
  ],
  postpartum: [
    { href: '/', label: 'Сегодня', icon: Sun },
    { href: '/kabinet/nedelya', label: 'Неделя', icon: CalendarDays },
    { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
    { href: '/podderzhka', label: 'Поддержка', icon: HeartHandshake },
  ],
  quiet: [
    { href: '/', label: 'Главная', icon: House },
    { href: '/podderzhka', label: 'Поддержка', icon: HeartHandshake },
    { href: '/kabinet/dnevnik', label: 'Дневник', icon: NotebookPen },
    // Тихий режим: из каталога только психологи (страница сама сужает список).
    { href: '/specialisty?spec=psychologist', label: 'Психологи', icon: UsersRound },
  ],
}

export type MoreSection = { title?: string; items: NavItem[] }

/** Содержимое листа «Ещё». */
export const moreNav: Record<ShellVariant, MoreSection[]> = {
  guest: [
    {
      items: [
        { href: '/login', label: 'Войти или зарегистрироваться', icon: LogIn },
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
        { href: '/podbor', label: 'Подбор роддома', icon: Search },
        { href: '/sumka', label: 'Сумка в роддом', icon: Luggage },
        { href: '/kurs', label: 'Видеокурс и подкасты', icon: Clapperboard },
        { href: '/obyavleniya', label: 'Доска объявлений', icon: Newspaper },
      ],
    },
  ],
  pregnancy: [
    {
      title: 'Моё',
      items: [
        { href: '/kabinet/zapisi', label: 'Мои записи', icon: Ticket },
        { href: '/chat', label: 'Спросить ИИ-помощника', icon: Sparkles },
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
        { href: '/podbor', label: 'Подбор роддома', icon: Search },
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
        { href: '/chat', label: 'Спросить ИИ-помощника', icon: Sparkles },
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
        { href: '/chat', label: 'Поговорить с ИИ-помощником', icon: Sparkles },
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
        { href: '/chat', label: 'ИИ-помощник', icon: Sparkles },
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
        { href: '/chat', label: 'ИИ-помощник', icon: Sparkles },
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
        { href: '/chat', label: 'Поговорить с ИИ-помощником', icon: Sparkles },
        { href: '/specialisty?spec=psychologist', label: 'Психологи', icon: UsersRound },
        { href: '/roddoma', label: 'Роддома и контакты', icon: Building2 },
      ],
    },
  ],
}

export function isActive(pathname: string, href: string): boolean {
  // Пункт с параметрами (/specialisty?spec=psychologist) активен на своём пути.
  const path = href.split('?')[0] || '/'
  if (path === '/') return pathname === '/'
  return pathname === path || pathname.startsWith(`${path}/`)
}

/** Пошаговые сценарии без нижней навигации (screens.md, 2.2): внизу у них липкая кнопка шага. */
export const navHiddenOn = ['/privet', '/podbor', '/login', '/soglasiya', '/obyavleniya/new', '/kabinet/dnevnik/novaya', '/chat', '/specialisty/zayavka']

/** Пошаговые сценарии с динамическим сегментом: запись на экскурсию /roddoma/<slug>/ekskursiya. */
const navHiddenPatterns = [/^\/roddoma\/[^/]+\/ekskursiya(\/|$)/]

export function isNavHidden(pathname: string): boolean {
  return (
    navHiddenOn.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    navHiddenPatterns.some((re) => re.test(pathname))
  )
}
