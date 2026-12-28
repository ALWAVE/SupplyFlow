import data from './data/order.json'

import completion from './data/completion.json'

export const order = data
export const scenarioIds = ['received', 'matching', 'invoice', 'complete', 'paid', 'shipped', 'delivered'] as const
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
// Сценарии полного предложения используют отдельный набор учебных данных.
export function snapshot(scenario: Scenario) {
  const delivery = scenario === 'shipped' || scenario === 'delivered'
    ? { status: scenario, window: completion.deliveryWindow,
        receivedAt: scenario === 'delivered' ? completion.receivedAt : null } as const : null
  const paid = scenario === 'paid' || scenario === 'shipped' || scenario === 'delivered'
  const stage = paid ? 'complete' : scenario
  const complete = stage === 'complete'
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
    ? { ...completion.invoice, payment: paid ? 'paid' : 'unpaid' }
    : scenario === 'invoice' ? { ...data.invoice, payment: data.paymentStatus } : null
  const extra = complete ? matched.find(line => line.id === completion.itemId) : undefined
  return { scenario, stage, lines, pending, matched, total, invoice, complete, extra, delivery }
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

export const stages = ['received', 'matching', 'invoice', 'complete'] as const
const labels = {
  received: 'Заявка получена',
  matching: 'Подбор товаров',
  invoice: 'Частичное предложение',
  complete: 'Предложение готово',
  paid: 'Оплата подтверждена',
  shipped: 'Товары отгружены',
  delivered: 'Заказ получен',
}

export function scenarioLabel(view: Snapshot) {
  if (view.delivery) return [labels[view.scenario], view.delivery.status === 'shipped'
    ? view.delivery.window : 'Доставлены все ' + positions(view.lines.length)]
  const count = view.matched.length + ' из ' + view.lines.length
  return [labels[view.scenario], count + (view.matched.length ? ' · ' + money(view.total) : ' · Проверяем заявку')]
}

// События демо упорядочены по сценарию. В исходных данных нет времени операций.
export function historyFor(view: Snapshot) {
  const events = [
    { title: labels.received, detail: 'В заявке ' + positions(view.lines.length) },
  ]
  if (view.stage !== 'received') {
    const start = snapshot('matching')
    events.push({ title: 'Начали подбор', detail: 'Подобрали первые ' + positions(start.matched.length) })
  }
  if (view.stage === 'invoice' || view.complete) {
    const first = snapshot('invoice')
    events.push({ title: 'Выставили счёт за ' + positions(first.matched.length),
      detail: '№ ' + first.invoice?.number + ' · ' + money(first.total) })
  }
  if (view.extra && view.invoice) {
    events.push({ title: 'Добавили тройники', detail: view.extra.quantity + ' ' + view.extra.unit + ' · +' + money(view.extra.offer.amount) })
    events.push({ title: 'Заменили счёт на полный', detail: '№ ' + view.invoice.number + ' · ' + money(view.total) })
    if (view.invoice.payment === 'paid') {
      events.push({ title: labels.paid, detail: money(view.total) + ' · № ' + view.invoice.number })
    }
  }
  if (view.delivery) {
    events.push({ title: labels.shipped, detail: 'Передали перевозчику все ' + positions(view.lines.length) })
    if (view.delivery.status === 'delivered') {
      events.push({ title: labels.delivered, detail: 'Курьер передал все ' + positions(view.lines.length) + ' ' + view.delivery.receivedAt })
    }
  }
  return events.reverse()
}
