import { Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { DEFAULT_CATALOG_ITEMS, TRADES } from '../data/trades'
import type { ServiceCatalogItem, TradeId } from '../types/invoice'
import { formatMoney, generateId } from '../utils/invoiceMath'
import { TradeIcon } from './TradeIcon'

interface CatalogManagerViewProps {
  catalog: ServiceCatalogItem[]
  onChangeCatalog: (items: ServiceCatalogItem[]) => void
}

export function CatalogManagerView({
  catalog,
  onChangeCatalog,
}: CatalogManagerViewProps) {
  const [selectedTrade, setSelectedTrade] = useState<TradeId>('electricista')
  const [search, setSearch] = useState('')

  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newCategory, setNewCategory] = useState('General')
  const [newUnit, setNewUnit] = useState('serv.')
  const [newPrice, setNewPrice] = useState('')

  const filtered = catalog.filter((item) => {
    if (item.tradeId !== selectedTrade) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    )
  })

  const handleAddService = () => {
    if (!newName.trim()) return
    const item: ServiceCatalogItem = {
      id: generateId('cat'),
      tradeId: selectedTrade,
      name: newName.trim(),
      description: newDesc.trim() || 'Servicio profesional personalizado.',
      category: newCategory.trim() || 'General',
      unit: newUnit,
      defaultPrice: parseFloat(newPrice) || 0,
    }
    onChangeCatalog([item, ...catalog])
    setNewName('')
    setNewDesc('')
    setNewPrice('')
  }

  const handleUpdatePrice = (id: string, price: number) => {
    onChangeCatalog(
      catalog.map((c) => (c.id === id ? { ...c, defaultPrice: price } : c))
    )
  }

  const handleDelete = (id: string) => {
    onChangeCatalog(catalog.filter((c) => c.id !== id))
  }

  const handleResetDefaults = () => {
    onChangeCatalog(DEFAULT_CATALOG_ITEMS)
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">
            Catálogo de Servicios y Tarifario por Rubro
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Personaliza tus precios de referencia para cargar facturas en segundos.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D]"
        >
          <RotateCcw size={14} />
          <span>Restaurar catálogo base</span>
        </button>
      </div>

      {/* Trade Tabs */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(TRADES) as TradeId[]).map((id) => {
          const t = TRADES[id]
          const active = selectedTrade === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedTrade(id)}
              className={`btn-press cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#15803D] text-[#FACC15] border-[#FACC15]/80'
                  : 'bg-[#0D0D10] text-[#D4D4D8] border-[#26262C] hover:border-[#22C55E]/70 hover:text-[#FACC15]'
              }`}
            >
              <TradeIcon tradeId={id} size={14} />
              <span>{t.name}</span>
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Add Service Form */}
        <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-white">
            Agregar servicio a {TRADES[selectedTrade].shortName}
          </h3>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Nombre del servicio *
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej: Instalación de tablero trifásico"
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Detalle / Alcance
            </label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Qué incluye este servicio..."
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                Categoría
              </label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                Unidad
              </label>
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
                Precio Ref.
              </label>
              <input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddService}
            className="btn-press cursor-pointer w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-xs font-bold hover:bg-[#166534]"
          >
            <Plus size={15} />
            <span>Agregar al catálogo</span>
          </button>
        </div>

        {/* List */}
        <div className="lg:col-span-2 bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">
              Servicios cargados ({filtered.length})
            </h3>
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar servicios..."
                className="pl-7 pr-3 py-1.5 rounded-lg border border-[#2E2E36] bg-[#141418] text-white text-xs focus:outline-none focus:border-[#FACC15]"
              />
            </div>
          </div>

          <div className="divide-y divide-[#26262C]">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#052E16] text-[#FACC15] border border-[#22C55E]/40">
                      {item.category}
                    </span>
                    <span className="text-xs font-bold text-white">
                      {item.name}
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">{item.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-[#A1A1AA]">$</span>
                    <input
                      type="number"
                      value={item.defaultPrice}
                      onChange={(e) =>
                        handleUpdatePrice(item.id, parseFloat(e.target.value) || 0)
                      }
                      aria-label={`Precio de ${item.name}`}
                      className="w-28 rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-1.5 text-xs font-mono-num text-right focus:outline-none focus:border-[#FACC15]"
                    />
                    <span className="text-[11px] text-[#A1A1AA] w-12">/{item.unit}</span>
                  </div>
                  <span className="hidden xl:inline text-[11px] font-mono-num text-[#4ADE80]">
                    {formatMoney(item.defaultPrice, 'ARS')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="cursor-pointer p-1.5 text-[#71717A] hover:text-[#F87171] rounded"
                    title="Eliminar servicio"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="py-8 text-center text-xs text-[#A1A1AA]">
                No hay servicios en este rubro con ese criterio.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
