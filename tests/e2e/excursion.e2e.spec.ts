import { expect, test, type APIRequestContext } from '@playwright/test'

// Сквозной сценарий записи на экскурсию на уже запущенном dev-сервере (:3000) и засеянной БД.
// Вход — через REST Payload: страница /login проверяется отдельно, здесь важна сама запись.

const ANNA = { email: 'anna@example.local', password: process.env.SEED_PASSWORD ?? '' }

type Doc = { id: number }

async function login(request: APIRequestContext): Promise<number> {
  const res = await request.post('/api/users/login', { data: ANNA })
  expect(res.ok(), 'вход Анны через REST (нужен SEED_PASSWORD в .env)').toBeTruthy()
  const body = (await res.json()) as { user: Doc }
  return body.user.id
}

/** Снимает новые заявки Анны, чтобы прогон был повторяемым (access разрешает удалить только свои новые). */
async function cleanup(request: APIRequestContext, userId: number) {
  await request.delete(`/api/excursion-requests?where[user][equals]=${userId}&where[status][equals]=new`)
}

/** Роддом с ближайшей будущей экскурсией. */
async function maternityWithExcursion(request: APIRequestContext): Promise<string> {
  const now = new Date().toISOString()
  const res = await request.get(
    `/api/excursions?where[startsAt][greater_than]=${encodeURIComponent(now)}&sort=startsAt&depth=1&limit=1`,
  )
  const body = (await res.json()) as { docs: { maternity: { slug: string } }[] }
  expect(body.docs.length, 'в БД нет будущих экскурсий — запустите pnpm seed').toBeGreaterThan(0)
  return body.docs[0].maternity.slug
}

test.describe('Запись на экскурсию', () => {
  test('гость → вход → заявка → «Мои записи» со статусом «Новая»', async ({ page }) => {
    const slug = await maternityWithExcursion(page.request)

    // Гость открывает карточку и жмёт «Записаться»: попадает на вход с возвратом к записи
    await page.goto(`/roddoma/${slug}`)
    await page.getByRole('link', { name: 'Записаться на экскурсию' }).click()
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(`/roddoma/${slug}/ekskursiya`)}`))

    // Прямой заход на форму без сессии тоже уводит на вход
    await page.goto(`/roddoma/${slug}/ekskursiya`)
    await expect(page).toHaveURL(/\/login\?next=/)

    // Вход через REST: cookie payload-token попадает в контекст браузера
    const userId = await login(page.request)
    await cleanup(page.request, userId)

    try {
      await page.goto(`/roddoma/${slug}/ekskursiya`)
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Экскурсия в')

      const firstSlot = page.locator('input[name="excursion"]:not([disabled])').first()
      await expect(firstSlot).toBeChecked()

      await expect(page.getByRole('textbox', { name: 'Имя' })).not.toHaveValue('')
      const phone = page.getByRole('textbox', { name: 'Телефон' })
      await phone.fill('')
      await phone.pressSequentially('9000000001')
      await expect(phone).toHaveValue('+7 (900) 000-00-01')

      // Без согласия — понятная ошибка, заявка не уходит
      await page.getByRole('button', { name: 'Отправить заявку' }).click()
      await expect(page.getByText('Без согласия мы не сможем передать заявку роддому.')).toBeVisible()

      await page.getByLabel('Согласна передать роддому имя и телефон').check()
      await page.getByRole('button', { name: 'Отправить заявку' }).click()

      await expect(page.getByRole('status').filter({ hasText: 'Заявка отправлена' })).toBeVisible()
      await expect(page.getByText('Что будет дальше')).toBeVisible()

      await page.getByRole('link', { name: 'Мои записи' }).first().click()
      await expect(page).toHaveURL(/\/kabinet\/zapisi$/)
      const item = page.getByTestId('excursion-request').first()
      await expect(item).toContainText('Новая')

      // Отмена новой заявки
      await item.getByRole('button', { name: 'Отменить заявку' }).click()
      await item.getByRole('button', { name: 'Да, отменить' }).click()
      await expect(page.getByTestId('excursion-request').filter({ hasText: 'Новая' })).toHaveCount(0)
    } finally {
      await cleanup(page.request, userId)
    }
  })
})
