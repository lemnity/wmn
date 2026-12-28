# Вход, сессия, согласия, удаление аккаунта

Основа: [architecture.md](architecture.md) (раздел 5), [rules.md](rules.md) (разделы 2–3), [design/screens.md](design/screens.md) (3.15–3.17).

## 1. Маршруты

| Маршрут | Что делает |
|---|---|
| `POST /api/auth/code` `{email}` | Код из 6 цифр письмом. `200 {ok, resendAfterSec}` · `400 invalid_email` · `429 {rate_limited, retryAfterSec}` + `Retry-After` · `503 send_failed` |
| `POST /api/auth/verify` `{email, code, next?}` | Проверка кода → cookie `payload-token` → `200 {next}`. Ошибки: `400 invalid {attemptsLeft}`, `400 expired`, `429 too_many_attempts`, `400 invalid_input` |
| `POST /api/auth/logout` | Отзывает сессию и снимает cookie. С `Accept: application/json` → `{ok:true}`, обычная форма → `303 /` |
| `GET /api/auth/vk/start?next=` | Редирект на id.vk.com (OAuth 2.1 + PKCE). Без env — `404` |
| `GET /api/auth/vk/callback` | Возврат с VK ID → сессия → редирект. Без env — `404` |
| `/login?next=` | Экран входа: email → код. Вошедшую сразу отправляет в `next` |
| `/soglasiya?next=` | Два отдельных согласия; гостье показываются только тексты |
| `/login/soglasiya` | Редирект на `/soglasiya` (так экран назван в screens.md) |
| `/kabinet/udalit` | Удаление аккаунта: ввести слово «удалить» → одна кнопка |

`POST` с чужим `Origin` получают `403`. Тела принимаются только как `application/json`.

Код: `src/lib/auth/*` (сценарии и помощники), `src/app/api/auth/*` (тонкие маршруты), `src/email/loginCode.ts` (письмо).

## 2. Как выдаётся сессия без пароля

**Выбрано: `addSessionToUser` + `getFieldsToSign` + `jwtSign` + `generatePayloadCookie`** (`src/lib/auth/session.ts`).

Это ровно те шаги, которые выполняет `loginOperation` Payload 3.97 после проверки пароля:

1. `addSessionToUser` (из `payload/shared`) пишет новую сессию `sid` в `users.sessions`. В Payload 3.97 `auth.useSessions` по умолчанию включён, и стратегия JWT отвергает токен, `sid` которого нет у пользователя. Поэтому одного `jwtSign` мало.
2. `getFieldsToSign` собирает данные токена: `id`, `collection`, `email`, `sid` и поля с `saveToJWT` (`role`, `maternity`).
3. `jwtSign` подписывает токен секретом `payload.secret` на `auth.tokenExpiration` (30 дней).
4. `generatePayloadCookie` выдаёт `payload-token` с настройками `Users.auth.cookies`: `HttpOnly`, `SameSite=Lax`, `Secure` в production, `Path=/`.

Почему так:

- Сессия получается **стандартной**. Её понимают `payload.auth`, `getSession()` из `src/data/session.ts`, REST/GraphQL Payload и админка. Выход отзывает конкретный `sid` (`revokeCurrentSession`), а удаление пользователя каскадом удаляет все его сессии.
- **Служебный пароль + `payload.login`** не подходит. Пароль пришлось бы где-то хранить или менять при каждом входе, а гонки двух входов ломали бы друг другу пароль.
- **Своя auth-стратегия** — лишний код. Пришлось бы отдельно выдавать и отзывать токен, а админка всё равно живёт на `local-jwt`.
- **`disableLocalStrategy`** не подходит: персонал и админы входят в `/admin` по паролю.

Пароль Payload всё равно требует при создании пользователя (локальная стратегия включена). При входе по коду и через VK ставим случайные 32 байта (`unusablePassword()`). Они нигде не сохраняются, кроме хэша, и войти по ним нельзя.

Минус: мы опираемся на внутренние экспорты Payload (`payload/shared`). При обновлении Payload нужно прогнать `tests/int/auth.int.spec.ts`: он проверяет, что `payload.auth` принимает выданную cookie, а после выхода отвергает её.

