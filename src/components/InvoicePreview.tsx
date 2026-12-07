import { TRADES } from '../data/trades'
import type { InvoiceDocument } from '../types/invoice'
import {
  calculateInvoiceTotals,
  calculateLineSubtotal,
  formatDateES,
  formatMoney,
} from '../utils/invoiceMath'
import { TradeIcon } from './TradeIcon'

interface InvoicePreviewProps {
  invoice: InvoiceDocument
}

const ITEM_TYPE_LABELS: Record<string, string> = {
  'mano-obra': 'Mano de obra',
  materiales: 'Materiales',
  servicio: 'Servicio',
}

export function InvoicePreview({ invoice }: InvoicePreviewProps) {
  const trade = TRADES[invoice.tradeId] || TRADES.general
  const totals = calculateInvoiceTotals(invoice)
  const filledExtras = trade.extraFields.filter(
    (f) => (invoice.extraFields[f.key] || '').trim().length > 0
  )

  const isMinimal = invoice.template === 'minimal'
  const isTecnica = invoice.template === 'tecnica'
  const headerAccent = isMinimal ? '#0F172A' : isTecnica ? '#1E293B' : trade.accentColor

  const docTitle =
    invoice.documentKind === 'FACTURA'
      ? 'FACTURA'
      : invoice.documentKind === 'PRESUPUESTO'
        ? 'PRESUPUESTO'
        : 'RECIBO DE SERVICIO'

  return (
    <div
      id="invoice-preview-sheet"
      className="invoice-sheet bg-white text-[#0F172A] rounded-xl border border-[#E4E7EB] shadow-sm w-full max-w-[794px] mx-auto overflow-hidden"
    >
      {/* Top Accent Bar */}
      {!isMinimal && (
        <div
          className="h-2 w-full"
          style={{ backgroundColor: headerAccent }}
        />
      )}

      <div className="p-6 sm:p-9 space-y-6 text-[13px] leading-relaxed">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between gap-6 pb-5 border-b border-[#E4E7EB]">
          {/* Issuer */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            {invoice.issuer.logoDataUrl ? (
              <img
                src={invoice.issuer.logoDataUrl}
                alt="Logo"
                className="w-14 h-14 object-contain rounded-lg border border-[#E4E7EB] bg-white p-1 shrink-0"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-lg flex items-center justify-center text-white font-bold text-lg tracking-tight shrink-0"
                style={{ backgroundColor: headerAccent }}
              >
                {(invoice.issuer.logoText || invoice.issuer.businessName.slice(0, 2) || 'FP').toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#0F172A] leading-tight truncate">
                {invoice.issuer.businessName || 'Nombre de tu Empresa / Profesional'}
              </h2>
              {invoice.issuer.ownerName && (
                <p className="text-xs font-medium text-[#475569] mt-0.5">
                  {invoice.issuer.ownerName} · {trade.name}
                </p>
              )}
              <div className="mt-2 space-y-0.5 text-xs text-[#64748B]">
                {invoice.issuer.taxId && (
                  <p>
                    <span className="font-medium text-[#334155]">CUIT / ID Fiscal:</span>{' '}
                    <span className="font-mono-num">{invoice.issuer.taxId}</span>
                    {invoice.issuer.taxCondition ? ` · ${invoice.issuer.taxCondition}` : ''}
                  </p>
                )}
                {invoice.issuer.address && <p>{invoice.issuer.address}</p>}
                <p className="flex flex-wrap gap-x-3">
                  {invoice.issuer.phone && <span>Tel: {invoice.issuer.phone}</span>}
                  {invoice.issuer.email && <span>{invoice.issuer.email}</span>}
                  {invoice.issuer.website && <span>{invoice.issuer.website}</span>}
                </p>
              </div>
            </div>
          </div>

          {/* Document Box */}
          <div className="flex sm:flex-col items-start sm:items-end justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3">
              {invoice.documentKind === 'FACTURA' && (
                <div
                  className="w-10 h-10 rounded-lg border-2 flex items-center justify-center font-extrabold text-xl font-mono-num"
                  style={{
                    borderColor: headerAccent,
                    color: headerAccent,
                  }}
                >
                  {invoice.letter}
                </div>
              )}
              <div className="sm:text-right">
                <div
                  className="text-xs font-bold uppercase tracking-widest"
                  style={{ color: headerAccent }}
                >
                  {docTitle}
                </div>
                <div className="text-base font-bold font-mono-num text-[#0F172A]">
                  N° {invoice.pointOfSale || '0001'}-{invoice.number || '00000001'}
                </div>
              </div>
            </div>

            <div className="text-xs text-[#475569] sm:text-right space-y-0.5 mt-1">
              <p>
                <span className="text-[#64748B]">Emisión:</span>{' '}
                <span className="font-semibold font-mono-num text-[#0F172A]">
                  {formatDateES(invoice.issueDate)}
                </span>
              </p>
              {invoice.dueDate && (
                <p>
                  <span className="text-[#64748B]">
                    {invoice.documentKind === 'PRESUPUESTO' ? 'Válido hasta:' : 'Vencimiento:'}
                  </span>{' '}
                  <span className="font-semibold font-mono-num text-[#0F172A]">
                    {formatDateES(invoice.dueDate)}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Client + Trade Context */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#E4E7EB] bg-[#F8FAFC] p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Facturado a / Cliente
            </div>
            <p className="font-bold text-[#0F172A] text-sm">
              {invoice.client.name || 'Consumidor Final / Cliente sin especificar'}
            </p>
            <div className="mt-1 space-y-0.5 text-xs text-[#475569]">
              {invoice.client.taxId && (
                <p>
                  CUIT / DNI: <span className="font-mono-num">{invoice.client.taxId}</span>
                  {invoice.client.taxCondition ? ` (${invoice.client.taxCondition})` : ''}
                </p>
              )}
              {!invoice.client.taxId && invoice.client.taxCondition && (
                <p>Condición: {invoice.client.taxCondition}</p>
              )}
              {invoice.client.address && <p>{invoice.client.address}</p>}
              {(invoice.client.phone || invoice.client.email) && (
                <p>
                  {[invoice.client.phone, invoice.client.email].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div
            className="rounded-lg border p-3.5"
            style={{
              backgroundColor: isMinimal ? '#F8FAFC' : trade.bgSoft + '55',
              borderColor: isMinimal ? '#E4E7EB' : trade.borderColor,
            }}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: isMinimal ? '#64748B' : trade.textColor }}>
              <TradeIcon tradeId={invoice.tradeId} size={13} />
              <span>Rubro: {trade.name}</span>
            </div>

            {filledExtras.length > 0 ? (
              <div className="space-y-1 text-xs">
                {filledExtras.map((field) => (
                  <p key={field.key} className="text-[#334155]">
                    <span className="font-semibold text-[#0F172A]">{field.label}:</span>{' '}
                    {invoice.extraFields[field.key]}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">
                {trade.tagline}.
              </p>
            )}

            {invoice.paymentMethod && (
              <p className="text-xs text-[#475569] mt-2 pt-1.5 border-t border-black/5">
                <span className="font-semibold text-[#0F172A]">Pago:</span> {invoice.paymentMethod}
              </p>
            )}
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr
                className="text-left text-[11px] uppercase tracking-wider border-y"
                style={{
                  backgroundColor: isTecnica ? '#0F172A' : '#F1F5F9',
                  color: isTecnica ? '#FFFFFF' : '#475569',
                  borderColor: isTecnica ? '#0F172A' : '#E4E7EB',
                }}
              >
                <th className="py-2.5 px-3 font-semibold w-10">#</th>
                <th className="py-2.5 px-3 font-semibold">Descripción del servicio / ítem</th>
                <th className="py-2.5 px-3 font-semibold text-right w-20">Cant.</th>
                <th className="py-2.5 px-3 font-semibold text-right w-28">P. Unit.</th>
                {invoice.items.some((i) => i.discountPercent > 0) && (
                  <th className="py-2.5 px-2 font-semibold text-right w-16">Dto.</th>
                )}
                <th className="py-2.5 px-3 font-semibold text-right w-32">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EB]">
              {invoice.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#94A3B8]">
                    Agrega ítems desde el editor o el catálogo del rubro para verlos aquí.
                  </td>
                </tr>
              ) : (
                invoice.items.map((item, idx) => {
                  const showDiscountCol = invoice.items.some((i) => i.discountPercent > 0)
                  const sub = calculateLineSubtotal(item)
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="py-3 px-3 text-xs text-[#64748B] font-mono-num">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-[#0F172A]">
                            {item.description || 'Servicio sin descripción'}
                          </span>
                          {item.itemType && isTecnica && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#475569] font-medium">
                              {ITEM_TYPE_LABELS[item.itemType] || item.itemType}
                            </span>
                          )}
                        </div>
                        {item.details && (
                          <p className="text-xs text-[#64748B] mt-0.5 whitespace-pre-line">
                            {item.details}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-xs text-[#334155] whitespace-nowrap">
                        {item.quantity} <span className="text-[#64748B]">{item.unit}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-xs text-[#334155] whitespace-nowrap">
                        {formatMoney(item.unitPrice, invoice.currency)}
                      </td>
                      {showDiscountCol && (
                        <td className="py-3 px-2 text-right font-mono-num text-xs text-[#64748B] whitespace-nowrap">
                          {item.discountPercent > 0 ? `${item.discountPercent}%` : '—'}
                        </td>
                      )}
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#0F172A] whitespace-nowrap">
                        {formatMoney(sub, invoice.currency)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Totals & Payment Info */}
        <div className="flex flex-col sm:flex-row justify-between gap-6 pt-3 border-t border-[#E4E7EB]">
          {/* Left: Bank & Warranty */}
          <div className="flex-1 space-y-3 text-xs">
            {invoice.issuer.bankInfo && (
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E4E7EB] p-3">
                <p className="font-bold text-[#0F172A] text-[11px] uppercase tracking-wider mb-1">
                  Datos para Transferencia / Pago
                </p>
                <p className="text-[#334155] font-mono-num text-[11.5px] break-all">
                  {invoice.issuer.bankInfo}
                </p>
              </div>
            )}

            {invoice.warranty && (
              <div>
                <p className="font-semibold text-[#0F172A]">Garantía del servicio:</p>
                <p className="text-[#475569]">{invoice.warranty}</p>
              </div>
            )}

            {invoice.notes && (
              <div>
                <p className="font-semibold text-[#0F172A]">Observaciones:</p>
                <p className="text-[#475569] whitespace-pre-line">{invoice.notes}</p>
              </div>
            )}
          </div>

          {/* Right: Totals Box */}
          <div className="w-full sm:w-72 shrink-0 space-y-2">
            <div className="flex justify-between text-xs text-[#475569]">
              <span>Subtotal</span>
              <span className="font-mono-num font-medium text-[#0F172A]">
                {formatMoney(totals.subtotalLines, invoice.currency)}
              </span>
            </div>

            {invoice.globalDiscountPercent > 0 && (
              <div className="flex justify-between text-xs text-[#059669]">
                <span>Descuento ({invoice.globalDiscountPercent}%)</span>
                <span className="font-mono-num font-medium">
                  -{formatMoney(totals.globalDiscountAmount, invoice.currency)}
                </span>
              </div>
            )}

            {invoice.taxRate > 0 && (
              <>
                <div className="flex justify-between text-xs text-[#475569]">
                  <span>Neto Gravado</span>
                  <span className="font-mono-num font-medium text-[#0F172A]">
                    {formatMoney(totals.netTaxable, invoice.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[#475569]">
                  <span>IVA ({invoice.taxRate}%)</span>
                  <span className="font-mono-num font-medium text-[#0F172A]">
                    {formatMoney(totals.taxAmount, invoice.currency)}
                  </span>
                </div>
              </>
            )}

            <div
              className="flex justify-between items-center rounded-lg px-4 py-3 text-white mt-2"
              style={{ backgroundColor: headerAccent }}
            >
              <span className="text-xs font-bold uppercase tracking-wider">Total</span>
              <span className="text-lg font-extrabold font-mono-num">
                {formatMoney(totals.grandTotal, invoice.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Signature */}
        <div className="pt-4 border-t border-dashed border-[#E4E7EB] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-[11px] text-[#94A3B8]">
          <span className="font-medium text-[#64748B]">Dev Ezequiel Luis Lucca</span>
          <span>
            {invoice.documentKind === 'PRESUPUESTO'
              ? 'Documento no válido como factura fiscal — Sujeto a aprobación'
              : 'Comprobante de prestación de servicios'}
          </span>
        </div>
      </div>
    </div>
  )
}
