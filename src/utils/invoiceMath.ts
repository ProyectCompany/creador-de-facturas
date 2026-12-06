import { CURRENCIES } from '../data/trades'
import type { CurrencyCode, InvoiceDocument, InvoiceLineItem } from '../types/invoice'

export function calculateLineSubtotal(item: InvoiceLineItem): number {
  const gross = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)
  const discount = Math.min(100, Math.max(0, Number(item.discountPercent) || 0))
  return gross * (1 - discount / 100)
}

export interface InvoiceTotals {
  subtotalLines: number
  globalDiscountAmount: number
  netTaxable: number
  taxAmount: number
  grandTotal: number
}

export function calculateInvoiceTotals(invoice: InvoiceDocument): InvoiceTotals {
  const subtotalLines = invoice.items.reduce(
    (acc, item) => acc + calculateLineSubtotal(item),
    0
  )
  const globalDiscountPercent = Math.min(
    100,
    Math.max(0, Number(invoice.globalDiscountPercent) || 0)
  )
  const globalDiscountAmount = subtotalLines * (globalDiscountPercent / 100)
  const netTaxable = Math.max(0, subtotalLines - globalDiscountAmount)
  const taxRate = Math.max(0, Number(invoice.taxRate) || 0)
  const taxAmount = netTaxable * (taxRate / 100)
  const grandTotal = netTaxable + taxAmount

  return {
    subtotalLines,
    globalDiscountAmount,
    netTaxable,
    taxAmount,
    grandTotal,
  }
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.ARS
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0)
  return `${cfg.symbol} ${formatted}`
}

export function formatDateES(isoDate: string): string {
  if (!isoDate) return '—'
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  return `${parts[2]}/${parts[1]}/${parts[0]}`
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function getTodayISO(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDaysISO(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00`)
  date.setDate(date.getDate() + days)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
