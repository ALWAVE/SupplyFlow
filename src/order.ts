import data from './data/order.json'

import completion from './data/completion.json'

export const order = data
export const scenarioIds = ['received', 'matching', 'invoice', 'complete', 'paid'] as const
export type Scenario = typeof scenarioIds[number]
export type Filter = 'all' | 'matched' | 'pending'

type Item = (typeof data.items)[number]
type Offer = {
  name: string
  sku: string
  price: number
  amount: number
  shipping: string | null
}

export type Line = Pick<Item, 'id' | 'clientName' | 'unit' | 'quantity'> & {
  offer: Offer | null
}

// В ранних сценариях скрываем ещё не подобранные товары вместе с их ценами.
// Два финальных сценария используют отдельный набор учебных данных.
export function snapshot(scenario: Scenario) {
  const complete = scenario === 'complete' || scenario === 'paid'
  const limit = scenario === 'received' ? 0 : scenario === 'matching' ? 7 : data.items.length
  const lines: Line[] = data.items.map((item, index) => {
    const { id, clientName, quantity, unit } = item
    const demo = complete && id === completion.itemId
    const { supplierName, supplierSku, unitPriceKopecks, shippingEta } = demo ? completion : item
    const hasOffer = index < limit && (demo || item.status === 'matched')
      && supplierName !== null && supplierSku !== null && unitPriceKopecks !== null
    return {
      id, clientName, quantity, unit,
      offer: hasOffer ? {
        name: supplierName, sku: supplierSku, price: unitPriceKopecks,
        amount: quantity * unitPriceKopecks, shipping: shippingEta,
      } : null,
    }
  })
  const matched = lines.filter((line): line is Line & { offer: Offer } => line.offer !== null)
  const pending = lines.filter(line => line.offer === null)
  const total = matched.reduce((sum, line) => sum + line.offer.amount, 0)
  const invoice = complete
    ? { ...completion.invoice, payment: scenario === 'paid' ? 'paid' : 'unpaid' }
    : scenario === 'invoice' ? { ...data.invoice, payment: data.paymentStatus } : null
  const extra = complete ? matched.find(line => line.id === completion.itemId) : undefined
  return { scenario, lines, pending, matched, total, invoice, complete, extra }
}

export type Snapshot = ReturnType<typeof snapshot>

const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: data.currency, minimumFractionDigits: 0, maximumFractionDigits: 2,
})

export const money = (kopecks: number) => rubles.format(kopecks / 100)

export function eta(value: string) {
  return value.replace(/(\d+)-(\d+)/, '$1–$2')
    .replace(/рабочих (дня|дней) после оплаты/, 'раб. $1')
}

const plural = new Intl.PluralRules('ru')
export function positions(n: number) {
  const form = plural.select(n)
  return n + ' ' + (form === 'one' ? 'позицию' : form === 'few' ? 'позиции' : 'позиций')
}

export function scenarioLabel(view: Snapshot) {
  const { matched, lines, pending, scenario } = view
  const progress = 'Подобрано ' + matched.length + ' из ' + lines.length
  switch (scenario) {
    case 'received': return ['Заявка получена', 'Проверяем список товаров']
    case 'matching': return ['Подбор товаров', progress + ', счёт готовится']
    case 'invoice': return ['Счёт за ' + positions(matched.length), 'В подборе ещё ' + pending.length]
    case 'complete': return ['Подбор завершён', 'Демо · Счёт за ' + positions(matched.length)]
    case 'paid': return ['Оплата подтверждена', 'Демо · Оплата полного счёта']
  }
}