## 3. Код на email

- Код: `generateOtp()`. В `login-codes` хранится `hashOtp` (HMAC-SHA256 от `email:code` с `payload.secret`), TTL `OTP_TTL_MS` = 10 мин, попыток `OTP_MAX_ATTEMPTS` = 5 (`src/lib/otp.ts`).
- **Rate-limit** (`src/lib/auth/rateLimit.ts`, чистая функция): не чаще 1 письма в минуту и 5 в час, отдельно на email и на IP. Журнал отправок — сами записи `login-codes` за последний час (`createdAt`).
- **IP** хранится только как `ipHash` (HMAC с секретом). Берётся первый адрес `X-Forwarded-For`, иначе `X-Real-IP`. На проде прокси обязан перезаписывать эти заголовки, иначе IP-лимит можно обойти подменой (лимит на email при этом работает).
- **Ответ не раскрывает, есть ли аккаунт.** Код отправляется на любой корректный email, пользователь создаётся только при успешном verify.
- **Verify** сверяет код с последним неиспользованным кодом этого email. Код из предыдущего письма после запроса нового не подходит.
  - При неверном коде `attempts` растёт атомарно (`update … set attempts = attempts + 1 … returning`).
  - Пятая неудача отвечает `too_many_attempts`, после этого не проходит и верный код.
  - Одноразовость тоже атомарная: `update … set used_at = now() where used_at is null and attempts < 5 returning id`. Повтор и гонка двух запросов дают `expired`.
- Подбор: максимум 5 попыток на код и 5 кодов в час, то есть 25 попыток из 10⁶ в час на email.
- Вход по коду работает и для персонала/админов (это тот же пользователь). Доступ к их почте равен доступу к аккаунту, как при сбросе пароля.

**Письмо** (`src/email/loginCode.ts`): тема «Код для входа: 123456», простые HTML и text. Слов «беременность», «роды», «роддом» нет, это проверяет unit-тест (rules.md 2.6). Отправитель — `SMTP_FROM`, имя — «Мама рядом».

**Почта** — `@payloadcms/email-nodemailer` в `src/payload.config.ts`, SMTP из env:

```
SMTP_HOST, SMTP_PORT (465 → TLS), SMTP_USER?, SMTP_PASS?, SMTP_FROM
```

Без `SMTP_HOST` адаптер не подключается, и Payload только пишет в лог. Локально почта уходит в Mailpit: http://localhost:8025.

> После смены email-настроек dev-сервер надо перезапустить. Payload при горячей перезагрузке конфига не пересоздаёт email-адаптер.

## 4. После входа: куда вести

`afterLoginPath(hasPd, next)`:

- если согласия на ПДн нет — `/soglasiya` (или `/soglasiya?next=…`);
- если есть — `next`.

`next` всегда проходит через `safeNext()` (`src/lib/auth/safeNext.ts`). Он пропускает только путь от корня этого сайта и отбрасывает `https://…`, `//host`, `/\host`, управляющие символы и строки длиннее 512 символов. Так закрыт open redirect.

## 5. Согласия

- Экран `/soglasiya`: два отдельных чекбокса. Согласие на ПДн обязательно, на данные о здоровье (срок беременности или дата родов) — по желанию.
- Тексты — заглушки с пометкой «[ТЕКСТ СОГЛАСИЯ — утверждает юрист]» (`src/app/(frontend)/soglasiya/consentTexts.ts`). Версия — `CONSENT_VERSION` в `src/lib/auth/consentVersion.ts`: при замене текста её нужно поднять.
- Запись идёт в `consents` от имени пользовательницы (`overrideAccess: false`): права проверяет access коллекции, владельца ставит `setOwner`.
- `hasHealthConsent(userId)` и `hasPdConsent(userId)` из `src/lib/auth/consents.ts`. Экраны «Моя неделя» и дневник должны вызывать `hasHealthConsent` и без согласия вести на `/soglasiya?next=…`. В `getSession()` это намеренно не добавлено. Засчитывается согласие любой версии. Если юрист решит переспрашивать после смены текста, нужно добавить фильтр по `CONSENT_VERSION`.

