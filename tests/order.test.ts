import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { describe, expect, it } from 'vitest'
import { eta, historyFor, money, order, scenarioIds, snapshot, stages } from '../src/order'

describe('Заявка 853933', () => {
  it('сверяет каждое поле товарных позиций с независимым CSV', () => {
    const rows = parse(readFileSync('tests/positions.csv'), { columns: true, bom: true })
    expect(rows).toEqual(order.items.map(item => Object.fromEntries(
      Object.entries(item).map(([field, value]) => [field, String(value ?? '')])
    )))
  })

  it('считает все строки в копейках и сверяет итог с документом', () => {
    const view = snapshot('invoice')
    expect(view.lines).toHaveLength(10)
    expect(view.matched).toHaveLength(9)
    expect(view.pending).toEqual([{
      id: 10, clientName: 'Тройник DN160/110 45°', quantity: 4, unit: 'шт.', offer: null,
    }])
    expect(view.lines.map(row => row.offer?.amount ?? null)).toEqual(order.items.map(item => item.lineTotalKopecks))
    expect(view.total).toBe(13_178_600)
    expect(view.total).toBe(order.totalKopecks)
    expect(view.matched.length).toBe(order.processedCount)
    expect(view.lines.length).toBe(order.totalCount)
    expect(view.invoice).toMatchObject({ number: 'DEMO-853933', payment: 'unpaid', isTraining: true })
  })

  it('ранние этапы не показывают будущие предложения или PDF', () => {
    const start = snapshot('received')
    const partial = snapshot('matching')
    expect(start.pending).toHaveLength(10)
    expect(partial.matched).toHaveLength(7)
    expect(partial.pending).toHaveLength(3)
    expect(partial.total).toBe(6_584_400)
    expect(start.invoice).toBeNull()
    expect(partial.invoice).toBeNull()
    expect(snapshot('invoice').matched).toHaveLength(9)
  })

  it('сохраняет копейки, единицы и оба срока отгрузки', () => {
    expect(money(13_178_600).replace(/\s/g, ' ')).toBe('131 786 ₽')
    expect(money(105).replace(/\s/g, ' ')).toBe('1,05 ₽')
    expect(eta('2-3 рабочих дня после оплаты')).toBe('2–3 раб. дня')
    expect(eta('5-7 рабочих дней после оплаты')).toBe('5–7 раб. дней')
  })
})

it('итоговый счёт привязан к полному предложению и не меняет исходные данные', () => {
  const full = snapshot('complete')
  const paid = snapshot('paid')
  expect(full.pending).toHaveLength(0)
  expect(full.total).toBe(13_770_600)
  expect(full.invoice).toMatchObject({ number: 'DEMO-853933-02', payment: 'unpaid' })
  expect(paid.invoice).toEqual({ ...full.invoice, payment: 'paid' })
  expect(paid.lines).toEqual(full.lines)
  expect(paid.total).toBe(full.total)
  expect(snapshot('invoice').lines.at(-1)?.offer).toBeNull()
  expect(snapshot('invoice').invoice?.payment).toBe('unpaid')
})

it('семь демосценариев показывают четыре этапа и только свершившиеся события', () => {
  const views = scenarioIds.map(snapshot)
  expect(views.map(view => view.stage)).toEqual([...stages, 'complete', 'complete', 'complete'])
  const histories = views.map(historyFor)
  expect(histories.map(events => events.length)).toEqual([1, 2, 3, 5, 6, 7, 8])
  histories.slice(1).forEach((events, index) => {
    expect(events.slice(-histories[index].length)).toEqual(histories[index])
  })
  expect(views[3].total - views[2].total).toBe(views[3].extra?.offer.amount)
})
