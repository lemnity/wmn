# Архитектура

Требования — в [PRD.md](PRD.md), правила разработки — в [rules.md](rules.md).

## 1. Общая схема

```
Телефон (PWA, service worker)
        │ HTTPS
        ▼
Next.js 16 (App Router) + Payload CMS 3 — один процесс, один Docker-образ
  ├─ (frontend)  публичные и личные экраны, server components
  ├─ (payload)   /admin — админка команды и кабинет роддома; /api — REST/GraphQL Payload
  └─ app/api     свои обработчики: вход по коду, VK ID, ЮKassa webhook, push, VK-бот, ИИ-чат
        │
        ├── PostgreSQL (managed, РФ)
        ├── Object Storage (S3-совместимое, РФ) — фото роддомов и объявлений
        ├── Почта: Yandex Cloud Postbox / Unisender Go (локально Mailpit)
        ├── ЮKassa — платежи
        ├── VK ID, VK API (бот сообщества)
        ├── GigaChat API — ответы и эмбеддинги
        └── Kinescope / VK Video — видео (только встраивание)
```

Всё хранится и обрабатывается в России (152-ФЗ). Хостинг: Yandex Cloud или Selectel.

## 2. Стек

| Слой | Выбор | Почему |
|---|---|---|
| Фреймворк | Next.js 16, React 19, TypeScript | SSR для скорости на слабых телефонах, один код для веба и PWA |
| CMS и админка | Payload 3 (встроен в Next.js) | Админка, роли и кабинет роддома без отдельной разработки |
| БД | PostgreSQL 16, `@payloadcms/db-postgres` (Drizzle) | Надёжно, managed в РФ, миграции |
| Стили | Tailwind CSS v4 + токены из [design/tokens.css](design/tokens.css) | Быстро, единая система |
| PWA | `@serwist/next` | Офлайн для «Срочно» и «Красных флагов», установка, push |
| Тесты | Vitest (unit/int), Playwright (e2e) | Идут с шаблоном Payload |
| Деплой | Docker, GitHub Actions | |

## 3. Структура репозитория

```
src/
  app/
    (frontend)/            экраны пользователя
      page.tsx             главная (аноним) / «Сегодня» (вошла)
      roddoma/             каталог и карточка [slug]
      podbor/              подбор роддома
      flagi/               красные флаги
      srochno/             срочно (офлайн)
      podderzhka/          куда обратиться
      sumka/               сумка в роддом
      sobytiya/            мероприятия
      obyavleniya/         доска объявлений
      kabinet/             профиль, моя неделя, дневник, записи, подписка, тихий режим
      vhod/                вход
    (payload)/             админка и API Payload — не править вручную, кроме custom.scss
    api/                   свои route handlers
  collections/             коллекции Payload, по файлу на коллекцию
  access/                  функции доступа (isAdmin, isEditor, isOwnMaternity, isSelf)
  hooks/                   хуки коллекций (updatedAt роддома, EXIF, шифрование)
  lib/                     чистая логика без Payload и React — покрыта unit-тестами
    pregnancy.ts           неделя и день по ПДР и после родов, localToday()
    washing.ts             пересечение ПДР с мойкой
    match.ts               подбор роддома
    daily.ts               выбор подсказки и заданий дня
    crypto.ts              AES-256-GCM для дневника
    otp.ts                 генерация, хэш и проверка кода
  components/              UI-компоненты
  payload.config.ts
tests/
  unit/                    тесты src/lib
  int/                     тесты с Payload и БД
  e2e/                     Playwright
docs/                      этот каталог
```

## 4. Модель данных

Коллекции Payload (`src/collections`). Типы генерируются в `src/payload-types.ts` командой `pnpm generate:types`.

