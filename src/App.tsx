import {
  BarChart3,
  BookOpen,
  Check,
  Code2,
  Eye,
  FilePlus2,
  History,
  PenLine,
  Printer,
  Receipt,
  Save,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { CatalogManagerView } from './components/CatalogManagerView'
import { ClientsView } from './components/ClientsView'
import { DashboardView } from './components/DashboardView'
import { InvoiceEditor } from './components/InvoiceEditor'
import { InvoiceHistoryView } from './components/InvoiceHistoryView'
import { InvoicePreview } from './components/InvoicePreview'
import type {
  InvoiceDocument,
  InvoiceStatus,
  IssuerProfile,
  SavedClient,
  ServiceCatalogItem,
  TradeId,
} from './types/invoice'
import { generateId, getTodayISO } from './utils/invoiceMath'
import {
  bumpInvoiceCounter,
  createBlankInvoice,
  getNextInvoiceNumber,
  loadCatalog,
  loadClients,
  loadInvoices,
  loadIssuer,
  saveCatalog,
  saveClients,
  saveInvoices,
  saveIssuer,
} from './utils/storage'

type AppTab = 'editor' | 'history' | 'catalog' | 'clients' | 'dashboard'

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('editor')
  const [mobileView, setMobileView] = useState<'form' | 'preview'>('form')

  const [issuer, setIssuer] = useState<IssuerProfile>(() => loadIssuer())
  const [catalog, setCatalog] = useState<ServiceCatalogItem[]>(() => loadCatalog())
  const [clients, setClients] = useState<SavedClient[]>(() => loadClients())
  const [invoices, setInvoices] = useState<InvoiceDocument[]>(() => loadInvoices())

  const [currentInvoice, setCurrentInvoice] = useState<InvoiceDocument>(() => {
    const existing = loadInvoices()
    const defaultIssuer = loadIssuer()
    return createBlankInvoice('electricista', defaultIssuer, getNextInvoiceNumber(existing))
  })

  const [saveBanner, setSaveBanner] = useState<string | null>(null)

  useEffect(() => {
    saveCatalog(catalog)
  }, [catalog])

  useEffect(() => {
    saveClients(clients)
  }, [clients])

  useEffect(() => {
    saveInvoices(invoices)
  }, [invoices])

  const showBanner = (msg: string) => {
    setSaveBanner(msg)
    setTimeout(() => setSaveBanner(null), 2600)
  }

  const handleSaveDefaultIssuer = (updatedIssuer: IssuerProfile) => {
    setIssuer(updatedIssuer)
    saveIssuer(updatedIssuer)
  }

  const handleSaveClientFromEditor = (clientInfo: InvoiceDocument['client']) => {
    const existingIdx = clients.findIndex(
      (c) =>
        (clientInfo.id && c.id === clientInfo.id) ||
        (clientInfo.taxId && c.taxId === clientInfo.taxId) ||
        c.name.trim().toLowerCase() === clientInfo.name.trim().toLowerCase()
    )

    if (existingIdx >= 0) {
      const updatedClient: SavedClient = {
        ...clients[existingIdx],
        ...clientInfo,
        id: clients[existingIdx].id,
      }
      const next = [...clients]
      next[existingIdx] = updatedClient
      setClients(next)
      setCurrentInvoice((prev) => ({
        ...prev,
        client: { ...prev.client, id: updatedClient.id },
      }))
    } else {
      const newClient: SavedClient = {
        ...clientInfo,
        id: generateId('cli'),
        createdAt: getTodayISO(),
      }
      setClients((prev) => [newClient, ...prev])
      setCurrentInvoice((prev) => ({
        ...prev,
        client: { ...prev.client, id: newClient.id },
      }))
    }
  }

  const handleSaveInvoice = (nextStatus?: InvoiceStatus) => {
    const toSave: InvoiceDocument = {
      ...currentInvoice,
      status: nextStatus || (currentInvoice.status === 'borrador' ? 'emitida' : currentInvoice.status),
      updatedAt: new Date().toISOString(),
    }

    setCurrentInvoice(toSave)
    bumpInvoiceCounter(toSave.number)

    setInvoices((prev) => {
      const idx = prev.findIndex((i) => i.id === toSave.id)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = toSave
        return copy
      }
      return [toSave, ...prev]
    })

    showBanner(
      `${toSave.documentKind} N° ${toSave.pointOfSale}-${toSave.number} guardada en el historial`
    )
  }

  const handleNewInvoice = (tradeId: TradeId = currentInvoice.tradeId) => {
    const fresh = createBlankInvoice(tradeId, issuer, getNextInvoiceNumber(invoices))
    setCurrentInvoice(fresh)
    setActiveTab('editor')
    setMobileView('form')
  }

  const handleEditFromHistory = (inv: InvoiceDocument) => {
    setCurrentInvoice(inv)
    setActiveTab('editor')
    setMobileView('form')
  }

  const handleDuplicateFromHistory = (inv: InvoiceDocument) => {
    const today = getTodayISO()
    const copy: InvoiceDocument = {
      ...inv,
      id: generateId('inv'),
      number: getNextInvoiceNumber(invoices),
      issueDate: today,
      status: 'borrador',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setCurrentInvoice(copy)
    setActiveTab('editor')
    showBanner('Comprobante duplicado como borrador')
  }

  const handleConvertToInvoice = (quote: InvoiceDocument) => {
    const today = getTodayISO()
    const converted: InvoiceDocument = {
      ...quote,
      id: generateId('inv'),
      documentKind: 'FACTURA',
      number: getNextInvoiceNumber(invoices),
      issueDate: today,
      status: 'emitida',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setInvoices((prev) => [converted, ...prev])
    bumpInvoiceCounter(converted.number)
    setCurrentInvoice(converted)
    setActiveTab('editor')
    showBanner('Presupuesto convertido a Factura')
  }

  const handlePrint = () => {
    if (activeTab !== 'editor') {
      setActiveTab('editor')
      setTimeout(() => window.print(), 120)
    } else {
      window.print()
    }
  }

  const handlePrintFromHistory = (inv: InvoiceDocument) => {
    setCurrentInvoice(inv)
    setActiveTab('editor')
    setTimeout(() => window.print(), 150)
  }

  const handleCreateInvoiceForClient = (client: SavedClient) => {
    const fresh = createBlankInvoice(
      currentInvoice.tradeId,
      issuer,
      getNextInvoiceNumber(invoices)
    )
    fresh.client = {
      id: client.id,
      name: client.name,
      taxId: client.taxId,
      taxCondition: client.taxCondition,
      phone: client.phone,
      email: client.email,
      address: client.address,
    }
    setCurrentInvoice(fresh)
    setActiveTab('editor')
    setMobileView('form')
  }

  const navItems: { id: AppTab; label: string; icon: typeof PenLine; badge?: number }[] = [
    { id: 'editor', label: 'Crear Factura', icon: PenLine },
    { id: 'history', label: 'Historial', icon: History, badge: invoices.length },
    { id: 'catalog', label: 'Catálogo de Servicios', icon: BookOpen },
    { id: 'clients', label: 'Clientes', icon: Users, badge: clients.length },
    { id: 'dashboard', label: 'Resumen', icon: BarChart3 },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-black text-[#F8FAFC]">
      {/* Top Navbar (hidden on print) */}
      <header className="no-print sticky top-0 z-30 bg-[#0A0A0D]/95 backdrop-blur border-b border-[#26262C]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/70 flex items-center justify-center">
              <Receipt size={20} />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white leading-none">
                FacturaPro
              </h1>
              <p className="text-[11px] text-[#A1A1AA] mt-0.5 hidden sm:block">
                Sistema de Facturación Multi-Rubro
              </p>
            </div>
          </div>

          {/* Nav Tabs */}
          <nav className="hidden md:flex items-center gap-1.5 bg-[#121216] border border-[#26262C] p-1 rounded-xl">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80'
                      : 'text-[#D4D4D8] hover:text-[#FACC15] hover:bg-[#052E16]/70 border border-transparent'
                  }`}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-[10px] font-mono-num px-1.5 py-0.2 rounded-full ${
                        active
                          ? 'bg-[#052E16] text-[#FACC15]'
                          : 'bg-[#26262C] text-[#E4E4E7]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Primary Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNewInvoice()}
              className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#22C55E]/70 bg-[#052E16] text-xs font-semibold text-[#FACC15] hover:bg-[#14532D]"
              title="Crear un comprobante nuevo"
            >
              <FilePlus2 size={15} />
              <span className="hidden sm:inline">Nuevo</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveInvoice()}
              className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-xs font-bold hover:bg-[#166534]"
            >
              <Save size={15} />
              <span>Guardar</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="btn-press cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] text-[#FACC15] border border-[#FACC15]/80 text-xs font-bold hover:bg-[#166534]"
            >
              <Printer size={15} />
              <span className="hidden sm:inline">Imprimir / PDF</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden border-t border-[#26262C] px-3 py-2 flex items-center gap-1.5 overflow-x-auto bg-[#0A0A0D]">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border ${
                  active
                    ? 'bg-[#15803D] text-[#FACC15] border-[#FACC15]/80'
                    : 'text-[#D4D4D8] bg-[#141418] border-[#26262C]'
                }`}
              >
                <Icon size={13} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </header>

      {/* Save Toast Banner */}
      {saveBanner && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-[#15803D] text-[#FACC15] border border-[#FACC15] text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg">
          <Check size={15} />
          <span>{saveBanner}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'editor' && (
          <div>
            {/* Mobile Toggle Form / Preview */}
            <div className="no-print xl:hidden mb-4 flex items-center gap-2 bg-[#0D0D10] p-1.5 rounded-xl border border-[#26262C]">
              <button
                type="button"
                onClick={() => setMobileView('form')}
                className={`cursor-pointer flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border ${
                  mobileView === 'form'
                    ? 'bg-[#15803D] text-[#FACC15] border-[#FACC15]/80'
                    : 'text-[#D4D4D8] border-transparent'
                }`}
              >
                <PenLine size={14} />
                <span>Editor</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileView('preview')}
                className={`cursor-pointer flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border ${
                  mobileView === 'preview'
                    ? 'bg-[#15803D] text-[#FACC15] border-[#FACC15]/80'
                    : 'text-[#D4D4D8] border-transparent'
                }`}
              >
                <Eye size={14} />
                <span>Vista Previa A4</span>
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left: Editor Form */}
              <div
                className={`no-print xl:col-span-6 ${
                  mobileView === 'form' ? 'block' : 'hidden xl:block'
                }`}
              >
                <InvoiceEditor
                  invoice={currentInvoice}
                  catalog={catalog}
                  clients={clients}
                  onChange={setCurrentInvoice}
                  onSaveDefaultIssuer={handleSaveDefaultIssuer}
                  onSaveClient={handleSaveClientFromEditor}
                />
              </div>

              {/* Right: Live A4 Preview (Always printed!) */}
              <div
                className={`print-only-container xl:col-span-6 xl:sticky xl:top-20 ${
                  mobileView === 'preview' ? 'block' : 'hidden xl:block'
                }`}
              >
                <div className="no-print flex items-center justify-between mb-2.5 px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                    Vista Previa en Vivo (Formato A4)
                  </span>
                  <span className="text-[11px] text-[#A1A1AA]">
                    Listo para imprimir o guardar como PDF
                  </span>
                </div>
                <InvoicePreview invoice={currentInvoice} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="no-print">
            <InvoiceHistoryView
              invoices={invoices}
              onEdit={handleEditFromHistory}
              onDuplicate={handleDuplicateFromHistory}
              onConvertToInvoice={handleConvertToInvoice}
              onPrintInvoice={handlePrintFromHistory}
              onUpdateStatus={(id, status) =>
                setInvoices((prev) =>
                  prev.map((inv) =>
                    inv.id === id
                      ? { ...inv, status, updatedAt: new Date().toISOString() }
                      : inv
                  )
                )
              }
              onDelete={(id) =>
                setInvoices((prev) => prev.filter((inv) => inv.id !== id))
              }
              onImportBackup={(imported) => {
                setInvoices((prev) => {
                  const map = new Map(prev.map((i) => [i.id, i]))
                  imported.forEach((item) => map.set(item.id, item))
                  return Array.from(map.values())
                })
                showBanner(`Importados ${imported.length} comprobantes`)
              }}
            />
          </div>
        )}

        {activeTab === 'catalog' && (
          <div className="no-print">
            <CatalogManagerView catalog={catalog} onChangeCatalog={setCatalog} />
          </div>
        )}

        {activeTab === 'clients' && (
          <div className="no-print">
            <ClientsView
              clients={clients}
              invoices={invoices}
              onChangeClients={setClients}
              onCreateInvoiceForClient={handleCreateInvoiceForClient}
            />
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="no-print">
            <DashboardView
              invoices={invoices}
              onQuickCreateTrade={(tradeId) => handleNewInvoice(tradeId)}
            />
          </div>
        )}
      </main>

      {/* Footer (hidden on print) */}
      <footer className="no-print border-t border-[#26262C] bg-[#0A0A0D] mt-8">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A1A1AA]">
          <span>FacturaPro · Sistema de Facturación Multi-Rubro</span>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#052E16] border border-[#22C55E]/60 text-[#FACC15]">
            <Code2 size={13} className="text-[#FACC15]" />
            <span>
              Dev <strong className="font-semibold text-[#FEF08A]">Ezequiel Luis Lucca</strong>
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
