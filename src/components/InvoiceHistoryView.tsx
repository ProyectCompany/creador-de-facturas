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
  borrador: { label: 'Borrador', cls: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]' },
  emitida: { label: 'Emitida', cls: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]' },
  pagada: { label: 'Pagada', cls: 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]' },
  vencida: { label: 'Vencida', cls: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]' },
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
      <div className="bg-white rounded-xl border border-[#E4E7EB] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Historial de Comprobantes ({invoices.length})
          </h2>
          <p className="text-xs text-[#64748B]">
            Administra facturas emitidas, presupuestos, estados de cobro y respaldos JSON.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={invoices.length === 0}
            className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <Download size={14} />
            <span>Exportar JSON</span>
          </button>

          <label className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]">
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
      <div className="bg-white rounded-xl border border-[#E4E7EB] p-3.5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por cliente, número o servicio..."
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#1E3A5F]"
          />
        </div>

        <select
          value={filterTrade}
          onChange={(e) => setFilterTrade(e.target.value as TradeId | 'all')}
          className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#1E3A5F]"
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
          className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#1E3A5F]"
        >
          <option value="all">Todos los estados</option>
          <option value="borrador">Borrador</option>
          <option value="emitida">Emitida</option>
          <option value="pagada">Pagada</option>
          <option value="vencida">Vencida</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#E4E7EB] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center px-4">
            <p className="text-sm font-semibold text-[#334155]">
              No hay comprobantes para mostrar
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Crea y guarda tu primera factura o presupuesto desde la pestaña principal.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E4E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-4">Comprobante</th>
                  <th className="py-3 px-4">Rubro</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EB] text-xs">
                {filtered.map((inv) => {
                  const trade = TRADES[inv.tradeId] || TRADES.general
                  const totals = calculateInvoiceTotals(inv)
                  const st = STATUS_BADGE[inv.status]
                  return (
                    <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#0F172A]">
                          {inv.documentKind} {inv.documentKind === 'FACTURA' ? inv.letter : ''}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#64748B]">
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
                        <div className="font-semibold text-[#0F172A]">
                          {inv.client.name || 'Sin cliente'}
                        </div>
                        {inv.client.taxId && (
                          <div className="text-[11px] font-mono-num text-[#64748B]">
                            {inv.client.taxId}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono-num text-[#475569]">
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
                      <td className="py-3 px-4 whitespace-nowrap text-right font-mono-num font-bold text-[#0F172A]">
                        {formatMoney(totals.grandTotal, inv.currency)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(inv)}
                            title="Abrir en editor"
                            className="cursor-pointer p-1.5 rounded-lg text-[#475569] hover:text-[#1E3A5F] hover:bg-[#E2E8F0]/60"
                          >
                            <FileEdit size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintInvoice(inv)}
                            title="Imprimir / Guardar PDF"
                            className="cursor-pointer p-1.5 rounded-lg text-[#475569] hover:text-[#059669] hover:bg-[#D1FAE5]/60"
                          >
                            <Printer size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicate(inv)}
                            title="Duplicar comprobante"
                            className="cursor-pointer p-1.5 rounded-lg text-[#475569] hover:text-[#2563EB] hover:bg-[#DBEAFE]/60"
                          >
                            <Copy size={15} />
                          </button>
                          {inv.documentKind === 'PRESUPUESTO' && (
                            <button
                              type="button"
                              onClick={() => onConvertToInvoice(inv)}
                              title="Convertir Presupuesto a Factura"
                              className="cursor-pointer p-1.5 rounded-lg text-[#475569] hover:text-[#7C3AED] hover:bg-[#EDE9FE]/60"
                            >
                              <ArrowRightLeft size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDelete(inv.id)}
                            title="Eliminar"
                            className="cursor-pointer p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEE2E2]/60"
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
