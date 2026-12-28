import { useEffect, useRef, useState } from 'react'
import { ArrowClockwise, DownloadSimple, SpinnerGap } from '@phosphor-icons/react'
import type { Snapshot } from './order'

type Invoice = NonNullable<Snapshot['invoice']>

async function loadPdf(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const blob = await response.blob()
  const header = await blob.slice(0, 5).text()
  const tail = await blob.slice(-1024).text()
  if (header !== '%PDF-' || !tail.includes('%%EOF')) throw new Error('Invalid PDF')
  return blob
}

function save(blob: Blob, filename: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // Даём браузеру время забрать файл перед освобождением ссылки.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
}

export function Download({ invoice }: { invoice: Invoice }) {
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => {
    active.current?.abort()
    active.current = null
  }, [])

  async function download() {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    setState('loading')
    const timer = window.setTimeout(() => request.abort(), 15_000)
    try {
      const file = await loadPdf('.' + invoice.url, request.signal)
      if (request.signal.aborted) throw new Error('Cancelled')
      save(file, invoice.filename)
      setState('idle')
    } catch {
      if (active.current === request) setState('error')
    } finally {
      clearTimeout(timer)
      if (active.current === request) active.current = null
    }
  }

  const loading = state === 'loading'
  const error = state === 'error'
  const Icon = loading ? SpinnerGap : error ? ArrowClockwise : DownloadSimple
  return <>
    <button className="download control" onClick={download} aria-disabled={loading}
      title={'Учебный счёт № ' + invoice.number} aria-describedby="download-hint">
      <Icon className={loading ? 'spinning' : undefined} size={22} weight="bold" aria-hidden />
      {loading ? 'Загружаем' : error ? 'Повторить' : 'Скачать счёт'} <span>PDF</span>
    </button>
    <p id="download-hint" role="status" className={error ? 'file-error' : ''}>
      {error ? 'Не удалось загрузить счёт. Попробуйте ещё раз.'
        : loading ? 'Проверяем файл…'
        : invoice.payment === 'paid' ? 'Учебный счёт можно сохранить для архива.'
        : 'Учебный счёт. Оплачивать не нужно.'}
    </p>
  </>
}
