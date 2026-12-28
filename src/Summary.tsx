import { History } from './History'
import { Download } from './Download'
import { motion } from 'motion/react'
import { Truck, CheckCircle, Circle, RadioButton, DotOutline } from '@phosphor-icons/react'
import { money, positions, stages, type Snapshot } from './order'

function Progress({ active }: { active: number }) {
  return (
    <ol className="steps" aria-label="Этапы обработки">
      {['Получена', 'Подбор', 'Часть готова', 'Готово'].map((step, index) => {
        const Icon = index < active || active === stages.length - 1 ? CheckCircle : index === active ? RadioButton : Circle
        return (
          <li key={step} data-state={index < active ? 'done' : index === active ? 'current' : 'next'}
            aria-current={index === active ? 'step' : undefined}>
            <Icon weight={index > active ? 'regular' : 'fill'} aria-hidden />
            <span>{step}</span>
          </li>
        )
      })}
    </ol>
  )
}

function Invoice({ view }: { view: Snapshot }) {
  const { invoice, matched, total, extra } = view
  if (!invoice) {
    return (
      <div className="no-invoice">
        <h3>{matched.length ? 'Предварительная сумма' : 'Счёт пока не выставлен'}</h3>
        {matched.length > 0 && <strong className="amount">{money(total)}</strong>}
        <p>{matched.length ? 'За ' + positions(matched.length) + '. Сумма изменится по мере подбора. Готовим счёт.'
          : 'Цены появятся, когда мы подберём товары. Тогда подготовим предложение и счёт.'}</p>
      </div>
    )
  }
  return (
    <>
      <div>
        <div className="invoice-title">
          <h3>Счёт за {positions(matched.length)}</h3>
          <span className="payment" data-payment={invoice.payment}><DotOutline weight="fill" aria-hidden />
            {invoice.payment === 'unpaid' ? 'Не оплачен' : invoice.payment === 'paid' ? 'Оплачен' : 'Уточняем оплату'}
          </span>
        </div>
        <span className="invoice-number">№ {invoice.number}</span>
      </div>
      <strong className="amount">{money(total)}</strong>
      {extra && <dl className="breakdown" aria-label="Изменение суммы">
        <div><dt>Ранее за {positions(matched.length - 1)}</dt><dd>{money(total - extra.offer.amount)}</dd></div>
        <div><dt>Тройники, {extra.quantity} {extra.unit}</dt><dd>+{money(extra.offer.amount)}</dd></div>
      </dl>}
      <Download invoice={invoice} />
    </>
  )
}

function guidance(view: Snapshot) {
  if (view.delivery?.status === 'shipped') {
    return ['Товары отгружены', 'Передали перевозчику все ' + positions(view.lines.length) + '.',
      'Курьер приедет ' + view.delivery.window + '.']
  }
  if (view.delivery?.status === 'delivered') {
    return ['Заказ получен', 'Все ' + positions(view.lines.length) + ' доставлены. Счёт оплачен полностью.',
      'От вас больше ничего не требуется.']
  }
  const count = 'Подобрано ' + view.matched.length + ' из ' + positions(view.lines.length)
  switch (view.stage) {
    case 'received':
      return ['Заявка получена', 'Проверяем список товаров. Затем уточним цены и сроки отгрузки.', 'От вас пока ничего не требуется.']
    case 'matching':
      return [count, 'Уточняем цены и сроки ещё для ' + view.pending.length + ' позиций. Затем подготовим счёт.', 'Можно сверить подобранные товары.']
    case 'invoice':
      return [count, 'В счёт пока не входит ' + view.pending[0].clientName.replace(/^./u, letter => letter.toLowerCase()) +
        '. Когда подберём товар, итог заявки может измениться.', 'Можно скачать счёт или дождаться полного подбора.']
    case 'complete':
      return view.invoice?.payment === 'paid'
        ? ['Все позиции оплачены', 'Поставщик получил оплату по полному счёту и готовит товары к отгрузке.', 'Дождитесь отгрузки. Повторная оплата не нужна.']
        : ['Все товары подобраны', 'Добавили тройники. Новый счёт заменяет предыдущий за ' +
          positions(view.matched.length - 1) + '.', 'Сверьте итог и скачайте новый счёт.']
  }
}

export function Summary({ view }: { view: Snapshot }) {
  const [title, detail, action] = guidance(view)
  const DeliveryIcon = view.delivery?.status === 'delivered' ? CheckCircle : Truck
  return (
    <section className="summary" data-delivery={view.delivery?.status} aria-label="Обработка заявки">
      <div className="progress">
        <Progress active={stages.indexOf(view.stage)} />
        <div className="summary-copy" aria-live="polite" aria-atomic="true">
          <motion.div key={view.scenario} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            <h2>{view.delivery && <DeliveryIcon weight="fill" aria-hidden />}{title}</h2>
            <p>{detail}</p>
            <p className="next-action">{action}</p>
            {view.delivery?.status === 'shipped' && <small>Время доставки указано для примера.</small>}
            {view.delivery?.receivedAt && <small>Вручено {view.delivery.receivedAt} · Демо</small>}
          </motion.div>
        </div>
        <History view={view} />
      </div>
      <div className="invoice">
        <motion.div key={view.scenario} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Invoice view={view} />
        </motion.div>
      </div>
    </section>
  )
}
