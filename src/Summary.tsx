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
      <div className="invoice-title">
        <h3>Счёт за {positions(matched.length)}</h3>
        <span className="payment" data-payment={invoice.payment}><DotOutline weight="fill" aria-hidden />
          {invoice.payment === 'unpaid' ? 'Не оплачен' : invoice.payment === 'paid' ? 'Оплачен' : 'Уточняем оплату'}
        </span>
      </div>
      <strong className="amount">{money(total)}</strong>
      <Download invoice={invoice} />
    </>
  )
}

export function Summary({ view }: { view: Snapshot }) {
  const received = view.scenario === 'received'
  const { complete, pending, matched, lines } = view
  const title = received ? 'Заявка получена' : complete ? 'Все товары подобраны'
    : 'Подобрано ' + matched.length + ' из ' + positions(lines.length)
  const next = view.invoice?.payment === 'paid' ? 'Оплата подтверждена. Далее — отгрузка.'
    : 'Проверьте товары и полный счёт.'
  return (
    <section className="summary" aria-label="Обработка заявки">
      <div className="progress">
        <Progress active={received ? 0 : complete ? 2 : 1} />
        {view.invoice && <motion.img className="fitting" src="./fitting.webp" width="800" height="533" alt=""
          initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.23 }} />}
        <div className="summary-copy" aria-live="polite" aria-atomic="true">
          <motion.div key={view.scenario} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            <h2>{title}</h2>
            {received ? <p>Проверяем список товаров. Затем начнём подбор. От вас пока ничего не требуется.</p>
              : complete ? <p><strong>Демо</strong> · {matched.length} из {lines.length}. {next} <br />Последняя позиция — учебный пример.</p>
              : pending.length === 1 ? <p>Ищем {pending[0].clientName.replace(/^./u, letter => letter.toLowerCase())}. В счёт пока не входит. <br />Итог может измениться. Действий не требуется.</p>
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
