import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Заявка № 853933' })).toBeVisible()
})

test('состав заявки, фильтры и исходный PDF без смены оплаты', async ({ page }) => {
  const rows = page.locator('tbody tr')
  await expect(page.locator('.invoice-number')).toHaveText('№ DEMO-853933')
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
  await page.getByRole('button', { name: 'В счёте 9' }).click()
  await expect(rows).toHaveCount(9)
  await page.getByRole('button', { name: 'Все', exact: true }).click()
  await expect(rows).toHaveCount(10)

  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: /Скачать счёт/ }).click()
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
    await expect(page.getByRole('menu')).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'В подборе 1' }).click()
  await choose(/Заявка получена/)
  await expect(page.locator('tbody tr')).toHaveCount(10)
  await expect(page.getByRole('main')).not.toContainText('₽')
  await expect(page.getByRole('button', { name: /Скачать счёт/ })).toHaveCount(0)
  await choose(/Подбор товаров/)
  await expect(page.locator('.amount')).toHaveText('65 844 ₽')
  await expect(page.getByRole('button', { name: /Скачать счёт/ })).toHaveCount(0)
  await expect(page.locator('.pending')).toHaveCount(3)
  await choose(/Счёт за 9 позиций/)
  await expect(page.getByRole('button', { name: /Скачать счёт/ })).toBeVisible()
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
  for (const width of [320, 360, 390, 580, 720, 721, 768, 860, 861, 900, 901, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await page.waitForFunction(target => window.innerWidth === target, width)
    await page.evaluate(() => new Promise<void>(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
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

test('полный счёт остаётся тем же после подтверждения оплаты', async ({ page }) => {
  for (const [title, status] of [['Подбор завершён', 'Не оплачен'], ['Оплата подтверждена', 'Оплачен']]) {
    await page.getByRole('button', { name: 'Сценарий демо' }).click()
    await page.getByRole('menuitemradio', { name: new RegExp(title) }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.locator('.steps [aria-current]')).toHaveText('Подбор завершён')
    await expect(page.locator('.amount')).toHaveText('137 706 ₽')
    await expect(page.locator('.pending')).toHaveCount(0)
    await expect(page.locator('tbody tr').last()).toContainText('5 920 ₽')
    await expect(page.locator('.filters')).toHaveCount(0)
    const event = page.waitForEvent('download')
    await page.getByRole('button', { name: /Скачать счёт/ }).click()
    const file = await event
    expect(file.suggestedFilename()).toBe('invoice-complete.pdf')
    expect(readFileSync(await file.path()).equals(readFileSync('public/materials/invoice-complete.pdf'))).toBe(true)
    await expect(page.locator('.payment')).toHaveText(status)
    await expect(page.locator('.invoice-number')).toHaveText('№ DEMO-853933-02')
    await expect(page.locator('.summary-copy')).toContainText('5 920 ₽')
    if (status === 'Оплачен') await expect(page.locator('.subtotal')).toContainText('Оплачено за 10 позиций')
  }
  await page.reload()
  await expect(page.locator('.amount')).toHaveText('131 786 ₽')
  await expect(page.locator('.payment')).toHaveText('Не оплачен')
})

test('ошибки сети, 404, HTML вместо файла и успешный повтор', async ({ page }) => {
  const button = page.locator('.download')
  const url = '**/materials/invoice-demo.pdf'
  for (const kind of ['network', '404', 'html']) {
    await page.route(url, route => kind === 'network' ? route.abort() :
      route.fulfill({ status: kind === '404' ? 404 : 200, body: '<html>Ошибка</html>' }))
    await button.click()
    await expect(page.locator('#download-hint')).toContainText('Не удалось')
    await expect(button).toContainText('Повторить')
    await page.unroute(url)
  }
  const event = page.waitForEvent('download')
  await button.click()
  expect((await event).suggestedFilename()).toBe('invoice-demo.pdf')
  await expect(button).toContainText('Скачать счёт')
})

test('повторное нажатие и смена сценария при медленной загрузке', async ({ page }) => {
  let count = 0
  let release!: () => void
  const pause = new Promise<void>(resolve => { release = resolve })
  await page.route('**/materials/invoice-demo.pdf', async route => {
    count++
    await pause
    await route.continue()
  })
  const button = page.locator('.download')
  await button.click()
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await button.dispatchEvent('click')
  await expect.poll(() => count).toBe(1)
  await page.getByRole('button', { name: 'Сценарий демо' }).click()
  const abort = page.waitForEvent('requestfailed', r => r.url().endsWith('invoice-demo.pdf'))
  await page.getByRole('menuitemradio', { name: /Заявка получена/ }).click()
  release()
  await abort
  await expect(button).toHaveCount(0)
  expect(count).toBe(1)
})

test('все этапы на узких экранах и границах адаптивной сетки', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const name of [/Заявка получена/, /Подбор товаров/, /Счёт за 9/, /Подбор завершён/, /Оплата подтверждена/]) {
    await page.getByRole('button', { name: 'Сценарий демо' }).click()
    await page.getByRole('menuitemradio', { name }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
    for (const width of [320, 375, 640, 720, 721, 860, 861, 900, 901]) {
      await page.setViewportSize({ width, height: 720 })
      await expect.poll(() => page.evaluate(() => {
        const elements = document.querySelectorAll('body,.summary,.steps,.invoice,.progress,.heading,.items')
        return [...elements].filter(item => item.scrollWidth > item.clientWidth + 1)
          .map(item => [item.className, item.scrollWidth, item.clientWidth])
      }), { message: name + ' ' + width, timeout: 2000 }).toEqual([])
    }
  }
})
