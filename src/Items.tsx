import { useState } from 'react'
import { Clock } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { eta, money, positions, type Filter, type Line, type Snapshot } from './order'

function ProductRow({ line, received, delivery }: { line: Line; received: boolean; delivery: Snapshot['delivery'] }) {
  const { clientName, quantity, unit, offer } = line
  return (
    <tr>
      <th scope="row">
        <span className="mobile-label">Ваша заявка</span>
        {clientName}
      </th>
      <td className="supplier">
        {offer ? <>
          <span className="mobile-label">Предложение поставщика</span>
          {offer.name}
          <small>{offer.sku}</small>
        </> : <span className="pending">
          <Clock size={19} aria-hidden />{received ? 'Ожидает подбора' : 'Подбираем товар'}
        </span>}
      </td>
      <td className="qty"><span className="mobile-label">Количество</span>{quantity} {unit}</td>
      <td className="price"><span className="mobile-label">Цена</span>{offer ? money(offer.price) : '—'}</td>
      <td className="line-total"><span className="mobile-label">Сумма</span>{offer ? money(offer.amount) : '—'}</td>
      <td className="shipping">
        <span className="mobile-label">{delivery ? 'Доставка' : 'Отгрузка после оплаты'}</span>
        {delivery ? (delivery.status === 'delivered' ? 'Доставлено' : 'В пути') : offer?.shipping ? <span title={offer.shipping}>{eta(offer.shipping)}</span> : '—'}
      </td>
    </tr>
  )
}

export function Items({ view }: { view: Snapshot }) {
  const [filter, setFilter] = useState<Filter>('all')
  const rows = filter === 'all' ? view.lines : view[filter]
  const received = view.scenario === 'received'
  const filters = [
    { id: 'all', label: 'Все' },
    { id: 'matched', label: (view.invoice ? 'В счёте ' : 'Подобрано ') + view.matched.length },
    { id: 'pending', label: 'В подборе ' + view.pending.length },
  ] as const
  return (
    <section className="items" aria-labelledby="items-title">
      <div className="items-head">
        <h2 id="items-title">Состав заявки <span>{view.lines.length}</span></h2>
        {!received && view.pending.length > 0 && <div className="filters" role="group" aria-label="Фильтр позиций">
          {filters.map(({ id, label }) => (
            <button type="button" key={id} onClick={() => setFilter(id)}
              aria-pressed={id === filter} aria-controls="products">
              {filter === id && <motion.span className="selection" layoutId="filter" />}
              <span>{label}</span>
            </button>
          ))}
        </div>}
      </div>
      <span className="sr-only" role="status">Показано позиций {rows.length} из {view.lines.length}</span>
      <table id="products" aria-labelledby="items-title">
        <thead>
          <tr>
            <th scope="col">Ваша заявка</th>
            <th scope="col" className="supplier">Предложение поставщика</th>
            <th scope="col" className="qty">Кол-во</th>
            <th scope="col" className="price">Цена</th>
            <th scope="col" className="line-total">Сумма</th>
            <th scope="col" className="shipping">{view.delivery ? 'Доставка' : 'Отгрузка после оплаты'}</th>
          </tr>
        </thead>
        <motion.tbody key={filter} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.14 }}>
          {rows.map(line => <ProductRow key={line.id} line={line} received={received} delivery={view.delivery} />)}
        </motion.tbody>
      </table>
      {view.matched.length > 0 && filter !== 'pending' &&
        <div className="subtotal">
          <span>{view.invoice?.payment === 'paid' ? 'Оплачено' : 'Итого'} за {positions(view.matched.length)}</span>
          <strong>{money(view.total)}</strong>
        </div>}
    </section>
  )
}
