import { CheckCircle2, Clock, FileText, TrendingUp } from 'lucide-react'
import { TRADES } from '../data/trades'
import type { InvoiceDocument, TradeId } from '../types/invoice'
import { calculateInvoiceTotals, formatMoney } from '../utils/invoiceMath'
import { TradeIcon } from './TradeIcon'

interface DashboardViewProps {
  invoices: InvoiceDocument[]
  onQuickCreateTrade: (tradeId: TradeId) => void
}

export function DashboardView({
  invoices,
  onQuickCreateTrade,
}: DashboardViewProps) {
  const paidTotal = invoices
    .filter((i) => i.status === 'pagada')
    .reduce((acc, i) => acc + calculateInvoiceTotals(i).grandTotal, 0)

  const pendingTotal = invoices
    .filter((i) => i.status === 'emitida' || i.status === 'vencida')
    .reduce((acc, i) => acc + calculateInvoiceTotals(i).grandTotal, 0)

  const totalAll = invoices.reduce(
    (acc, i) => acc + calculateInvoiceTotals(i).grandTotal,
    0
  )

  const byTrade = (Object.keys(TRADES) as TradeId[]).map((tradeId) => {
    const list = invoices.filter((i) => i.tradeId === tradeId)
    const sum = list.reduce((acc, i) => acc + calculateInvoiceTotals(i).grandTotal, 0)
    return { trade: TRADES[tradeId], count: list.length, total: sum }
  })

  const maxTradeTotal = Math.max(1, ...byTrade.map((x) => x.total))

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#A1A1AA]">
            <span>Total Comprobantes</span>
            <FileText size={16} className="text-[#FACC15]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-white mt-2">
            {invoices.length}
          </div>
          <p className="text-[11px] text-[#71717A] mt-1">
            Facturas, presupuestos y recibos guardados
          </p>
        </div>

        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#A1A1AA]">
            <span>Cobrado (Pagadas)</span>
            <CheckCircle2 size={16} className="text-[#4ADE80]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#4ADE80] mt-2">
            {formatMoney(paidTotal, 'ARS')}
          </div>
          <p className="text-[11px] text-[#71717A] mt-1">
            {invoices.filter((i) => i.status === 'pagada').length} comprobantes cobrados
          </p>
        </div>

        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#A1A1AA]">
            <span>Pendiente de Cobro</span>
            <Clock size={16} className="text-[#FACC15]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-[#FACC15] mt-2">
            {formatMoney(pendingTotal, 'ARS')}
          </div>
          <p className="text-[11px] text-[#71717A] mt-1">
            Emitidas o vencidas por cobrar
          </p>
        </div>

        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#A1A1AA]">
            <span>Volumen Total Emitido</span>
            <TrendingUp size={16} className="text-[#22C55E]" />
          </div>
          <div className="text-2xl font-extrabold font-mono-num text-white mt-2">
            {formatMoney(totalAll, 'ARS')}
          </div>
          <p className="text-[11px] text-[#71717A] mt-1">
            Suma acumulada de todos los rubros
          </p>
        </div>
      </div>

      {/* Breakdown + Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              Facturación por Rubro / Servicio
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Rendimiento acumulado según especialidad.
            </p>
          </div>

          <div className="space-y-3">
            {byTrade.map(({ trade, count, total }) => {
              const pct = Math.round((total / maxTradeTotal) * 100)
              return (
                <div key={trade.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-semibold text-white">
                      <span
                        className="w-5 h-5 rounded flex items-center justify-center"
                        style={{ backgroundColor: trade.bgSoft, color: trade.textColor }}
                      >
                        <TradeIcon tradeId={trade.id} size={12} />
                      </span>
                      <span>{trade.name}</span>
                      <span className="text-[11px] font-normal text-[#A1A1AA]">
                        ({count})
                      </span>
                    </div>
                    <span className="font-mono-num font-bold text-[#4ADE80]">
                      {formatMoney(total, 'ARS')}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#18181B] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${total > 0 ? Math.max(4, pct) : 0}%`,
                        backgroundColor: trade.accentColor,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              Acceso Rápido: Nueva Factura por Oficio
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Inicia un nuevo comprobante con campos y catálogo listos para usar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(Object.keys(TRADES) as TradeId[])
              .filter((id) => id !== 'general')
              .map((id) => {
                const trade = TRADES[id]
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onQuickCreateTrade(id)}
                    className="btn-press cursor-pointer flex items-center gap-3 p-3 rounded-xl border border-[#22C55E]/60 bg-[#052E16] hover:bg-[#14532D] hover:border-[#FACC15] text-left transition-colors"
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: '#15803D', color: '#FACC15' }}
                    >
                      <TradeIcon tradeId={id} size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#FACC15] truncate">
                        {trade.name}
                      </div>
                      <div className="text-[11px] text-[#BBF7D0] truncate">
                        Crear comprobante
                      </div>
                    </div>
                  </button>
                )
              })}
          </div>
        </div>
      </div>
    </div>
  )
}
