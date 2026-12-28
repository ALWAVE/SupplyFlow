import { Download } from './Download'
import { motion } from 'motion/react'
import { CheckCircle, Circle, RadioButton, DotOutline } from '@phosphor-icons/react'
import { money, positions, type Snapshot } from './order'

function Progress({ active }: { active: number }) {
  return (
    <ol className="steps" aria-label="Этапы обработки">
      {['Получена', 'Подбор товаров', 'Подбор завершён'].map((step, index) => {
        const Icon = index < active || active === 2 ? CheckCircle : index === active ? RadioButton : Circle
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
  const { invoice, matched, total } = view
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
      <Download invoice={invoice} />
    </>
  )
}

export function Summary({ view }: { view: Snapshot }) {
  const received = view.scenario === 'received'
  const { complete, pending, matched, lines, extra } = view
  const paid = view.invoice?.payment === 'paid'
  const title = paid ? 'Все позиции оплачены' : received ? 'Заявка получена' : complete ? 'Все товары подобраны'
    : 'Подобрано ' + matched.length + ' из ' + positions(lines.length)
  return (
    <section className="summary" aria-label="Обработка заявки">
      <div className="progress">
        <Progress active={received ? 0 : complete ? 2 : 1} />
        <div className="summary-copy" aria-live="polite" aria-atomic="true">
          <motion.div key={view.scenario} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            <h2>{title}</h2>
            {received ? <p>Проверяем список товаров. Затем начнём подбор. От вас пока ничего не требуется.</p>
              : complete ? <p>
                {paid ? 'Поставщик получил оплату по полному счёту и готовит товары к отгрузке.'
                  : 'Новый счёт заменяет предыдущий за ' + positions(matched.length - 1) + '. Проверьте сумму.'}
                {extra && <> <br />В демо к счёту добавили тройники ({extra.quantity} {extra.unit}) на {money(extra.offer.amount)}.</>}
              </p>
              : pending.length === 1 ? <p>В счёт вошли только подобранные товары. <br />Ещё подбираем {pending[0].clientName.replace(/^./u, letter => letter.toLowerCase())}. Итог заявки может измениться. Пока ничего делать не нужно.</p>
              : <p>Осталось подобрать {positions(pending.length)}. Можно сверить уже подобранные товары.</p>}
          </motion.div>
        </div>
      </div>
      <div className="invoice">
        <motion.div key={view.scenario} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Invoice view={view} />
        </motion.div>
      </div>
    </section>
  )
}
