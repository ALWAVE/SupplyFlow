import { useRef, useState } from 'react'
import * as Menu from '@radix-ui/react-dropdown-menu'
import * as Dialog from '@radix-ui/react-dialog'
import { CaretLeft, CaretRight, Buildings, CaretDown, Check, Copy, FileText, X } from '@phosphor-icons/react'
import { order, scenarioIds, scenarioLabel, snapshot, type Scenario } from './order'

const scenarios = scenarioIds.map(id => {
  const [name, detail] = scenarioLabel(snapshot(id))
  return { id, name, detail }
})

type HeaderProps = { scenario: Scenario; onSelect: (value: Scenario) => void }

function ScenarioMenu({ scenario, onSelect }: HeaderProps) {
  const index = scenarioIds.indexOf(scenario)
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="demo-trigger control" aria-label={`Демо-режим, сценарий ${index + 1} из ${scenarios.length}`}>
        <span>Демо<span className="long-label">-режим</span></span>
        <span className="demo-count">{index + 1}/{scenarios.length}</span>
        <CaretDown size={16} weight="bold" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="scenario-menu" align="end" sideOffset={9} collisionPadding={14}>
          <Menu.Label>Сценарии демонстрации</Menu.Label>
          <Menu.RadioGroup value={scenario} onValueChange={value => onSelect(value as Scenario)}>
            {scenarios.map(({ id, name, detail }) => (
              <Menu.RadioItem key={id} value={id} className="scenario-item">
                <span>{name}<small>{detail}</small></span>
                <Menu.ItemIndicator><Check size={19} weight="bold" /></Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
          <div className="demo-nav">
            <Menu.Item disabled={index === 0} onSelect={() => onSelect(scenarioIds[index - 1])}>
              <CaretLeft aria-hidden />Назад
            </Menu.Item>
            <Menu.Item disabled={index === scenarios.length - 1} onSelect={() => onSelect(scenarioIds[index + 1])}>
              Далее<CaretRight aria-hidden />
            </Menu.Item>
          </div>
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
          <a className="brand" href="./" title="Вернуться к исходной заявке">
            <img src="./mark.webp" alt="" />SupplyFlow
          </a>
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
