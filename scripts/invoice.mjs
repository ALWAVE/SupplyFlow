import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const json = name => JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'))
const { items, payer, number } = json('order')
const extra = json('completion')
const rows = items.map(item => item.id === extra.itemId ? { ...item, ...extra } : item)
const money = n => (n / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2 })
const total = rows.reduce((sum, row) => sum + row.quantity * row.unitPriceKopecks, 0)
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8">
  <title>Учебный счёт ${extra.invoice.number}</title>
  <style>
    body{margin:0;color:#171423;font:14px/1.45 Arial,sans-serif}
    header,footer{display:flex;align-items:center;justify-content:space-between}
    header{border-bottom:2px solid #6f38d9;padding-bottom:15px;color:#6931cb}
    header strong{font-size:21px;letter-spacing:-.7px}
    h1{font-size:26px;margin:25px 0 10px;letter-spacing:-.8px}
    aside{padding:10px 14px;background:#f2effe;color:#5027a3;font-weight:bold}
    section{margin:20px 0;line-height:1.6}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th,td{padding:10px 6px;border-bottom:1px solid #dedde7;text-align:right;white-space:nowrap}
    th{background:#f6f5fa;color:#535169}
    th:nth-child(2),td:nth-child(2){text-align:left;white-space:normal;width:51%}
    footer{font-size:20px;margin-top:20px}p{font-size:13px;color:#56566d}
  </style>
  <header><strong>SupplyFlow</strong> Заявка № ${number}</header>
  <h1>Учебный счёт № ${extra.invoice.number}</h1>
  <aside>Демонстрационные данные. Не предназначен для оплаты.</aside>
  <section>Поставщик — ООО Учебный поставщик<br>
  Плательщик — ${escape(payer.name)}<br>
  ИНН ${payer.inn} &nbsp; КПП ${payer.kpp}<br>${escape(payer.address)} · ${escape(payer.email)}</section>
  <table><thead><tr><th>№</th><th>Товар поставщика</th><th>Кол-во</th><th>Цена, ₽</th><th>Сумма, ₽</th></tr></thead>
  <tbody>${rows.map(r => `<tr><td>${r.id}</td><td>${escape(r.supplierName)}</td>
    <td>${r.quantity} ${r.unit}</td><td>${money(r.unitPriceKopecks)}</td>
    <td>${money(r.quantity * r.unitPriceKopecks)}</td></tr>`).join('')}</tbody></table>
  <footer>Итого за ${rows.length} позиций <strong>${money(total)} ₽</strong></footer>
  <p>НДС отдельно не начисляется. Предложение по позиции № ${extra.itemId} вымышленное.<br>
  Этот документ заменяет частичный счёт в демонстрации завершённого подбора.</p></html>`)
  await page.pdf({ path: 'public/materials/' + extra.invoice.filename, format: 'A4',
    printBackground: true, margin: { top: '14mm', right: '14mm', bottom: '14mm', left: '14mm' } })
} finally {
  await browser.close()
}
