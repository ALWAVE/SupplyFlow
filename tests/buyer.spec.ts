import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Заявка № 853933' })).toBeVisible()
})

test('состав заявки, фильтры и исходный PDF без смены оплаты', async ({ page }) => {
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(10)
  await expect(page.locator('.amount')).toHaveText('131 786 ₽')
  await expect(rows.first()).toContainText('Труба НПВХ')
  await expect(rows.first()).toContainText('Sinikon')
  await expect(rows.nth(7)).toContainText('5–7 раб. дней')
  await page.getByRole('button', { name: 'В подборе 1' }).click()
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('Тройник DN160/110 45°')
  await expect(rows.locator('.line-total')).toContainText('—')
  await expect(rows).not.toContainText('₽')
  await page.getByRole('button', { name: 'Подобрано 9' }).click()
  await expect(rows).toHaveCount(9)
  await page.getByRole('button', { name: 'Все', exact: true }).click()
  await expect(rows).toHaveCount(10)

  const event = page.waitForEvent('download')
  await page.getByRole('link', { name: /Скачать счёт/ }).click()
  const file = await event
  expect(file.suggestedFilename()).toBe('invoice-demo.pdf')
  expect(readFileSync(await file.path()).equals(readFileSync('public/materials/invoice-demo.pdf'))).toBe(true)
  await expect(page.getByText('Не оплачен')).toBeVisible()
})

test('смена этапа сбрасывает фильтр, исключает чужой счёт и обновляет суммы', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Сценарий демо' })
  async function choose(name: RegExp) {
    await trigger.click()
    await page.getByRole('menuitemradio', { name }).click()
  }
  await page.getByRole('button', { name: 'В подборе 1' }).click()
  await choose(/Заявка получена/)
  await expect(page.locator('tbody tr')).toHaveCount(10)
  await expect(page.getByRole('main')).not.toContainText('₽')
  await expect(page.getByRole('link')).toHaveCount(0)
  await choose(/Подбор товаров/)
  await expect(page.locator('.amount')).toHaveText('65 844 ₽')
  await expect(page.getByRole('link')).toHaveCount(0)
  await expect(page.locator('.pending')).toHaveCount(3)
  await choose(/Счёт за 9 позиций/)
  await expect(page.getByRole('link', { name: /Скачать счёт/ })).toBeVisible()
  await expect(page.locator('.pending')).toHaveCount(1)
})

test('доступ к реквизитам с клавиатуры и возврат фокуса', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Реквизиты', exact: true })
  await button.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('0000000000')
  await expect(dialog).toContainText('buyer@example.com')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(button).toBeFocused()
  await page.getByRole('button', { name: 'ООО Учебный покупатель' }).click()
  await expect(dialog).toBeVisible()
})

test('без горизонтальной прокрутки и обрезанных названий', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 580, 720, 768, 861, 901, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const layout = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      request: document.querySelector('tbody th')!.clientWidth,
      list: document.querySelector('table')!.clientWidth,
      overflow: [...document.querySelectorAll('h1,h2,.steps,td,tbody th,button,a')].filter(el =>
        el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.textContent),
    }))
    expect(layout.width).toBeLessThanOrEqual(width)
    expect(layout.overflow, 'width ' + width).toEqual([])
    if (width <= 860) expect(layout.request).toBe(layout.list)
  }
})
