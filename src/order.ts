import data from './data/order.json'

export const order = data
export type Scenario = 'received' | 'matching' | 'invoice'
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
// Учебный PDF соответствует только последнему состоянию заявки.
export function snapshot(scenario: Scenario) {
  const limit = { received: 0, matching: 7, invoice: data.items.length }[scenario]
  const lines: Line[] = data.items.map((item, index) => {
    const { id, clientName, quantity, unit, supplierName, supplierSku, unitPriceKopecks } = item
    const hasOffer = index < limit && item.status === 'matched'
      && supplierName !== null && supplierSku !== null && unitPriceKopecks !== null
    return {
      id, clientName, quantity, unit,
      offer: hasOffer ? {
        name: supplierName, sku: supplierSku, price: unitPriceKopecks,
        amount: quantity * unitPriceKopecks, shipping: item.shippingEta,
      } : null,
    }
  })
  const matched = lines.filter((line): line is Line & { offer: Offer } => line.offer !== null)
  const pending = lines.filter(line => line.offer === null)
  const total = matched.reduce((sum, line) => sum + line.offer.amount, 0)
  return {
    scenario, lines, pending, matched, total,
    invoice: scenario === 'invoice' ? { ...data.invoice, payment: data.paymentStatus } : null,
  }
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
