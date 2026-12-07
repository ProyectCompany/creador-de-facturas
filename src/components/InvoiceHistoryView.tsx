import {
  ArrowRightLeft,
  Copy,
  Download,
  FileEdit,
  Printer,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { TRADES } from '../data/trades'
import type { InvoiceDocument, InvoiceStatus, TradeId } from '../types/invoice'
import { calculateInvoiceTotals, formatDateES, formatMoney } from '../utils/invoiceMath'
import { TradeIcon } from './TradeIcon'

interface InvoiceHistoryViewProps {
  invoices: InvoiceDocument[]
  onEdit: (invoice: InvoiceDocument) => void
  onDuplicate: (invoice: InvoiceDocument) => void
  onConvertToInvoice: (invoice: InvoiceDocument) => void
  onPrintInvoice: (invoice: InvoiceDocument) => void
  onUpdateStatus: (id: string, status: InvoiceStatus) => void
  onDelete: (id: string) => void
  onImportBackup: (invoices: InvoiceDocument[]) => void
}

const STATUS_BADGE: Record<InvoiceStatus, { label: string; cls: string }> = {
  borrador: { label: 'Borrador', cls: 'bg-[#18181B] text-[#D4D4D8] border-[#3F3F46]' },
  emitida: { label: 'Emitida', cls: 'bg-[#172554] text-[#93C5FD] border-[#2563EB]/60' },
  pagada: { label: 'Pagada', cls: 'bg-[#052E16] text-[#4ADE80] border-[#22C55E]/60' },
  vencida: { label: 'Vencida', cls: 'bg-[#450A0A] text-[#FCA5A5] border-[#DC2626]/60' },
}

export function InvoiceHistoryView({
  invoices,
  onEdit,
  onDuplicate,
  onConvertToInvoice,
  onPrintInvoice,
  onUpdateStatus,
  onDelete,
  onImportBackup,
}: InvoiceHistoryViewProps) {
  const [query, setQuery] = useState('')
  const [filterTrade, setFilterTrade] = useState<TradeId | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<InvoiceStatus | 'all'>('all')

  const filtered = invoices.filter((inv) => {
    if (filterTrade !== 'all' && inv.tradeId !== filterTrade) return false
    if (filterStatus !== 'all' && inv.status !== filterStatus) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      inv.client.name.toLowerCase().includes(q) ||
      inv.number.toLowerCase().includes(q) ||
      TRADES[inv.tradeId]?.name.toLowerCase().includes(q) ||
      inv.items.some((it) => it.description.toLowerCase().includes(q))
    )
  })

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(invoices, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `respaldo-facturas-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (Array.isArray(parsed)) {
          onImportBackup(parsed)
        }
      } catch {
        // ignore invalid file
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">
            Historial de Comprobantes ({invoices.length})
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Administra facturas emitidas, presupuestos, estados de cobro y respaldos JSON.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={invoices.length === 0}
            className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D] disabled:opacity-50"
          >
            <Download size={14} />
            <span>Exportar JSON</span>
          </button>

          <label className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D]">
            <Upload size={14} />
            <span>Importar JSON</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-3.5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por cliente, número o servicio..."
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#2E2E36] bg-[#141418] text-white text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>

        <select
          value={filterTrade}
          onChange={(e) => setFilterTrade(e.target.value as TradeId | 'all')}
          className="rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#FACC15]"
        >
          <option value="all">Todos los rubros</option>
          {Object.values(TRADES).map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as InvoiceStatus | 'all')}
          className="rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#FACC15]"
        >
          <option value="all">Todos los estados</option>
          <option value="borrador">Borrador</option>
          <option value="emitida">Emitida</option>
          <option value="pagada">Pagada</option>
          <option value="vencida">Vencida</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center px-4">
            <p className="text-sm font-semibold text-white">
              No hay comprobantes para mostrar
            </p>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Crea y guarda tu primera factura o presupuesto desde la pestaña principal.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#141418] border-b border-[#26262C] text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  <th className="py-3 px-4">Comprobante</th>
                  <th className="py-3 px-4">Rubro</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26262C] text-xs">
                {filtered.map((inv) => {
                  const trade = TRADES[inv.tradeId] || TRADES.general
                  const totals = calculateInvoiceTotals(inv)
                  const st = STATUS_BADGE[inv.status]
                  return (
                    <tr key={inv.id} className="hover:bg-[#141418] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-white">
                          {inv.documentKind} {inv.documentKind === 'FACTURA' ? inv.letter : ''}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#A1A1AA]">
                          {inv.pointOfSale}-{inv.number}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                          style={{
                            backgroundColor: trade.bgSoft,
                            color: trade.textColor,
                            borderColor: trade.borderColor,
                          }}
                        >
                          <TradeIcon tradeId={inv.tradeId} size={12} />
                          <span>{trade.shortName}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">
                          {inv.client.name || 'Sin cliente'}
                        </div>
                        {inv.client.taxId && (
                          <div className="text-[11px] font-mono-num text-[#A1A1AA]">
                            {inv.client.taxId}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono-num text-[#D4D4D8]">
                        {formatDateES(inv.issueDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={inv.status}
                          onChange={(e) =>
                            onUpdateStatus(inv.id, e.target.value as InvoiceStatus)
                          }
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer focus:outline-none ${st.cls}`}
                        >
                          <option value="borrador">Borrador</option>
                          <option value="emitida">Emitida</option>
                          <option value="pagada">Pagada</option>
                          <option value="vencida">Vencida</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right font-mono-num font-bold text-[#4ADE80]">
                        {formatMoney(totals.grandTotal, inv.currency)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(inv)}
                            title="Abrir en editor"
                            className="cursor-pointer p-1.5 rounded-lg text-[#FACC15] bg-[#052E16] hover:bg-[#14532D] border border-[#22C55E]/40"
                          >
                            <FileEdit size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintInvoice(inv)}
                            title="Imprimir / Guardar PDF"
                            className="cursor-pointer p-1.5 rounded-lg text-[#FACC15] bg-[#052E16] hover:bg-[#14532D] border border-[#22C55E]/40"
                          >
                            <Printer size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicate(inv)}
                            title="Duplicar comprobante"
                            className="cursor-pointer p-1.5 rounded-lg text-[#FACC15] bg-[#052E16] hover:bg-[#14532D] border border-[#22C55E]/40"
                          >
                            <Copy size={15} />
                          </button>
                          {inv.documentKind === 'PRESUPUESTO' && (
                            <button
                              type="button"
                              onClick={() => onConvertToInvoice(inv)}
                              title="Convertir Presupuesto a Factura"
                              className="cursor-pointer p-1.5 rounded-lg text-[#FACC15] bg-[#15803D] hover:bg-[#166534] border border-[#FACC15]/70"
                            >
                              <ArrowRightLeft size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDelete(inv.id)}
                            title="Eliminar"
                            className="cursor-pointer p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#450A0A]/60"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
