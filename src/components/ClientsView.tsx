import { FilePlus2, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { InvoiceDocument, SavedClient } from '../types/invoice'
import { calculateInvoiceTotals, formatMoney, generateId, getTodayISO } from '../utils/invoiceMath'

interface ClientsViewProps {
  clients: SavedClient[]
  invoices: InvoiceDocument[]
  onChangeClients: (clients: SavedClient[]) => void
  onCreateInvoiceForClient: (client: SavedClient) => void
}

export function ClientsView({
  clients,
  invoices,
  onChangeClients,
  onCreateInvoiceForClient,
}: ClientsViewProps) {
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const [taxId, setTaxId] = useState('')
  const [taxCondition, setTaxCondition] = useState('Consumidor Final')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')

  const handleAdd = () => {
    if (!name.trim()) return
    const newClient: SavedClient = {
      id: generateId('cli'),
      name: name.trim(),
      taxId: taxId.trim(),
      taxCondition,
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      createdAt: getTodayISO(),
    }
    onChangeClients([newClient, ...clients])
    setName('')
    setTaxId('')
    setPhone('')
    setEmail('')
    setAddress('')
  }

  const filtered = clients.filter((c) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      c.name.toLowerCase().includes(q) ||
      c.taxId.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    )
  })

  const getClientStats = (client: SavedClient) => {
    const matching = invoices.filter(
      (inv) =>
        (client.id && inv.client.id === client.id) ||
        inv.client.name.trim().toLowerCase() === client.name.trim().toLowerCase()
    )
    const total = matching.reduce(
      (sum, inv) => sum + calculateInvoiceTotals(inv).grandTotal,
      0
    )
    return { count: matching.length, total }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-3 h-fit">
        <h2 className="text-base font-bold text-white">Nuevo Cliente</h2>
        <p className="text-xs text-[#A1A1AA]">
          Guarda tus clientes frecuentes para emitir comprobantes en un clic.
        </p>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
            Nombre / Razón Social *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Constructora Norte S.A."
            className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              CUIT / DNI
            </label>
            <input
              type="text"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs font-mono-num focus:outline-none focus:border-[#FACC15]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
              Condición IVA
            </label>
            <select
              value={taxCondition}
              onChange={(e) => setTaxCondition(e.target.value)}
              className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
            >
              <option value="Consumidor Final">Consumidor Final</option>
              <option value="Responsable Inscripto">Responsable Inscripto</option>
              <option value="Responsable Monotributo">Monotributo</option>
              <option value="Exento">Exento</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
            Teléfono / WhatsApp
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#D4D4D8] mb-1">
            Dirección
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-[#2E2E36] bg-[#141418] text-white px-3 py-2 text-xs focus:outline-none focus:border-[#FACC15]"
          />
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="btn-press cursor-pointer w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-xs font-bold hover:bg-[#166534]"
        >
          <Plus size={15} />
          <span>Guardar cliente</span>
        </button>
      </div>

      <div className="lg:col-span-2 bg-[#0D0D10] rounded-xl border border-[#26262C] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white">
            Agenda de Clientes ({clients.length})
          </h2>

          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente..."
              className="pl-7 pr-3 py-1.5 rounded-lg border border-[#2E2E36] bg-[#141418] text-white text-xs focus:outline-none focus:border-[#FACC15]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((client) => {
            const stats = getClientStats(client)
            return (
              <div
                key={client.id}
                className="rounded-xl border border-[#26262C] bg-[#141418] p-4 flex flex-col justify-between gap-3 hover:border-[#22C55E]/60 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{client.name}</h3>
                      <p className="text-[11px] font-mono-num text-[#A1A1AA]">
                        {client.taxId || 'Sin CUIT/DNI'} · {client.taxCondition}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeClients(clients.filter((c) => c.id !== client.id))
                      }
                      className="cursor-pointer p-1 text-[#71717A] hover:text-[#F87171]"
                      title="Eliminar cliente"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-0.5 text-xs text-[#D4D4D8]">
                    {client.phone && <p>Tel: {client.phone}</p>}
                    {client.email && <p>{client.email}</p>}
                    {client.address && <p>{client.address}</p>}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#26262C] flex items-center justify-between gap-2">
                  <div className="text-[11px] text-[#A1A1AA]">
                    {stats.count} comp. ·{' '}
                    <span className="font-mono-num font-semibold text-[#4ADE80]">
                      {formatMoney(stats.total, 'ARS')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCreateInvoiceForClient(client)}
                    className="btn-press cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-[11px] font-bold hover:bg-[#166534]"
                  >
                    <FilePlus2 size={13} />
                    <span>Facturar</span>
                  </button>
                </div>
              </div>
            )
          })}

          {filtered.length === 0 && (
            <p className="col-span-full py-10 text-center text-xs text-[#A1A1AA]">
              No se encontraron clientes.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
