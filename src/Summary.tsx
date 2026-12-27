import { useState } from 'react'
import { motion } from 'motion/react'
import { CheckCircle, Circle, RadioButton, DotOutline, DownloadSimple } from '@phosphor-icons/react'
import { money, type Snapshot } from './order'

function Progress({ received }: { received: boolean }) {
  const active = received ? 0 : 1
  return (
    <ol className="steps" aria-label="Этапы обработки">
      {['Получена', 'Подбор товаров', 'Подбор завершён'].map((step, index) => {
        const Icon = index < active ? CheckCircle : index === active ? RadioButton : Circle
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
  const [downloading, setDownloading] = useState(false)
  const { invoice, matched, total } = view
  if (!invoice) {
    return (
      <div className="no-invoice">
        <h3>{matched.length ? 'Предварительная сумма' : 'Счёт пока не выставлен'}</h3>
        {matched.length > 0 && <strong className="amount">{money(total)}</strong>}
        <p>{matched.length ? 'За ' + matched.length + ' позиций. Сумма изменится по мере подбора. Готовим счёт.'
          : 'Цены появятся, когда мы подберём товары. Тогда подготовим предложение и счёт.'}</p>
      </div>
    )
  }
  return (
    <>
      <div className="invoice-title">
        <h3>Счёт за {matched.length} позиций</h3>
        <span className="payment"><DotOutline weight="fill" aria-hidden />
          {invoice.payment === 'unpaid' ? 'Не оплачен' : invoice.payment === 'paid' ? 'Оплачен' : 'Уточняем оплату'}
        </span>
      </div>
      <strong className="amount">{money(total)}</strong>
      <a className="download control" download={invoice.filename} href={'.' + invoice.url}
        title={'Учебный счёт № ' + invoice.number} onClick={() => setDownloading(true)}>
        <motion.span className="download-icon" animate={downloading ? { y: [0, 3, -1, 0] } : { y: 0 }}
          onAnimationComplete={() => setDownloading(false)}>
          <DownloadSimple size={23} weight="bold" aria-hidden />
        </motion.span>
        Скачать счёт <span>PDF</span>
      </a>
      <p>Учебный счёт. Оплачивать не нужно.</p>
    </>
  )
}

export function Summary({ view }: { view: Snapshot }) {
  const received = view.scenario === 'received'
  const current = view.scenario === 'invoice'
  const title = received ? 'Заявка получена' : 'Подобрано ' + view.matched.length + ' из ' + view.lines.length + ' позиций'
  return (
    <section className="summary" aria-label="Обработка заявки">
      <div className="progress">
        <Progress received={received} />
        {current && <img className="fitting" src="./fitting.webp" width="800" height="533" alt="" />}
        <div className="summary-copy" aria-live="polite" aria-atomic="true">
          <motion.div key={view.scenario} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            <h2>{title}</h2>
            {received ? <p>Проверяем список из {view.lines.length} позиций. Затем начнём подбор товаров. От вас пока ничего не требуется.</p>
              : current ? <p>Ищем тройник DN160/110 45°. Он пока не входит в счёт.<br />Итог может измениться. Действий не требуется.</p>
              : <p>Уточняем цены и сроки отгрузки ещё по трём позициям. Можно сверить уже подобранные товары.</p>}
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