| Коллекция | Поля (главное) | Кто читает / пишет |
|---|---|---|
| `users` | email, vkId, name, city, stage (`pregnant`/`postpartum`), dueDate, birthDate?, phone?, role, quietMode, maternity (для персонала) | сама / admin |
| `consents` | user, type (`pd`, `health`), version, acceptedAt | сама (создание) / admin |
| `login-codes` | email, codeHash, expiresAt, attempts | только сервер |
| `maternities` | name, slug, address, district, phones, services[], staffGallery, videoUrl, contentUpdatedAt | все / editor, свой персонал |
| `washing-periods` | maternity, startsAt, endsAt | все / editor, свой персонал |
| `excursions` | maternity, startsAt, capacity | все / editor, свой персонал |
| `excursion-requests` | user, excursion, name, phone, status | сама, свой персонал / сама (создание), персонал (статус) |
| `events` | title, type, startsAt, place, price, capacity, maternity? | все / editor |
| `event-registrations` | user, event, payment? | сама / сама |
| `pregnancy-weeks` («Недели») | phase (`pregnancy` 1–42 / `postpartum` 1–40), week, body, checklist[], reviewedBy, reviewedAt | все / editor |
| `daily-tasks` | phase, week, day (1–7), text, kind, link? | все / editor |
| `task-completions` | user, task, date | сама |
| `daily-tips` | phase, week, day, text, source, reviewedBy, reviewedAt | все / editor |
| `diary-entries` | user, date, phase, week, bodyEncrypted, mood?, askDoctor | только сама |
| `red-flags` (с phase), `bag-items`, `support-contacts` (с topics) | справочники | все / editor |
| `media-content` | title, kind (video/podcast), url, premium | все (premium — с доступом) / editor |
| `listings` | author, type (give/need/swap/sell), price?, category, title, body, photos[], district, contactKind, contactValue, status, expiresAt | все (published, без контакта); контакт — вошедшие / автор, editor (модерация) |
| `listing-reports` | listing, reporter, reason | editor / вошедшие (создание) |
| `payments` | user, amount, kind, yookassaId, status | сама / сервер |
| `accesses` | user, kind (`pregnancy_once`/`monthly`), validUntil | сама / сервер |
| `notification-channels` | user, kind (push/vk/email), payload, dailyReminderAt? | сама |
| `ai-quotas` | user, date, used | сервер |
| `media` | загрузки (фото) | все / editor |

Роли: `user`, `maternity_staff` (привязан к одному роддому), `editor`, `admin`. Доступ проверяется в `access` коллекций, а не в UI.

## 5. Ключевые потоки

**Вход по коду.** `POST /api/auth/code` (email) → код 6 цифр, хэш (HMAC-SHA256 с `PAYLOAD_SECRET`) в `login-codes`, TTL 10 мин, письмо с нейтральной темой. Rate-limit: 1 письмо в минуту и 5 в час на email и IP. `POST /api/auth/verify` → до 5 попыток → поиск/создание `users` → сессия Payload (cookie `payload-token`, httpOnly). VK ID — OAuth 2.1 PKCE, связывание по email.

**Запись на экскурсию.** Пользователь → `excursion-requests` (status `new`) → хук `afterChange` шлёт письмо/VK ответственным роддома → персонал меняет статус в админке → уведомление пользователю.

**Мойка.** `washing.ts`: окно ПДР −14…+14 дней пересекается с `washing-periods` выбранного роддома → предупреждение на «Сегодня» и в карточке + список роддомов без мойки в этом окне.

**Оплата.** Создание платежа ЮKassa на сервере → редирект → webhook (проверка подписи/IP, идемпотентность по `yookassaId`) → `payments.status=succeeded` → `accesses`.

**Дневник.** Текст шифруется в хуке `beforeChange` (AES-256-GCM, ключ `DIARY_ENCRYPTION_KEY` из окружения, случайный IV на запись), расшифровывается в `afterRead` только для владелицы.

**Объявление.** Создание → `pending` → editor публикует → `published` (expiresAt = +30 дней) → крон снимает истёкшие, за 3 дня напоминает автору. Фото: `sharp` → сжатие, `.rotate()` и удаление метаданных.

**ИИ-чат.** Вопрос → проверка лимита и тревожных слов (если есть — сразу «Красные флаги» и 103/112) → поиск по эмбеддингам GigaChat в проверенном контенте → ответ GigaChat с системным промптом-ограничением → источник и дата в ответе.

**Этап.** `users.stage` определяет, что показывают «Сегодня», «Моя неделя», флаги и подсказки: `pregnant` → `getPregnancyProgress(dueDate)`, `postpartum` → `getPostpartumProgress(birthDate)`; контент фильтруется по `phase`. После ПДР — вопрос «Малыш уже родился?» → смена этапа, автопродление доступа «до родов» останавливается. Мойка и подбор роддома на послеродовом этапе не показываются.

**Тихий режим.** `users.quietMode=true` → фронт скрывает «Сегодня», неделю, доску; рассыльщики уведомлений пропускают пользователя; автопродление выключается.

## 6. Офлайн и PWA

Service worker предкэширует `/srochno`, `/flagi` и телефон выбранного роддома (localStorage). Манифест с иконками, `display: standalone`. На iOS — подсказка «На экран Домой» перед включением push.

## 7. Окружения

| Окружение | Где | БД |
|---|---|---|
| local | `pnpm dev` + `docker compose up -d` | Postgres в Docker, Mailpit |
| staging | Yandex Cloud | отдельная managed БД |
| production | Yandex Cloud | managed БД, ежедневные бэкапы |

Переменные окружения — в [.env.example](../.env.example). Секреты только в окружении, не в репозитории.
