# ПК-версия «Мамы рядом»

Статус: **проект v2, 26.12.2026**, автор — арт-директор. Референс заказчика — [own.page/barnie](https://own.page/barnie): слева липкая колонка с крупным круглым логотипом и названием, справа бенто-сетка карточек. Дополняет [art-direction.md](art-direction.md) и [screens.md](screens.md); главная подробно — в [home.md](home.md) (раздел 9). Мобильная версия остаётся основной (rules.md 6.1): всё ниже включается классами `lg:` и не меняет экран на 360–1023px.

> v1 этого документа (бежевая боковая навигация 256px, шапка-панель + сетка 8/4) заменена 26.12.2026 по референсу. От v1 остались брейкпоинты, правила доступности, модальные окна вместо листов и план по шагам.

---

## 1. Сейчас

На любой ширине — мобильная колонка 480px по центру (`layout.tsx`: `max-w-[480px]`), шапка и таб-бар растянуты на весь экран, их содержимое зажато в те же 480px. На 1440px по бокам пусто, нижний таб-бар — случайная полоса, листы выезжают узкой карточкой снизу.

## 2. Брейкпоинты

Стандартные брейкпоинты Tailwind v4.

| Диапазон | Оболочка | Контент |
|---|---|---|
| < 768 | шапка 64px + таб-бар (как сейчас) | одна колонка, поля 16px, `max-w-[480px]` от 600px |
| 768–1023 (`md`) | та же мобильная оболочка | колонка `md:max-w-[40rem]`, шапка и таб-бар — та же внутренняя ширина |
| 1024–1279 (`lg`) | **левая колонка 17rem (272px)** + правая часть | бенто в 2 колонки |
| ≥ 1280 (`xl`) | левая колонка 1/3 (`minmax(20rem,1fr)`) + правая 2/3 | бенто в 4 колонки, ячейка ≈ 150–175px |
| ≥ 1440 | внешний контейнер не шире `90rem` (1440px), по центру | на 1440 ячейка ≈ 175px, как в референсе |

## 3. Визуальные решения по референсу

| Референс | У нас | Почему |
|---|---|---|
| Белый фон страницы | **`hero` #F3E2D3** (бежевый, как шапка на мобиле), карточки белые `surface`; круг логотипа белый; тон peach → `canvas`; HeroHeader на lg — белая карточка | Решение заказчика 26.12 («верни бежевый»): кремовый фон читался как белый |
| Колонка слева на том же фоне | Так же: без заливки. Бежевый бренда несёт только круг логотипа (`bg-hero`) | Как в референсе, и без тяжёлой бежевой полосы |
| Круглый логотип 184px | Круг `bg-hero` 96px (`lg`) / 144px (`xl`) со знаком-сердцем `text-brand-mark` | 184px не помещается по высоте вместе со «Срочно» и навигацией на экране 1280×800 |
| Огромное название | «Мама рядом» 36px / 44px, 700, трекинг −0.03em, `text-ink` | Как в референсе |
| Заголовки секций капсом | **Без капса**: `text-title-sm font-bold` | art-direction 3: капс не используем |
| Карточка: радиус 24, рамка #E5E7EB, тень едва заметна, паддинг 24 | `rounded-xl` (24px токен), `border-line` #EDE3D8, `shadow-xs`, `p-6` | Тёплый вариант той же рамки |
| Тёмная карточка | Новые токены `inverse` — тёмно-коричневый #2B221E, светлый текст | Почти чёрный холодный цвет чужд палитре; коричневый — из логотипа |
| Пастельные карточки (лавандовый, голубой) | `accent-soft` #F3EEF8, `secondary-soft` #E4ECF5, `hero` #F3E2D3 | Уже есть в токенах, контраст проверен |
| Иконка-«апп» 40px в скруглённом квадрате с рамкой | Так же, иконка Lucide 20px, цвет по тону | Заменяет эмодзи (home.md, 3) |
| Плавающая pill снизу слева | Не берём. Её роль у нас играет «Срочно» в левой колонке | Две плавающие кнопки спорят; «Срочно» важнее |
| Футер — мелкие серые ссылки по центру | Так же, под сеткой: «О проекте · Политика · Информация справочная…» | — |

### 3.1 Новые токены

Добавить в `@theme` (`src/app/(frontend)/styles.css`) и `docs/design/tokens.css`:

```css
/* светлая */
--color-inverse: #3A2F2A;            /* тёмная карточка (v3.2 «какао», было #2B221E) */
--color-on-inverse: #FAF5EF;         /* 11.96 на inverse */
--color-on-inverse-muted: #CDBFB5;   /* 7.23 */
--color-on-inverse-accent: #C7B4E6;  /* 6.85 (v3.2) — иконки, ссылки на тёмной карточке */
--container-shell: 90rem;            /* 1440px — внешний контейнер ПК */
--container-reading: 42.5rem;        /* 680px — тексты */
--container-form: 35rem;             /* 560px — формы */

/* @media (prefers-color-scheme: dark) */
--color-inverse: #3A2A22;
--color-on-inverse: #F3E2D3;         /* 10.84 */
--color-on-inverse-muted: #D2BBA9;   /* 7.44 */
--color-on-inverse-accent: #BCA8DA;  /* 6.36 (v3.2) */

/* .quiet — тёмную карточку в тихом режиме не используем, токены на всякий случай */
--color-inverse: #2D3134;
--color-on-inverse: #FFFFFF;
--color-on-inverse-muted: #E2E4E7;
--color-on-inverse-accent: #FFFFFF;
```

Неделя после родов на тёмной карточке — `#9DB8D6` (тёмный `secondary`, на #2B221E ≈ 8:1); добавить токен `--color-on-inverse-secondary`.

Контраст остальных пар: `ink-muted` на `accent-soft` 5.80, на `secondary-soft` 5.85, на `hero` 5.52; `accent` на `hero` 4.62; `urgent-ink` на `surface` 9.12; кольцо фокуса `accent` на `canvas` 5.38. Всё AA.

## 4. Оболочка на ПК

> **Сайдбар v2 (26.12.2026, решение пользователя «пересобери логично, шапку оставь статичной», «громоздко и много пустоты»).** Три яруса:
> 1. **Шапка — статичная и компактная:** знак 48px в круге и название с подписью в одну строку; ниже в один ряд «Срочно» (красная) и «Красные флаги» (urgent-soft). Не прокручивается.
> 2. **Навигация** — своя схема `sidebarNav` в `nav.ts` (не склейка bottomNav + moreNav): первая группа без заголовка — ежедневное (Сегодня, Моя неделя, Дневник, ИИ-помощник); «Роддом» — Роддома, Подбор, Мои записи, Сумка; «Подготовка» — События, Видеокурс; «Поддержка» — Куда обратиться, Специалисты, Доска. После родов: «Поддержка» выше, «Полезное» (События, Видеокурс, Роддома). Если не влезает по высоте, прокручивается только этот ярус.
> 3. **Подвал:** гость — «Войти»; вошедшая — аватар, имя, «Профиль и настройки» и иконка «Доступ и оплата».
> Дублей нет (тест `sidebarNav` в `tests/unit/shell.test.ts`): флаги — в шапке, профиль и оплата — в подвале. Описание ниже, где расходится, устарело.

### 4.1 Схема (xl, 1440)

```
 64px                                                                          64px
┌──────────────────────────────┬────────────────────────────────────────────────────┐
│  ╭──────╮                    │  ┌──────────────────┐ ┌──────────────────┐          │
│  │  ♡   │ круг bg-hero 144px │  │ wide             │ │ wide (dark)      │          │
│  ╰──────╯                    │  └──────────────────┘ └──────────────────┘          │
│  Мама рядом      44px/700    │  ┌──────────────────┐ ┌────────┐ ┌────────┐         │
│  Челябинск и область  20px   │  │ feature 2×2      │ │ square │ │ square │         │
│  Роддома из первых рук,      │  │                  │ └────────┘ └────────┘         │
│  ваша неделя и поддержка     │  │                  │ ┌────────┐ ┌────────┐         │
│                              │  │                  │ │ square │ │ square │         │
│  (██████ ☏ Срочно ██████)    │  └──────────────────┘ └────────┘ └────────┘         │
│                              │  ┌──────────────────┐ ┌──────────────────┐          │
│  ⌂ Главная        ◀ активный │  │ wide (tint)      │ │ wide             │          │
│  ▥ Роддома                   │  └──────────────────┘ └──────────────────┘          │
│  ♡ Афиша                     │                                                    │
│  Безопасность                │        О проекте · Политика · Справочная информация │
│  ⚠ Красные флаги             │                                                    │
│  🤝 Куда обратиться           │                                                    │
│  Подготовка …                │                                                    │
│  ──────────────────          │                                                    │
│  ( →] Войти )                │                                                    │
└──────────────────────────────┴────────────────────────────────────────────────────┘
   sticky, 1/3                    2/3, gap 64px
```

### 4.2 Контейнер

```tsx
// layout.tsx: обёртка вокруг AppHeader/DesktopSidebar/main/BottomNav
<div className="lg:mx-auto lg:grid lg:max-w-shell lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:py-12
                xl:grid-cols-[minmax(20rem,1fr)_minmax(0,2fr)] xl:gap-16 xl:px-16 xl:py-16">
  <AppHeader className="lg:hidden" />
  <DesktopSidebar variant={variant} user={…} />   {/* hidden lg:flex */}
  <main className="… lg:max-w-none lg:p-0 lg:pb-16">{children}</main>
  <BottomNav className="lg:hidden" />
</div>
```

`main` на `lg` теряет `max-w-[480px]`, `px-gutter`, `pt-4` и нижний отступ под таб-бар. `InstallPrompt` на `lg` скрыт.

### 4.3 `DesktopSidebar` (`src/components/shell/DesktopSidebar.tsx`, клиентский)

Пропсы: `variant: ShellVariant`, `user?: { name: string } | null`, `className?`.

Источник пунктов — `nav.ts` без правок: сначала `bottomNav[variant]` без заголовка, затем секции `moreNav[variant]` со своими заголовками. Пункт `/login` из `moreNav.guest` пропускаем: вход в подвале.

```tsx
<aside className="hidden lg:sticky lg:top-12 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:flex-col lg:gap-6 lg:self-start lg:overflow-y-auto
                  xl:top-16 xl:max-h-[calc(100dvh-8rem)]">
  {/* 1. Логотип в круге */}
  <Link href="/" aria-label="Мама рядом — на главную"
        className="inline-flex size-24 items-center justify-center self-start rounded-pill bg-hero xl:size-36 in-[.quiet]:hidden">
    <BrandMark className="size-14 text-brand-mark xl:size-20" strokeWidth={2.6} />
  </Link>

  {/* 2. Название и подзаголовок (не h1 — h1 у страницы) */}
  <div className="flex flex-col gap-1">
    <p className="text-[2.25rem] leading-[1.05] font-bold tracking-[-0.03em] text-ink xl:text-[2.75rem]">Мама рядом</p>
    <p className="text-title-sm font-normal text-ink-muted">Челябинск и область</p>
  </div>
  {/* 3. Обещание — только гостю */}
  <p className="max-w-[28ch] text-body text-ink-muted">Роддома из первых рук, ваша неделя и поддержка рядом</p>

  {/* 4. Срочно */}
  <UrgentButton size="block" className="dark:ring-2 dark:ring-on-hero in-[.quiet]:ring-2 in-[.quiet]:ring-ink" />

  {/* 5. Навигация */}
  <nav aria-label="Основная навигация" className="flex flex-col gap-4">
    <ul className="flex flex-col gap-0.5">…</ul>
    <section aria-labelledby="nav-safety">
      <h2 id="nav-safety" className="px-3 pb-1 text-caption font-medium text-ink-muted">Безопасность</h2>
      <ul className="flex flex-col gap-0.5">…</ul>
    </section>
  </nav>

  {/* 6. Подвал */}
  <div className="mt-auto border-t border-line pt-4">…</div>
</aside>
```

| Элемент | Классы |
|---|---|
| Пункт | `flex min-h-tap items-center gap-3 rounded-pill px-3 text-body-sm font-medium text-ink transition-colors duration-200 ease-calm hover:bg-surface` |
| Иконка пункта | `size-5 shrink-0 text-accent`, `strokeWidth={1.75}`; у `/flagi` — `text-urgent-ink` |
| Активный (`aria-current="page"`) | `bg-surface font-semibold text-accent shadow-xs ring-1 ring-line` |
| Подвал, гость | `ButtonLink variant="secondary" fullWidth icon={LogIn}` «Войти» → `/login` |
| Подвал, вошла / тихий | строка: аватар `size-8 rounded-pill bg-accent-soft text-accent font-bold` + имя `text-body-sm font-semibold` → `/kabinet`; справа `IconButton` `MessageCircle` «ИИ-помощник» → `/chat` |

| Вариант | Обещание | Круг с логотипом |
|---|---|---|
| Гость | есть | есть |
| Беременность, после родов | нет (меньше шума; сразу «Срочно» и навигация) | есть |
| Тихий режим | нет | **скрыт** (в знаке малыш); остаются название, «Срочно», навигация |

Высота: на 1280×720 при 9 пунктах гостя колонка длиннее экрана — `overflow-y-auto` прокручивает её отдельно, «Срочно» стоит выше навигации и видна всегда в первом экране. Если по высоте < 760px — круг `size-20` (`[@media(max-height:760px)]:size-20`).

### 4.4 «Срочно» на ПК

- Всегда видна: в левой колонке под названием, колонка липкая. Шапки нет, значит кнопка не уезжает.
- На сценариях без навигации (`navHiddenOn`: подбор, вход, запись) левая колонка на ПК **остаётся**.
- Лист «Срочно» на ПК — модальное окно по центру `max-w-[28rem] rounded-xl`, первым фокус получает «Скорая — 103»; номера крупно текстом (на ПК может быть нечем позвонить).
- Крупная «Срочно» внутри контента «Сегодня» и «Тихой главной» на ПК скрыта (`lg:hidden`); на «Красных флагах» и `/srochno` остаётся.

### 4.5 Экраны второго уровня

Первой строкой правой части — `BackLink` «‹ Все роддома» (`hidden lg:inline-flex min-h-tap items-center gap-1 text-body-sm font-medium text-accent hover:underline`). На мобиле «Назад» в шапке, как сейчас.

## 5. Бенто (`src/components/ui/Bento.tsx`)

### 5.1 `BentoGrid`

```tsx
<div className="grid grid-cols-2 gap-6 auto-rows-[minmax(10.5rem,auto)]
                xl:grid-cols-4 xl:auto-rows-[minmax(11rem,auto)] 2xl:gap-10">
```

Пропсы: `children`, `className`, `aria-label?`. Секция с заголовком — `BentoSection`:

```tsx
<section aria-labelledby={id} className="flex flex-col gap-4">
  <h2 id={id} className="text-title-sm font-bold text-ink">Подготовка</h2>
  <BentoGrid>…</BentoGrid>
</section>
// между секциями: flex flex-col gap-12
```

`grid-flow-dense` **не используем**: визуальный порядок должен совпадать с DOM (диктор, Tab). Порядок карточек подбираем так, чтобы сетка заполнялась без дыр в 2 и 4 колонки (раздел 5.4).

### 5.2 `BentoCard`

| Проп | Тип | Значение |
|---|---|---|
| `size` | `'square' \| 'wide' \| 'tall' \| 'feature' \| 'full'` | `square` — `col-span-1 row-span-1`; `wide` — `col-span-2`; `tall` — `row-span-2`; `feature` — `col-span-2 row-span-2`; `full` — `col-span-full`, высота по содержимому. По умолчанию `square` |
| `tone` | `'surface' \| 'accent' \| 'dark' \| 'lavender' \| 'blue' \| 'peach' \| 'wash'` | раздел 5.3; по умолчанию `surface` |
| `icon` | `LucideIcon?` | «апп-иконка» сверху слева |
| `iconTone` | `'accent' \| 'urgent' \| 'secondary' \| 'wash'` | `urgent` — только «Красные флаги» |
| `title` | `string` | `h3` |
| `description` | `ReactNode?` | 1–2 строки |
| `meta` | `string?` | мелкая подпись, как «домен» в референсе: «обновлено 24.12», «3 в каталоге» |
| `media` | `ReactNode?` | картинка справа (в `wide`) или сверху (в `feature`) |
| `href` | `string?` | вся карточка — ссылка (если нет `action`) |
| `action` | `{ label; href; variant?: 'primary' \| 'secondary' }?` | маленькая pill внизу; если задана, карточка **не** ссылка (без вложенных ссылок) |
| `children` | `ReactNode?` | своё содержимое: неделя, задания, список роддомов |
| `className` | `string?` | — |

Разметка:

```tsx
<article aria-labelledby={titleId}
  className={cn('relative flex flex-col gap-4 rounded-xl p-6 shadow-xs', sizeClasses[size], toneClasses[tone],
    href && !action && 'transition-[translate,box-shadow] duration-200 ease-calm hover:-translate-y-0.5 hover:shadow-card motion-reduce:hover:translate-y-0',
    media && size === 'wide' && 'flex-row items-center justify-between gap-6')}>
  <div className="flex min-w-0 flex-1 flex-col gap-3">
    {icon && <span aria-hidden="true" className={cn('inline-flex size-10 items-center justify-center rounded-md border [&_svg]:size-5', iconBox[tone], iconColor[iconTone])}><Icon strokeWidth={1.75}/></span>}
    <div className="flex flex-col gap-1">
      <h3 id={titleId} className={cn('text-body font-semibold leading-snug', size === 'feature' && 'text-title-sm font-bold')}>
        {href && !action ? <Link href={href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">{title}</Link> : title}
      </h3>
      {meta && <p className={metaClass[tone]}>{meta}</p>}
      {description && <p className={descClass[tone]}>{description}</p>}
    </div>
    {children}
    {action && <ButtonLink … className="mt-auto self-start" />}
  </div>
  {media && <div className="h-32 w-40 shrink-0 overflow-hidden rounded-md">{media}</div>}
</article>
```

Ссылка растянута псевдоэлементом на всю карточку (`after:absolute after:inset-0`), а не оборачивает её: так диктор читает только заголовок, а не всю карточку. Фокус — на карточке: `has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus`.

Высота: `square` и `wide` — минимум 176px (`xl`): иконка 40 + заголовок + 2 строки описания + `p-6` помещаются; `media` 160×128 помещается в `wide` (176 − 48 = 128).

### 5.3 Тона

| `tone` | Классы карточки | Иконка-бокс | Текст описания / meta |
|---|---|---|---|
| `surface` | `bg-surface border border-line text-ink` | `bg-surface border-line` | `text-body-sm text-ink-muted` / `text-caption text-ink-muted` |
| `accent` | `bg-accent-soft border border-accent/20 text-ink` | `bg-surface border-transparent` | `text-ink-muted` (5.80) |
| `dark` | `bg-inverse border border-transparent text-on-inverse` | `bg-on-inverse/10 border-transparent`, иконка `text-on-inverse-accent` | `text-on-inverse-muted` (8.68) |
| `lavender` | `bg-accent-soft border border-transparent text-ink` | `bg-surface/80 border-transparent` | `text-ink-muted` (5.80) |
| `blue` | `bg-secondary-soft border border-transparent text-ink` | `bg-surface/80 border-transparent`, иконка `text-secondary` | `text-ink-muted` (5.85) |
| `peach` | `bg-hero border border-transparent text-on-hero` | `bg-surface/80 border-transparent` | `text-on-hero-muted` (5.61) |
| `wash` | `bg-wash-warning-soft border border-transparent text-wash-warning-ink` | `bg-surface/80`, иконка `text-wash-warning-ink` | `text-wash-warning-ink` (7.04) — только санитарные дни своего роддома |

Тона `urgent` нет: «Красные флаги» — `surface` + `iconTone="urgent"` (единственная красная иконка на экране).

`action`: `primary` — `buttonClasses({ variant: 'primary' })` (на экране одна); `secondary` — `buttonClasses({ variant: 'secondary' })`; на `dark`: primary — `bg-on-inverse-accent text-inverse hover:bg-on-inverse-accent/90` (7.52:1, это и есть единственная «фиолетовая» кнопка экрана), secondary — `bg-on-inverse text-inverse hover:bg-on-inverse/90`; обе `min-h-tap rounded-pill px-4 text-body-sm font-semibold`.

`accent` — не заливка фиолетовым (art-direction 2.4), а мягкий лавандовый фон с одной фиолетовой pill внутри. Акцентная карточка на экране одна.

### 5.4 Раскладка без дыр

В 4 колонки ряд складывается из: `wide + wide`, `wide + square + square`, `feature + 4 square (2×2)`, `feature + feature`. В 2 колонки (`lg`) `wide` и `feature` занимают всю строку, `square` — парами. Правило: квадратов между широкими — чётное число. Конкретные наборы — [home.md, раздел 9](home.md#9-пк-главная-бенто-lg--1024px).

## 6. Другие экраны в правой части

| Тип | Экраны | Раскладка на `lg`/`xl` |
|---|---|---|
| Шапка экрана | все, где есть `HeroHeader` | `HeroHeader` → карточка `full`, `tone="peach"`: `lg:mx-0 lg:mt-0 lg:rounded-xl lg:p-8`, всё по левому краю, h1 `lg:text-[2.25rem] lg:leading-[2.75rem]`. Плитки внутри — справа (`lg:flex lg:items-end lg:justify-between`). `Curtain` на `lg` — просто поток: `lg:mx-0 lg:mt-8 lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0` |
| Списки | профиль, поддержка, мои записи, «Ещё» | `ListGroup` → `lg:rounded-xl lg:border lg:border-line lg:shadow-xs`; группы в 2 колонки, если они независимы (`xl:grid xl:grid-cols-2 xl:gap-6 xl:items-start`), иначе одна колонка `max-w-reading` |
| Каталоги | роддома, специалисты, афиша, доска | над сеткой — поиск и чипы строкой; карточки `BentoCard size="wide"` с `media` (фото 160×128; нет фото — `bg-hero` со знаком 48px), сетка `grid gap-6 xl:grid-cols-2`. Специалисты: над списком 6 направлений карточками `square` (`grid grid-cols-3 gap-4`, 2 ряда, выбранная — `ring-2 ring-accent`). Доска: `square` с фото сверху, `xl:grid-cols-3` |
| Карточка объекта | роддом, специалист, событие | `BackLink`; обложка `full` 16:9 `rounded-xl`; ряд `BentoGrid`: [факты — `wide`: адрес, район, «обновлено …», статус санитарных дней] [действие — `wide`, `tone="accent"`: ближайшая экскурсия и единственная primary «Записаться»]; ниже разделы карточками `full` с текстом `max-w-reading` (видео, кто встретит — портреты 4 в ряд, условия, контакты) |
| Чтение | красные флаги, поддержка, неделя, сумка, согласия | колонка `max-w-reading`; «Красные флаги» — карточки флагов `xl:grid-cols-2`, «Срочно» 56px внизу остаётся |
| Формы и сценарии | вход, подбор, запись, профиль-правка, загрузка анализа, «Хочу в каталог» | колонка `max-w-form`, слева (не по центру правой части — так взгляд не прыгает от левой колонки); кнопки шага в конце формы, не липкие (`lg:static lg:shadow-none`), в строку: ghost слева, primary справа |
| «Сегодня» и главная | — | бенто, home.md 9 |
| Дневник | лента, запись | лента — `max-w-reading` (карточка-группа), запись — `max-w-form`. Master-detail не делаем в MVP |
| Анализы | архив, динамика, для приёма | архив — `BentoGrid`: [действия — `wide`] + бланки группами `full`; динамика — график `full` высотой 320px (на мобиле 200px), под ним таблица `<table>`; «Для приёма» — `max-w-[55rem]`, `@media print` без левой колонки |
| Профиль | `/kabinet` | шапка `full peach` (аватар 96px, имя, этап, плитки справа), ниже группы в 2 колонки |

## 7. Компоненты на широком экране (сводка)

| Компонент | `lg` |
|---|---|
| `AppHeader`, `BottomNav`, `InstallPrompt` | `lg:hidden` |
| `HeroHeader`, `Curtain` | раздел 6, «Шапка экрана» |
| `StatTile`, `ShortcutTile` | без изменений; внутри `peach`-шапки или как `square` |
| `ListGroup` | рамка и `rounded-xl`; кольцо фокуса у строк внутрь (`focus-visible:outline-offset-[-2px]`), иначе его режет `overflow-hidden` |
| `Button fullWidth` | новое значение `fullWidth="mobile"` → `w-full lg:w-auto` |
| `Sheet` | модальное окно по центру: `lg:inset-auto lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:max-w-[32rem] lg:rounded-xl`; лист «Ещё» на ПК не нужен |
| `UrgentSheet` | модальное окно `max-w-[28rem]`, поверх всего |
| Фильтр района | выпадающая панель у чипа (`popover`), а не окно |
| `ProgressWeek` | по левому краю; на `dark`-карточке цифра `text-on-inverse`, шкала `bg-on-inverse-accent` / `bg-on-inverse/20` |
| `Skeleton` | повторяет бенто: серые карточки `bg-surface-sunken rounded-xl` тех же размеров |

## 8. Наведение, фокус, клавиатура

- Наведение только там, где есть `hover` (Tailwind v4 `hover:` уже под `@media (hover: hover)`): карточки-ссылки — подъём на 2px и `shadow-card`; пункты колонки и строки — `bg-surface` / `bg-surface-sunken`; текстовые ссылки — `underline underline-offset-4`. При `prefers-reduced-motion` — только тень.
- Фокус: глобальный `:focus-visible` (2px `focus` + отступ 2px) уже есть. У карточек — кольцо на всей карточке через `has-[a:focus-visible]`.
- Порядок Tab: «Перейти к содержимому» → логотип → «Срочно» → навигация → подвал колонки → контент.
- Модальные окна: ловушка фокуса, `Esc`, возврат фокуса. В шапке обычного окна — маленькая «Срочно», потому что кнопка в колонке остаётся за подложкой.
- Глобальных горячих клавиш нет.
- Таблицы анализов — `<table>` с `<th scope>`.

## 9. Что остаётся как на мобиле

Палитра и тихий режим, Onest и шкала размеров (крупнее только название в колонке и h1 шапок), одна залитая фиолетовая кнопка на экран, тексты и порядок блоков в DOM, состояния загрузки и ошибок, тап-зоны 44/56px, «Срочно» красная и всегда видна, красный только у «Срочно» и «Красных флагов».

Мобильная главная может взять у референса **стиль карточек** (не сетку): `rounded-xl border border-line shadow-xs p-5` у карточки «Ваша неделя» и плиток-разделов (home.md 4.3). Группы-списки остаются iOS-группами.

## 10. Доступность

- Контраст — раздел 3.1, всё AA.
- Фокус виден везде; ссылки карточек растянуты псевдоэлементом, диктор читает заголовок.
- Тап-цели на мобиле ≥ 44px, главные 56px; на ПК те же размеры.
- Зум 200% на 1280px = 640px CSS → мобильная оболочка, ничего не обрезается.
- Модальные окна — `role="dialog"`, `aria-modal`, `aria-labelledby`.

## 11. План внедрения

Каждый шаг — отдельный PR; после каждого мобильная версия на 360/390 не меняется (скриншоты до/после). Файлы, занятые другими (`GuestHome.tsx`, `TodayScreen.tsx`, `ProfileScreen.tsx`, `nav.ts`), — после их мержа.

| Шаг | Что | Файлы |
|---|---|---|
| **1. Токены** | раздел 3.1 | `src/app/(frontend)/styles.css`, `docs/design/tokens.css` |
| **2. Оболочка** (делает координатор) | контейнер, `DesktopSidebar`, `lg:hidden` у шапки, таб-бара, `InstallPrompt`. Страховка для неперенесённых страниц: прямые дети `main` без `data-layout` на `lg` — колонка `max-w-form` (`lg:[&>*:not([data-layout])]:max-w-form`) | `src/app/(frontend)/layout.tsx`, `src/components/shell/{DesktopSidebar,AppHeader,BottomNav}.tsx`, `src/components/pwa/InstallPrompt.tsx` |
| **3. Бенто и примитивы** | `BentoGrid`, `BentoSection`, `BentoCard`; `IconBadge`, `ShortcutTile`, `BackLink`; проп `icon` у `StatTile`; витрина в `/kit` | `src/components/ui/{Bento,IconBadge,ShortcutTile,BackLink,StatTile,index}.tsx`, `src/components/kit/KitShowcase.tsx` |
| **4. Компоненты на ПК** | `HeroHeader`/`Curtain` (`lg:`), `Sheet`/`UrgentSheet` — модальные окна, `Button fullWidth="mobile"`, фокус в `ListRow`, `UrgentButton block` → `lg:hidden` в контенте | `src/components/ui/{HeroHeader,Sheet,Button,ListGroup}.tsx`, `src/components/shell/{UrgentSheet,UrgentButton}.tsx` |
| **5. Эмодзи → иконки** | home.md 3 | экраны, `src/components/specialists/*`, `src/lib/specialists/specializations.ts` |
| **6. Главная** | мобила (home.md 4–8) и бенто (home.md 9): на `lg` рендерится `BentoGrid`, на мобиле — текущая структура; общие данные, разная разметка (`lg:hidden` / `hidden lg:block` или отдельный компонент `HomeBento`) | `GuestHome.tsx`, `TodayScreen.tsx`, `QuietHome.tsx`, новый `src/components/today/HomeBento.tsx` |
| **7. Страницы по одной** | роддома → карточка роддома → флаги, поддержка → формы → «Моя неделя» → специалисты → афиша → дневник → анализы → профиль → доска; каждая ставит `data-layout` (`wide` / `reading` / `form`) | `src/app/(frontend)/**/page.tsx` |
| **8. Проверка** | 360/390/430/768/1024/1280/1440; светлая, тёмная, тихий; клавиатура; axe; зум 200%; Playwright-скриншоты 390 и 1280 | `tests/e2e/*` |

После шага 7 страховку из шага 2 убрать.

## 12. Чего не делаем

Отдельный лендинг, растягивание текста на всю ширину, верхнее меню с выпадашками, карусели, видео-фоны, плавающую вторую кнопку, `grid-flow-dense`, капс в заголовках.
