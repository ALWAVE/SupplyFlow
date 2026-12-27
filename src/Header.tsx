import { useRef, useState } from 'react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import * as Dialog from '@radix-ui/react-dialog'
import { Buildings, CaretDown, Check, Copy, FileText, X } from '@phosphor-icons/react'
import { order, type Scenario } from './order'

const scenarios = [
  { id: 'received', name: 'Заявка получена', detail: 'Проверяем список товаров' },
  { id: 'matching', name: 'Подбор товаров', detail: 'Подобрано 7 из 10, счёт готовится' },
  { id: 'invoice', name: 'Счёт за 9 позиций', detail: 'Одна позиция ещё в подборе' },
] as const

type HeaderProps = { scenario: Scenario; onSelect: (value: Scenario) => void }

function ScenarioMenu({ scenario, onSelect }: HeaderProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="demo-trigger control" aria-label="Сценарий демо">
        <span><span className="long-label">Сценарий </span>демо</span>
        <CaretDown size={16} weight="bold" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="scenario-menu" align="end" sideOffset={9} collisionPadding={14}>
          <Menu.Label>Сценарий демо</Menu.Label>
          <Menu.RadioGroup value={scenario} onValueChange={value => onSelect(value as Scenario)}>
            {scenarios.map(({ id, name, detail }) => (
              <Menu.RadioItem key={id} value={id} className="scenario-item">
                <span>{name}<small>{detail}</small></span>
                <Menu.ItemIndicator><Check size={19} weight="bold" /></Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}

const { name, inn, kpp, address, email } = order.payer
const fields = [
  ['Покупатель и плательщик', name], ['ИНН', inn], ['КПП', kpp],
  ['Адрес', address], ['Электронная почта', email],
]
const allDetails = fields.map(([label, value]) => label + ': ' + value).join('\n')

function PayerInfo({ returnFocus }: { returnFocus: () => void }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle')
  async function copy() {
    try {
      await navigator.clipboard.writeText(allDetails)
      setCopyState('copied')
    } catch {
      setCopyState('manual')
    }
  }
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="overlay" />
      <Dialog.Content className="details" onCloseAutoFocus={event => {
        event.preventDefault()
        setCopyState('idle')
        returnFocus()
      }}>
        <Dialog.Title>Реквизиты</Dialog.Title>
        <Dialog.Close className="close control" aria-label="Закрыть реквизиты"><X size={21} /></Dialog.Close>
        <Dialog.Description>Учебные данные для заявки № {order.number}</Dialog.Description>
        <dl>{fields.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}</dl>
        <button className="copy control" onClick={copy} aria-live="polite">
          {copyState === 'copied' ? <><Check />Реквизиты скопированы</> : <><Copy />Скопировать реквизиты</>}
        </button>
        {copyState === 'manual' && <p role="status">Браузер запретил копирование. Выделите текст реквизитов вручную.</p>}
      </Dialog.Content>
    </Dialog.Portal>
  )
}

export function Header(props: HeaderProps) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)
  function show(button: HTMLButtonElement) {
    opener.current = button
    setOpen(true)
  }
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="brand"><img src="./mark.webp" alt="" />SupplyFlow</div>
          <span className="cabinet">Кабинет покупателя</span>
          <ScenarioMenu {...props} />
          <button className="company control" aria-haspopup="dialog" aria-expanded={open}
            onClick={e => show(e.currentTarget)} aria-label={name}>
            <Buildings size={25} aria-hidden />
            <span>{name}</span><CaretDown size={15} weight="bold" aria-hidden />
          </button>
        </div>
      </header>
      <div className="container heading">
        <h1>Заявка № {order.number}</h1>
        <button className="requisites control" aria-haspopup="dialog" aria-expanded={open}
          onClick={e => show(e.currentTarget)}>
          <FileText size={23} aria-hidden />Реквизиты
        </button>
      </div>
      <PayerInfo returnFocus={() => opener.current?.focus()} />
    </Dialog.Root>
  )
}
