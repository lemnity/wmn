# Деплой

Приложение — один контейнер Next.js 16 + Payload 3 (`output: 'standalone'`) и PostgreSQL 16. Хостинг — Yandex Cloud (данные в РФ, 152-ФЗ).

## 1. Переменные окружения

Полный список — в [.env.example](../.env.example). В образ секреты не попадают: передаются при запуске контейнера (в Yandex Cloud — через Lockbox).

| Переменная | Нужна | Что это |
|---|---|---|
| `DATABASE_URL` | рантайм, миграции | `postgres://user:pass@host:6432/wmn?sslmode=verify-full` |
| `PAYLOAD_SECRET` | рантайм, миграции | `openssl rand -hex 32`, у каждого окружения свой |
| `DIARY_ENCRYPTION_KEY` | рантайм | 32 байта base64 (`openssl rand -base64 32`). **Потеря ключа = потеря всех дневников**: хранить в Lockbox и в офлайн-резерве |
| `NEXT_PUBLIC_SITE_URL` | сборка и рантайм | публичный адрес, `https://…`. `NEXT_PUBLIC_*` вшиваются при сборке: передавать `--build-arg` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | рантайм | почта для одноразовых кодов |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | рантайм | Web Push, `npx web-push generate-vapid-keys` (раздел 7) |
| `CRON_SECRET` | рантайм | секрет крона ежедневных напоминаний, `openssl rand -hex 32` (раздел 7) |
| `PORT` | рантайм | по умолчанию 3000 |

## 2. Сборка образа

```bash
docker build -t wmn:local .
# для окружения — с публичным адресом:
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://example.ru -t wmn:$(git rev-parse --short HEAD) .
```

- `next build` **не требует живой БД**: страницы фронтенда статические, админка и API рендерятся по запросу. В `Dockerfile` для сборки подставлены заглушки `DATABASE_URL`/`PAYLOAD_SECRET` (payload.config читается при сборке); в финальный слой они не попадают.
- Если какая-то страница начнёт читать Payload при сборке (`generateStaticParams`, статический рендер с данными), сборке понадобится БД. Тогда локально: `docker compose up -d postgres` и
  `docker build --network host --build-arg DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5433/wmn -t wmn:local .`
  (на macOS `--network host` не видит хост — используйте `host.docker.internal:5433`). Лучше же держать такие страницы динамическими или с ISR.
- Стадии: `deps` → `builder` → `runner` (node:24-alpine, пользователь `nextjs` uid 1001, только `.next/standalone` + `.next/static` + `public`). sharp едет внутри standalone с musl-сборкой libvips.
- Healthcheck: `GET /srochno` (статическая страница, без БД).

Локальный запуск образа:

```bash
docker run --rm -p 3000:3000 --env-file .env \
  -e DATABASE_URL=postgres://postgres:postgres@host.docker.internal:5433/wmn wmn:local
```

## 3. Миграции перед стартом

Схему на проде меняем только миграциями (`docs/rules.md`, 3.9). Рантайм-образ минимальный и CLI Payload не содержит, поэтому миграции — отдельная стадия того же `Dockerfile`:

```bash
docker build --target migrator -t wmn-migrate:<tag> .
docker run --rm -e DATABASE_URL=… -e PAYLOAD_SECRET=… wmn-migrate:<tag>   # pnpm payload migrate
```

Порядок релиза: бэкап (снимок) → миграции → новая ревизия приложения. В CI это отдельный job перед деплоем; при ошибке миграции деплой не идёт. Миграции пишем обратно совместимыми (сначала добавить колонку, потом использовать, удалять — в следующем релизе), чтобы старая ревизия переживала окно переключения.

## 4. Бэкапы