## 6. VK ID

- Env: `VK_CLIENT_ID`, `VK_REDIRECT_URI` (`<сайт>/api/auth/vk/callback`, регистрируется в кабинете VK ID). Пусто — кнопка на `/login` скрыта, маршруты отвечают 404.
- `start`: `state` и PKCE `code_verifier` (S256) кладутся во временную cookie `wmn-vk-oauth` (`HttpOnly`, `SameSite=Lax`, `Path=/api/auth/vk`, 10 мин). Затем редирект на `https://id.vk.com/authorize` со `scope=email`.
- `callback`:
  1. сверяет `state` с cookie;
  2. меняет `code` на токен: `POST https://id.vk.com/oauth2/auth`, `grant_type=authorization_code`, `code_verifier`, `device_id`, `redirect_uri`, `state`;
  3. берёт профиль: `POST https://id.vk.com/oauth2/user_info`;
  4. ищет пользователя.
- Поиск пользователя (`findOrCreateUserByVk`):
  - сначала по `vkId`;
  - затем **связывание по email**: VK отдаёт подтверждённую почту, ей проставляется `vkId`;
  - иначе создаётся новая пользовательница.
- **VK не дал email.** Создаётся пользователь с `vkId` и служебным адресом `vk-<id>@vk.invalid`: зона `.invalid` зарезервирована (RFC 2606), письма туда не уходят. `needsRealEmail(user.email)` показывает, что настоящий адрес нужно спросить. После согласий callback ведёт на `/kabinet?nuzhen-email=1`. **Форму «Укажите email» в профиле пока делает агент кабинета.** Подтверждение нового адреса — тем же кодом (`/api/auth/code` + verify). Слияние с существующим аккаунтом на этот email — открытый вопрос.
- Ошибка на любом шаге ведёт на `/login?oshibka=vk` со спокойным текстом. В лог попадает только шаг, без данных.
- Реальный VK из тестов недоступен. Обмен кода, разбор ответов, PKCE и подмена `state` покрыты unit-тестами с моком `fetch` (`tests/unit/auth.test.ts`), связывание — интеграционным тестом. Адреса и поля API VK ID нужно перепроверить на живом приложении VK перед запуском.

## 7. Выход и удаление аккаунта

- Выход: `POST /api/auth/logout`. Из `users.sessions` удаляется текущий `sid` (как в `logoutOperation`), cookie снимается. Украденный токен после выхода не работает.
- Удаление (`src/lib/auth/deleteAccount.ts`, экран `/kabinet/udalit`) удаляет:
  - `diary-entries`, `excursion-requests`, `event-registrations`, `listings`, `listing-reports` (как автор жалобы), `notification-channels`, `task-completions`, `ai-quotas`, `consents`;
  - фото пользователя в `media` (только у роли `user`: у персонала это контент сайта);
  - затем сам пользователь, а с ним каскадом сессии.

  После этого снимается cookie и происходит переход на `/?akkaunt-udalen=1`.
- `payments` и `accesses` **не удаляются**: платёжные документы обязаны храниться по закону о бухучёте. Внешний ключ обнуляет `user` (`ON DELETE SET NULL`), так что записи перестают указывать на человека. Это нужно подтвердить у юриста.

## 8. Тесты

- `tests/unit/auth.test.ts`: `safeNext`, rate-limit, хэш IP, PKCE (вектор RFC 7636), VK ID с моком `fetch`, письмо без запрещённых слов.
- `tests/int/auth.int.spec.ts` (нужны Postgres и Mailpit):
  - письмо в Mailpit, хэши в БД;
  - verify, работа выданной cookie через `payload.auth`;
  - неверный код ×5 → `too_many_attempts`, повторное использование кода;
  - rate-limit (минута, час, IP), open redirect;
  - маршруты `code`/`verify`/`logout` целиком, отзыв сессии;
  - VK-связывание, удаление аккаунта.

  Файл запускается в окружении `node`: в jsdom `jose` не может подписать JWT.
