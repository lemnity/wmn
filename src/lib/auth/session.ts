import { randomBytes } from 'node:crypto'

import { createLocalReq, getFieldsToSign, jwtSign, type Payload, type TypedUser } from 'payload'
import { addSessionToUser, generateExpiredPayloadCookie, generatePayloadCookie } from 'payload/shared'

/**
 * Выдача стандартной сессии Payload без пароля (вход по коду и через VK ID).
 *
 * Повторяем ровно то, что делает loginOperation после проверки пароля:
 * addSessionToUser (запись sid в users.sessions — иначе payload.auth токен отвергнет),
 * getFieldsToSign (id, collection, email, sid и поля saveToJWT), jwtSign с PAYLOAD_SECRET
 * и generatePayloadCookie (cookie `payload-token` с настройками auth.cookies коллекции users).
 * Поэтому getSession()/payload.auth, админка и REST Payload видят эту сессию как обычную.
 * Почему не payload.login со служебным паролем — см. docs/auth.md.
 *
 * Модуль только для сервера.
 */

const USERS = 'users' as const

function usersConfig(payload: Payload) {
  return payload.collections[USERS].config
}

export async function issueSession(payload: Payload, userId: number): Promise<{ token: string; cookie: string; exp: number }> {
  const collectionConfig = usersConfig(payload)
  const req = await createLocalReq({}, payload)
  // Сырой документ из БД, как в loginOperation: в нём есть sessions, которые дополнит addSessionToUser.
  const user = (await payload.db.findOne({
    collection: USERS,
    req,
    where: { id: { equals: userId } },
  })) as (TypedUser & { email: string }) | null
  if (!user) throw new Error(`issueSession: пользователь ${userId} не найден`)

  const { sid } = await addSessionToUser({ collectionConfig, payload, req, user })
  const fieldsToSign = getFieldsToSign({ collectionConfig, email: user.email, sid, user })
  const { exp, token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })
  const cookie = generatePayloadCookie({
    collectionAuthConfig: collectionConfig.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })
  return { token, cookie, exp }
}

/** Set-Cookie, снимающий сессию в браузере. */
export function expiredSessionCookie(payload: Payload): string {
  return generateExpiredPayloadCookie({
    collectionAuthConfig: usersConfig(payload).auth,
    cookiePrefix: payload.config.cookiePrefix,
  })
}

/**
 * Отзывает текущую сессию на сервере (удаляет sid из users.sessions), как logoutOperation:
 * украденный токен после выхода перестаёт работать, даже если срок cookie не истёк.
 */
export async function revokeCurrentSession(payload: Payload, headers: Headers): Promise<void> {
  const { user } = await payload.auth({ headers })
  if (!user || user.collection !== USERS) return
  const sid = (user as { _sid?: string })._sid
  if (!sid) return
  const req = await createLocalReq({}, payload)
  const doc = (await payload.db.findOne({ collection: USERS, req, where: { id: { equals: user.id } } })) as
    | (Record<string, unknown> & { sessions?: { id: string }[] })
    | null
  if (!doc) return
  doc.sessions = (doc.sessions ?? []).filter((s) => s.id !== sid)
  // Как в Payload: не трогаем updatedAt, когда меняются только сессии.
  doc.updatedAt = null
  await payload.db.updateOne({ id: user.id, collection: USERS, data: doc, req, returning: false })
}

/**
 * Пароль, который никто не знает. Payload с локальной стратегией требует пароль при создании
 * пользователя; входить по нему нельзя — значение нигде не сохраняется, кроме хэша.
 */
export function unusablePassword(): string {
  return randomBytes(32).toString('base64url')
}