- Managed PostgreSQL: автоматические ежедневные бэкапы (окно ночью по Екатеринбургу), хранение не меньше 7 дней, PITR включён. Перед каждым релизом с миграциями — ручной бэкап в консоли или `yc managed-postgresql cluster backup <cluster>`.
- Раз в неделю — логический дамп `pg_dump -Fc` в отдельный бакет Object Storage с шифрованием (KMS) и правилом жизненного цикла (90 дней).
- Object Storage (медиа): версионирование бакета + жизненный цикл для старых версий.
- `DIARY_ENCRYPTION_KEY` и `PAYLOAD_SECRET` — в Lockbox; без ключа дамп дневников не расшифровать.
- Раз в квартал — пробное восстановление дампа в staging.

## 5. Yandex Cloud по шагам

Регион `ru-central1`. Окружения staging и production — в разных каталогах.

1. **Сеть:** VPC с подсетями в 2 зонах; группа безопасности: в PostgreSQL пускать только из подсети приложения.
2. **Managed Service for PostgreSQL 16:** кластер (staging — 1 хост s3-c2-m8, prod — 2 хоста в разных зонах), БД `wmn`, пользователь-владелец. Подключение через порт 6432 (Odyssey) с `sslmode=verify-full`.
3. **Object Storage:** приватный бакет `wmn-media-<env>` для загрузок Payload и бакет для дампов. Сервисный аккаунт с ролью `storage.editor`, статический ключ — в Lockbox.
   > Сейчас коллекция `media` хранит файлы на диске контейнера — в Serverless Containers это теряется при перезапуске. До продакшена подключить `@payloadcms/storage-s3` с endpoint `https://storage.yandexcloud.net` (задача бэкенда).
4. **Container Registry:** `yc container registry create --name wmn`; `docker push cr.yandex/<registry-id>/wmn:<tag>` (и `wmn-migrate:<tag>`).
5. **Lockbox:** секрет с `DATABASE_URL`, `PAYLOAD_SECRET`, `DIARY_ENCRYPTION_KEY`, ключами S3 и SMTP, `VAPID_PRIVATE_KEY`, `CRON_SECRET` (раздел 7).
6. **Запуск приложения — один из вариантов:**
   - **Serverless Containers** (проще, дешевле на старте): `yc serverless container revision deploy --image cr.yandex/…/wmn:<tag> --memory 1GB --cores 1 --concurrency 16 --service-account-id … --secret …` (переменные из Lockbox), подключить к VPC для доступа к БД. Холодный старт ~1–2 с; для «Срочно» это неважно — страница отдаётся service worker'ом из кэша. Перед ним — **API Gateway** со своим доменом и сертификатом Certificate Manager.
   - **Compute Cloud** (если нужны фоновые задачи или постоянные соединения): ВМ с Container Optimized Image, docker-compose спецификация с образом приложения, перед ней Application Load Balancer с TLS. Для двух ВМ — instance group.
