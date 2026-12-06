import { DEFAULT_CATALOG_ITEMS, DEFAULT_ISSUER, TRADES } from '../data/trades'
import type {
  InvoiceDocument,
  IssuerProfile,
  SavedClient,
  ServiceCatalogItem,
  TradeId,
} from '../types/invoice'
import { addDaysISO, generateId, getTodayISO } from './invoiceMath'

const KEYS = {
  INVOICES: 'facturapro_invoices_v1',
  CLIENTS: 'facturapro_clients_v1',
  CATALOG: 'facturapro_catalog_v1',
  ISSUER: 'facturapro_issuer_v1',
  COUNTER: 'facturapro_counter_v1',
}

const hasStorage = typeof localStorage !== 'undefined'

export function loadIssuer(): IssuerProfile {
  if (!hasStorage) return DEFAULT_ISSUER
  try {
    const raw = localStorage.getItem(KEYS.ISSUER)
    if (raw) return { ...DEFAULT_ISSUER, ...JSON.parse(raw) }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_ISSUER
}

export function saveIssuer(issuer: IssuerProfile): void {
  if (hasStorage) localStorage.setItem(KEYS.ISSUER, JSON.stringify(issuer))
}

export function loadCatalog(): ServiceCatalogItem[] {
  if (!hasStorage) return DEFAULT_CATALOG_ITEMS
  try {
    const raw = localStorage.getItem(KEYS.CATALOG)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CATALOG_ITEMS
}

export function saveCatalog(items: ServiceCatalogItem[]): void {
  if (hasStorage) localStorage.setItem(KEYS.CATALOG, JSON.stringify(items))
}

export function loadClients(): SavedClient[] {
  if (hasStorage) {
    try {
      const raw = localStorage.getItem(KEYS.CLIENTS)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) return parsed
      }
    } catch {
      // ignore
    }
  }
  return [
    {
      id: 'cli_demo_1',
      name: 'Comercial del Sur S.R.L.',
      taxId: '30-71458923-5',
      taxCondition: 'Responsable Inscripto',
      phone: '+54 9 11 4823-9901',
      email: 'administracion@comercialdelsur.com',
      address: 'Av. Belgrano 2150, CABA',
      createdAt: getTodayISO(),
    },
    {
      id: 'cli_demo_2',
      name: 'María Laura Gómez',
      taxId: '27-31894512-9',
      taxCondition: 'Consumidor Final',
      phone: '+54 9 11 6320-4418',
      email: 'mlgomez@gmail.com',
      address: 'Calle Mitre 842, Ramos Mejía',
      createdAt: getTodayISO(),
    },
  ]
}

export function saveClients(clients: SavedClient[]): void {
  if (hasStorage) localStorage.setItem(KEYS.CLIENTS, JSON.stringify(clients))
}

export function loadInvoices(): InvoiceDocument[] {
  if (!hasStorage) return []
  try {
    const raw = localStorage.getItem(KEYS.INVOICES)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // ignore
  }
  return []
}

export function saveInvoices(invoices: InvoiceDocument[]): void {
  if (hasStorage) localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices))
}

export function getNextInvoiceNumber(existingInvoices: InvoiceDocument[]): string {
  const savedCounter = hasStorage ? Number(localStorage.getItem(KEYS.COUNTER) || '0') : 0
  const maxExisting = existingInvoices.reduce((max, inv) => {
    const num = parseInt(inv.number, 10)
    return Number.isFinite(num) && num > max ? num : max
  }, 0)
  const next = Math.max(savedCounter, maxExisting) + 1
  return String(next).padStart(8, '0')
}

export function bumpInvoiceCounter(currentNumber: string): void {
  if (!hasStorage) return
  const num = parseInt(currentNumber, 10)
  if (Number.isFinite(num)) {
    const saved = Number(localStorage.getItem(KEYS.COUNTER) || '0')
    if (num > saved) {
      localStorage.setItem(KEYS.COUNTER, String(num))
    }
  }
}

export function createBlankInvoice(
  tradeId: TradeId = 'electricista',
  issuer: IssuerProfile = loadIssuer(),
  nextNumber = '00000001'
): InvoiceDocument {
  const today = getTodayISO()
  const trade = TRADES[tradeId]
  return {
    id: generateId('inv'),
    documentKind: 'FACTURA',
    letter: 'C',
    pointOfSale: '0001',
    number: nextNumber,
    issueDate: today,
    dueDate: addDaysISO(today, 15),
    status: 'borrador',
    tradeId,
    currency: 'ARS',
    taxRate: 0,
    globalDiscountPercent: 0,
    template: 'corporativa',
    issuer: { ...issuer },
    client: {
      name: '',
      taxId: '',
      taxCondition: 'Consumidor Final',
      phone: '',
      email: '',
      address: '',
    },
    extraFields: {},
    items: [
      {
        id: generateId('item'),
        description: '',
        details: '',
        quantity: 1,
        unit: 'serv.',
        unitPrice: 0,
        discountPercent: 0,
        itemType: 'servicio',
      },
    ],
    warranty: trade.defaultWarranty,
    paymentMethod: 'Transferencia Bancaria / Efectivo',
    notes: trade.defaultNotes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}
