import * as Dialog from '@radix-ui/react-dialog'
import { ClockCounterClockwise, X } from '@phosphor-icons/react'
import { historyFor, order, type Snapshot } from './order'

export function History({ view }: { view: Snapshot }) {
  const events = historyFor(view)
  return (
    <Dialog.Root>
      <Dialog.Trigger className="history-link control">
        <ClockCounterClockwise size={19} aria-hidden />История заявки
        <span className="event-count" aria-hidden>{events.length}</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="details history" data-delivery={view.delivery?.status}>
          <Dialog.Title>История заявки</Dialog.Title>
          <Dialog.Description>№ {order.number} · Учебные события</Dialog.Description>
          <Dialog.Close className="close control" aria-label="Закрыть историю"><X size={21} /></Dialog.Close>
          <ol>
            {events.map(event => (
              <li key={event.title}>
                <strong>{event.title}</strong>
                <p>{event.detail}</p>
              </li>
            ))}
          </ol>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