7. **Миграции:** перед переключением ревизии — разовый запуск `wmn-migrate:<tag>` (Serverless Container с тем же секретом, вызов из CI, или `docker run` на ВМ).
8. **Домен и HTTPS:** Cloud DNS + Certificate Manager (Let's Encrypt). PWA и service worker работают только по HTTPS.
9. **Мониторинг:** Cloud Logging (в логах только id, без email/телефонов — rules.md 2.9), алерт на healthcheck `/srochno` и на ошибки 5xx.

## 6. PWA и service worker

- Манифест — `src/app/manifest.ts` (отдаётся как `/manifest.webmanifest`), иконки — `public/icons/*`, `public/apple-touch-icon.png`, `src/app/(frontend)/apple-icon.png`, `src/app/(frontend)/icon.svg`. Пересобрать иконки: `node scripts/icons.mjs`.
- Service worker — `public/sw.js`, написан вручную, без зависимостей. Регистрирует его `src/components/pwa/ServiceWorkerRegister.tsx`: в продакшене — полный (офлайн-кэш + push), в `pnpm dev` — `/sw.js?mode=push`, только push без кэша и перехвата запросов (не мешает горячей перезагрузке, а уведомления можно проверить локально).
  - Почему не Serwist: `@serwist/next` — webpack-плагин, а Next 16 собирает Turbopack; `@serwist/turbopack` работает через route handler с esbuild при сборке и тянет 3–4 пакета. Нам нужно предкэшировать две страницы — это ~200 строк без новых зависимостей (rules.md 3.6).
  - Кэш ищет только по URL (`ignoreVary`): статика Next приходит с `Vary: Sec-CH-Prefers-Color-Scheme`, и без этого офлайн-страница открывалась без стилей.
  - При установке SW скачивает `/srochno` и `/flagi`, вынимает из HTML все `/_next/static/*` (JS, CSS, шрифты) и кладёт в кэш. `/srochno` отдаётся из кэша сразу (обновление в фоне), остальные страницы — сеть с таймаутом 4 с, без сети — своя копия, затем `/srochno`, затем встроенная страница с 103/112.
  - После деплоя офлайн-копии обновляются сами при визите онлайн (не чаще раза в 30 минут). При изменении логики SW поднять `VERSION` в `public/sw.js` — старые кэши удалятся.
  - `/sw.js` отдаётся с `Cache-Control: no-cache` (`next.config.ts`). На CDN этот файл не кэшировать.
- Проверка офлайна: голый `node .next/standalone/server.js` не отдаёт `public` и `static` — используйте `pnpm start` (Next предупредит про standalone, но работает) или образ; откройте любую страницу, затем остановите сервер и откройте `/srochno`. Эмуляция «Offline» в DevTools не действует на запросы самого service worker'а.

## 7. Уведомления: Web Push и ежедневные напоминания

**Ключи VAPID** — одна пара на окружение (staging и prod — разные): `npx web-push generate-vapid-keys`. В окружение: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (секрет, Lockbox), `VAPID_SUBJECT` (`mailto:` команды или https-адрес сайта). Смена пары ключей делает все подписки недействительными — женщинам придётся включить push заново. Без ключей экран «Уведомления» предлагает только email.

**Хранение.** Подписки устройств — `notification-channels` (`kind: push`, `endpoint`, ключи в `payload`), запасной email — строка `kind: email` (адрес не копируется, берётся из профиля). Время напоминания `dailyReminderAt` одинаково во всех строках пользовательницы, `lastReminderOn` — день последней отправки по Челябинску. Подписка на 404/410 от push-сервиса удаляется при рассылке; при удалении аккаунта — вместе с остальными личными данными. Endpoint принимается только от известных push-сервисов (FCM, Mozilla, Apple, Microsoft) — сервер сам шлёт на него запросы, произвольный адрес = SSRF.

**Крон.** `POST` (или `GET`) `/api/cron/daily-reminders` с заголовком `Authorization: Bearer $CRON_SECRET` (или `x-cron-secret: $CRON_SECRET`). Без `CRON_SECRET` в окружении и с неверным секретом — 401. Вызывать **каждые 5–15 минут** круглосуточно: эндпоинт сам выбирает тех, у кого по Asia/Yekaterinburg наступило их время (окно — час после выбранного времени), пропускает тихий режим, тех, кому сегодня уже отправлено, и без согласия на данные о здоровье. Повторный или параллельный вызов второго напоминания не даст. Ответ — только числа: `{ ok, users, pushSent, emailSent, removed, failed }`.

Варианты расписания:

- **Yandex Cloud, Serverless:** триггер-таймер (`yc serverless trigger create timer --cron-expression '0/10 * ? * * *' …`) вызывает маленькую функцию, которая делает `fetch` на `https://<домен>/api/cron/daily-reminders` с секретом из Lockbox. Либо Cloud Functions + API Gateway, если приложение тоже за ним.
- **ВМ / docker-compose:** системный cron или контейнер с `crond`:
  ```cron
  */10 * * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://<домен>/api/cron/daily-reminders > /dev/null
  ```
- **Локально:** `curl -X POST -H "Authorization: Bearer <секрет из .env>" http://localhost:3000/api/cron/daily-reminders`.

Тексты push и писем — в `src/lib/notifications.ts` и `src/email/dailyReminder.ts`: без слов «беременность», «роды», «малыш», «срок», «неделя» (rules.md 2.6, проверяется unit-тестом). Отправитель — «Мама рядом».
