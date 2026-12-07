import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { CURRENCIES, TRADES } from '../data/trades'
import type {
  CurrencyCode,
  DocumentKind,
  InvoiceDocument,
  InvoiceLetter,
  InvoiceLineItem,
  InvoiceStatus,
  InvoiceTemplate,
  IssuerProfile,
  SavedClient,
  ServiceCatalogItem,
  TradeId,
} from '../types/invoice'
import { calculateLineSubtotal, formatMoney, generateId } from '../utils/invoiceMath'
import { TradeIcon } from './TradeIcon'

interface InvoiceEditorProps {
  invoice: InvoiceDocument
  catalog: ServiceCatalogItem[]
  clients: SavedClient[]
  onChange: (updated: InvoiceDocument) => void
  onSaveDefaultIssuer: (issuer: IssuerProfile) => void
  onSaveClient: (client: InvoiceDocument['client']) => void
}

const TRADE_ORDER: TradeId[] = [
  'electricista',
  'plomero',
  'albanil',
  'tecnico-celulares',
  'mecanico',
  'dev-web',
  'dev-sistemas',
  'general',
]

const UNITS = ['u.', 'serv.', 'hs.', 'm²', 'ml', 'jornal', 'eje', 'etapa', 'módulo', 'mes', 'proyecto', 'visita']

