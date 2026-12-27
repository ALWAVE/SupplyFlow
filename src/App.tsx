import { useState } from 'react'
import { Header } from './Header'
import { Items } from './Items'
import { Summary } from './Summary'
import { snapshot, type Scenario } from './order'

export function App() {
  const [scenario, setScenario] = useState<Scenario>('invoice')
  const view = snapshot(scenario)

  return (
    <>
      <Header scenario={scenario} onSelect={setScenario} />
      <main className="container">
        <Summary view={view} />
        <Items key={scenario} view={view} />
      </main>
    </>
  )
}