export function InvoiceEditor({
  invoice,
  catalog,
  clients,
  onChange,
  onSaveDefaultIssuer,
  onSaveClient,
}: InvoiceEditorProps) {
  const [issuerExpanded, setIssuerExpanded] = useState(false)
  const [catalogOpen, setCatalogOpen] = useState(true)
  const [catalogSearch, setCatalogSearch] = useState('')
  const [showAllTradesCatalog, setShowAllTradesCatalog] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const currentTrade = TRADES[invoice.tradeId] || TRADES.general

  const notify = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 2400)
  }

  const updateField = <K extends keyof InvoiceDocument>(key: K, value: InvoiceDocument[K]) => {
    onChange({
      ...invoice,
      [key]: value,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleSelectTrade = (tradeId: TradeId) => {
    const prevTrade = TRADES[invoice.tradeId]
    const nextTrade = TRADES[tradeId]
    const shouldSwapWarranty =
      !invoice.warranty || invoice.warranty === prevTrade.defaultWarranty
    const shouldSwapNotes =
      !invoice.notes || invoice.notes === prevTrade.defaultNotes

    onChange({
      ...invoice,
      tradeId,
      warranty: shouldSwapWarranty ? nextTrade.defaultWarranty : invoice.warranty,
      notes: shouldSwapNotes ? nextTrade.defaultNotes : invoice.notes,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleIssuerChange = <K extends keyof IssuerProfile>(
    key: K,
    value: IssuerProfile[K]
  ) => {
    updateField('issuer', { ...invoice.issuer, [key]: value })
  }

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleIssuerChange('logoDataUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleClientChange = <K extends keyof InvoiceDocument['client']>(
    key: K,
    value: InvoiceDocument['client'][K]
  ) => {
    updateField('client', { ...invoice.client, [key]: value })
  }

  const handleSelectSavedClient = (clientId: string) => {
    const found = clients.find((c) => c.id === clientId)
    if (!found) return
    updateField('client', {
      id: found.id,
      name: found.name,
      taxId: found.taxId,
      taxCondition: found.taxCondition,
      phone: found.phone,
      email: found.email,
      address: found.address,
    })
  }

  const handleExtraFieldChange = (key: string, value: string) => {
    updateField('extraFields', {
      ...invoice.extraFields,
      [key]: value,
    })
  }

  const addBlankItem = () => {
    const newItem: InvoiceLineItem = {
      id: generateId('item'),
      description: '',
      details: '',
      quantity: 1,
      unit: 'serv.',
      unitPrice: 0,
      discountPercent: 0,
      itemType: 'servicio',
    }
    updateField('items', [...invoice.items, newItem])
  }

  const addFromCatalog = (catItem: ServiceCatalogItem) => {
    const newItem: InvoiceLineItem = {
      id: generateId('item'),
      description: catItem.name,
      details: catItem.description,
      quantity: 1,
      unit: catItem.unit,
      unitPrice: catItem.defaultPrice,
      discountPercent: 0,
      itemType: 'servicio',
    }
    const hasOnlyOneEmpty =
      invoice.items.length === 1 &&
      !invoice.items[0].description.trim() &&
      invoice.items[0].unitPrice === 0

    updateField(
      'items',
      hasOnlyOneEmpty ? [newItem] : [...invoice.items, newItem]
    )
    notify(`Agregado: ${catItem.name}`)
  }

  const updateItem = (id: string, patch: Partial<InvoiceLineItem>) => {
    updateField(
      'items',
      invoice.items.map((it) => (it.id === id ? { ...it, ...patch } : it))
    )
  }

  const removeItem = (id: string) => {
    updateField(
      'items',
      invoice.items.filter((it) => it.id !== id)
    )
  }

  const filteredCatalog = catalog.filter((item) => {
    const matchesTrade = showAllTradesCatalog || item.tradeId === invoice.tradeId
    const q = catalogSearch.trim().toLowerCase()
    if (!q) return matchesTrade
    return (
      matchesTrade &&
      (item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q))
    )
  })

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#15803D] text-[#FACC15] text-xs font-bold px-4 py-2.5 rounded-lg shadow-lg border border-[#FACC15]">
          {toastMsg}
        </div>
      )}

      {/* 1. Rubro / Especialidad */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-bold text-white">
              1. Selecciona el Rubro / Servicio
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Adapta los campos técnicos, garantías y el catálogo rápido de precios.
            </p>
          </div>
          <span
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full border"
            style={{
              backgroundColor: currentTrade.bgSoft,
              color: currentTrade.textColor,
              borderColor: currentTrade.borderColor,
            }}
          >
            {currentTrade.shortName}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {TRADE_ORDER.map((id) => {
            const t = TRADES[id]
            const active = invoice.tradeId === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTrade(id)}
                className={`btn-press cursor-pointer flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition-colors ${
                  active
                    ? 'border-[#FACC15] bg-[#052E16] ring-1 ring-[#FACC15]'
                    : 'border-[#26262C] bg-[#141418] hover:border-[#22C55E]/70 hover:bg-[#052E16]/50'
                }`}
              >
                <div
                  className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: active ? '#15803D' : t.bgSoft,
                    color: active ? '#FACC15' : t.textColor,
                  }}
                >
                  <TradeIcon tradeId={id} size={16} />
                </div>
                <div className="min-w-0">
                  <div className={`text-xs font-semibold leading-tight truncate ${active ? 'text-[#FACC15]' : 'text-white'}`}>
                    {t.shortName}
                  </div>
                  <div className="text-[10px] text-[#A1A1AA] truncate">
                    {t.name}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* 2. Tipo de Comprobante y Numeración */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-4">
        <h3 className="text-sm font-bold text-white">
          2. Datos del Comprobante
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Tipo
            </label>
            <select
              value={invoice.documentKind}
              onChange={(e) => updateField('documentKind', e.target.value as DocumentKind)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] px-2.5 py-2 text-xs font-medium text-white focus:outline-none focus:border-[#FACC15]"
            >
              <option value="FACTURA">Factura</option>
              <option value="PRESUPUESTO">Presupuesto</option>
              <option value="RECIBO">Recibo de Servicio</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Categoría / Letra
            </label>
            <select
              value={invoice.letter}
              disabled={invoice.documentKind !== 'FACTURA'}
              onChange={(e) => updateField('letter', e.target.value as InvoiceLetter)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] px-2.5 py-2 text-xs font-medium text-white disabled:bg-[#09090B] disabled:text-[#52525B] focus:outline-none focus:border-[#FACC15]"
            >
              <option value="C">Factura C</option>
              <option value="B">Factura B</option>
              <option value="A">Factura A</option>
              <option value="X">Comprobante X</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Punto de Venta
            </label>
            <input
              type="text"
              value={invoice.pointOfSale}
              onChange={(e) => updateField('pointOfSale', e.target.value)}
              placeholder="0001"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Número
            </label>
            <input
              type="text"
              value={invoice.number}
              onChange={(e) => updateField('number', e.target.value)}
              placeholder="00000001"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Fecha Emisión
            </label>
            <input
              type="date"
              value={invoice.issueDate}
              onChange={(e) => updateField('issueDate', e.target.value)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Vencimiento
            </label>
            <input
              type="date"
              value={invoice.dueDate}
              onChange={(e) => updateField('dueDate', e.target.value)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Moneda
            </label>
            <select
              value={invoice.currency}
              onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-medium focus:outline-none focus:border-[#FACC15]"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Estado
            </label>
            <select
              value={invoice.status}
              onChange={(e) => updateField('status', e.target.value as InvoiceStatus)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-medium focus:outline-none focus:border-[#FACC15]"
            >
              <option value="borrador">Borrador</option>
              <option value="emitida">Emitida</option>
              <option value="pagada">Pagada</option>
              <option value="vencida">Vencida</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Diseño Hoja
            </label>
            <select
              value={invoice.template}
              onChange={(e) => updateField('template', e.target.value as InvoiceTemplate)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-medium focus:outline-none focus:border-[#FACC15]"
            >
              <option value="corporativa">Corporativa</option>
              <option value="tecnica">Técnica</option>
              <option value="minimal">Minimalista</option>
            </select>
          </div>
        </div>
      </section>

      {/* 3. Emisor (Colapsable) */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] overflow-hidden">
        <button
          type="button"
          onClick={() => setIssuerExpanded((v) => !v)}
          className="cursor-pointer w-full flex items-center justify-between p-4 sm:px-5 text-left hover:bg-[#141418] transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Building2 size={17} className="text-[#FACC15]" />
            <div>
              <h3 className="text-sm font-bold text-white">
                3. Tus Datos de Emisor ({invoice.issuer.businessName || 'Sin configurar'})
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Razón social, CUIT, alias bancario y logo
              </p>
            </div>
          </div>
          {issuerExpanded ? <ChevronUp size={18} className="text-[#FACC15]" /> : <ChevronDown size={18} className="text-[#A1A1AA]" />}
        </button>

        {issuerExpanded && (
          <div className="px-4 pb-5 pt-2 sm:px-5 border-t border-[#26262C] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Nombre Comercial / Estudio / Taller
                </label>
                <input
                  type="text"
                  value={invoice.issuer.businessName}
                  onChange={(e) => handleIssuerChange('businessName', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Titular / Profesional
                </label>
                <input
                  type="text"
                  value={invoice.issuer.ownerName}
                  onChange={(e) => handleIssuerChange('ownerName', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  CUIT / RFC / ID Fiscal
                </label>
                <input
                  type="text"
                  value={invoice.issuer.taxId}
                  onChange={(e) => handleIssuerChange('taxId', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Condición frente al IVA
                </label>
                <input
                  type="text"
                  value={invoice.issuer.taxCondition}
                  onChange={(e) => handleIssuerChange('taxCondition', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="text"
                  value={invoice.issuer.phone}
                  onChange={(e) => handleIssuerChange('phone', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={invoice.issuer.email}
                  onChange={(e) => handleIssuerChange('email', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Dirección Comercial
                </label>
                <input
                  type="text"
                  value={invoice.issuer.address}
                  onChange={(e) => handleIssuerChange('address', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                  Sitio Web / Portfolio
                </label>
                <input
                  type="text"
                  value={invoice.issuer.website}
                  onChange={(e) => handleIssuerChange('website', e.target.value)}
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                Datos Bancarios (CBU / CVU / Alias / PayPal)
              </label>
              <input
                type="text"
                value={invoice.issuer.bankInfo}
                onChange={(e) => handleIssuerChange('bankInfo', e.target.value)}
                className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <label className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D]">
                  <Upload size={14} />
                  <span>Subir Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {invoice.issuer.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => handleIssuerChange('logoDataUrl', undefined)}
                    className="cursor-pointer text-xs text-[#F87171] hover:underline"
                  >
                    Quitar logo
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  onSaveDefaultIssuer(invoice.issuer)
                  notify('Datos de emisor guardados como predeterminados')
                }}
                className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-xs font-bold hover:bg-[#166534]"
              >
                <Save size={14} />
                <span>Guardar como predeterminado</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4. Cliente */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">4. Datos del Cliente</h3>

          <div className="flex items-center gap-2">
            {clients.length > 0 && (
              <div className="relative">
                <select
                  value=""
                  onChange={(e) => handleSelectSavedClient(e.target.value)}
                  className="rounded-lg border border-[#2E2E36] bg-[#141418] pl-2.5 pr-7 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-[#FACC15]"
                >
                  <option value="" disabled>
                    Cargar cliente guardado...
                  </option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.taxId ? `(${c.taxId})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (!invoice.client.name.trim()) {
                  notify('Ingresa al menos el nombre del cliente para guardarlo')
                  return
                }
                onSaveClient(invoice.client)
                notify('Cliente guardado en la agenda')
              }}
              className="btn-press cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D]"
              title="Guardar en Agenda de Clientes"
            >
              {invoice.client.id ? <UserCheck size={14} className="text-[#4ADE80]" /> : <UserPlus size={14} />}
              <span>Guardar cliente</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Nombre / Razón Social *
            </label>
            <input
              type="text"
              value={invoice.client.name}
              onChange={(e) => handleClientChange('name', e.target.value)}
              placeholder="Ej: Estudio Jurídico López / Juan García"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              CUIT / DNI / RUC / NIF
            </label>
            <input
              type="text"
              value={invoice.client.taxId}
              onChange={(e) => handleClientChange('taxId', e.target.value)}
              placeholder="Ej: 20-30456789-3"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Condición Fiscal
            </label>
            <select
              value={invoice.client.taxCondition}
              onChange={(e) => handleClientChange('taxCondition', e.target.value)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            >
              <option value="Consumidor Final">Consumidor Final</option>
              <option value="Responsable Inscripto">Responsable Inscripto</option>
              <option value="Responsable Monotributo">Responsable Monotributo</option>
              <option value="Exento">Exento</option>
              <option value="Empresa / Persona Jurídica">Empresa / Persona Jurídica</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Teléfono / WhatsApp
            </label>
            <input
              type="text"
              value={invoice.client.phone}
              onChange={(e) => handleClientChange('phone', e.target.value)}
              placeholder="+54 9 11 ..."
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Email
            </label>
            <input
              type="email"
              value={invoice.client.email}
              onChange={(e) => handleClientChange('email', e.target.value)}
              placeholder="cliente@correo.com"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Domicilio
            </label>
            <input
              type="text"
              value={invoice.client.address}
              onChange={(e) => handleClientChange('address', e.target.value)}
              placeholder="Calle, número, localidad"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>
        </div>
      </section>

      {/* 5. Campos Técnicos Específicos del Rubro */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <div
            className="w-6 h-6 rounded flex items-center justify-center"
            style={{ backgroundColor: currentTrade.bgSoft, color: currentTrade.textColor }}
          >
            <TradeIcon tradeId={invoice.tradeId} size={14} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              5. Detalles Técnicos — {currentTrade.name}
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Opcionales: solo aparecen en la factura si los completas.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {currentTrade.extraFields.map((field) => (
            <div key={field.key}>
              <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                {field.label}
              </label>
              <input
                type="text"
                value={invoice.extraFields[field.key] || ''}
                onChange={(e) => handleExtraFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 6. Ítems y Catálogo Rápido */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">
              6. Servicios y Conceptos a Facturar
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Agrega ítems desde el catálogo del rubro o carga conceptos personalizados.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCatalogOpen((v) => !v)}
              className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D]"
            >
              <BookOpen size={14} />
              <span>{catalogOpen ? 'Ocultar catálogo' : 'Ver catálogo rápido'}</span>
            </button>
            <button
              type="button"
              onClick={addBlankItem}
              className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-xs font-bold hover:bg-[#166534]"
            >
              <Plus size={14} />
              <span>Ítem libre</span>
            </button>
          </div>
        </div>

        {/* Quick Catalog Picker */}
        {catalogOpen && (
          <div className="rounded-xl border border-[#26262C] bg-[#141418] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#FACC15]">
                <Sparkles size={14} />
                <span>Catálogo rápido: {showAllTradesCatalog ? 'Todos los rubros' : currentTrade.name}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Buscar servicio..."
                    className="pl-7 pr-6 py-1 rounded-md border border-[#2E2E36] bg-[#09090B] text-white text-xs focus:outline-none focus:border-[#FACC15] w-44"
                  />
                  {catalogSearch && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch('')}
                      className="cursor-pointer absolute right-1.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-white"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#D4D4D8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAllTradesCatalog}
                    onChange={(e) => setShowAllTradesCatalog(e.target.checked)}
                    className="rounded border-[#2E2E36] accent-[#22C55E]"
                  />
                  <span>Ver todos</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {filteredCatalog.map((catItem) => {
                const t = TRADES[catItem.tradeId]
                return (
                  <button
                    key={catItem.id}
                    type="button"
                    onClick={() => addFromCatalog(catItem)}
                    className="btn-press cursor-pointer group flex items-start justify-between gap-2 p-2.5 rounded-lg bg-[#0D0D10] border border-[#26262C] hover:border-[#FACC15] hover:bg-[#052E16]/40 text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#052E16] text-[#FACC15] border border-[#22C55E]/40">
                          {showAllTradesCatalog ? t.shortName : catItem.category}
                        </span>
                        <span className="text-xs font-semibold text-white truncate">
                          {catItem.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A1A1AA] line-clamp-1 mt-0.5">
                        {catItem.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold font-mono-num text-[#4ADE80]">
                        {formatMoney(catItem.defaultPrice, invoice.currency)}
                      </div>
                      <div className="text-[10px] text-[#A1A1AA]">/{catItem.unit}</div>
                    </div>
                  </button>
                )
              })}
              {filteredCatalog.length === 0 && (
                <p className="text-xs text-[#A1A1AA] col-span-full py-3 text-center">
                  No se encontraron servicios con ese filtro.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Editable Items List */}
        <div className="space-y-3">
          {invoice.items.map((item, index) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#26262C] p-3.5 bg-[#141418] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold font-mono-num text-[#FACC15]">
                    #{index + 1}
                  </span>
                  <select
                    value={item.itemType || 'servicio'}
                    onChange={(e) =>
                      updateItem(item.id, {
                        itemType: e.target.value as InvoiceLineItem['itemType'],
                      })
                    }
                    className="rounded border border-[#2E2E36] bg-[#09090B] px-2 py-0.5 text-[11px] font-medium text-[#D4D4D8]"
                  >
                    <option value="servicio">Servicio</option>
                    <option value="mano-obra">Mano de obra</option>
                    <option value="materiales">Materiales / Repuestos</option>
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold font-mono-num text-[#4ADE80]">
                    {formatMoney(calculateLineSubtotal(item), invoice.currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="cursor-pointer p-1 text-[#71717A] hover:text-[#F87171] rounded transition-colors"
                    aria-label="Eliminar ítem"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  placeholder="Descripción del servicio o material (ej: Cambio de tablero seccional)"
                  className="w-full rounded-lg border border-[#2E2E36] bg-[#09090B] text-white px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#FACC15]"
                />
                <input
                  type="text"
                  value={item.details || ''}
                  onChange={(e) => updateItem(item.id, { details: e.target.value })}
                  placeholder="Detalle técnico opcional (ej: Incluye disyuntor 40A + 3 térmicas)"
                  className="w-full rounded-lg border border-[#26262C] bg-[#09090B] px-3 py-1.5 text-[11px] text-[#D4D4D8] focus:outline-none focus:border-[#FACC15]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-[#A1A1AA] mb-0.5">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(item.id, { quantity: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-[#2E2E36] bg-[#09090B] text-white px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-[#A1A1AA] mb-0.5">
                    Unidad
                  </label>
                  <select
                    value={item.unit}
                    onChange={(e) => updateItem(item.id, { unit: e.target.value })}
                    className="w-full rounded-lg border border-[#2E2E36] bg-[#09090B] text-white px-2 py-1.5 text-xs focus:outline-none focus:border-[#FACC15]"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-[#A1A1AA] mb-0.5">
                    Precio Unitario
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-[#2E2E36] bg-[#09090B] text-white px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-[#A1A1AA] mb-0.5">
                    Dto. (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={item.discountPercent}
                    onChange={(e) =>
                      updateItem(item.id, {
                        discountPercent: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded-lg border border-[#2E2E36] bg-[#09090B] text-white px-2.5 py-1.5 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Impuestos, Garantía y Notas */}
      <section className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-bold text-white">
          7. Impuestos, Pago y Garantía
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              IVA / Impuesto (%)
            </label>
            <select
              value={invoice.taxRate}
              onChange={(e) => updateField('taxRate', parseFloat(e.target.value) || 0)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            >
              <option value={0}>0% (Exento / Monotributo)</option>
              <option value={10.5}>10.5%</option>
              <option value={16}>16%</option>
              <option value={19}>19%</option>
              <option value={21}>21% (IVA General)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Descuento Global (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={invoice.globalDiscountPercent}
              onChange={(e) =>
                updateField(
                  'globalDiscountPercent',
                  Math.min(100, Math.max(0, parseFloat(e.target.value) || 0))
                )
              }
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Medio de Pago
            </label>
            <input
              type="text"
              value={invoice.paymentMethod}
              onChange={(e) => updateField('paymentMethod', e.target.value)}
              placeholder="Ej: Transferencia / Efectivo / MercadoPago"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
            Garantía del trabajo / servicio
          </label>
          <input
            type="text"
            value={invoice.warranty}
            onChange={(e) => updateField('warranty', e.target.value)}
            className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
            Observaciones / Condiciones
          </label>
          <textarea
            rows={2}
            value={invoice.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>
      </section>
    </div>
  )
}
