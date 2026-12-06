export type TradeId =
  | 'electricista'
  | 'plomero'
  | 'albanil'
  | 'tecnico-celulares'
  | 'mecanico'
  | 'dev-web'
  | 'dev-sistemas'
  | 'general';

export type DocumentKind = 'FACTURA' | 'PRESUPUESTO' | 'RECIBO';
export type InvoiceLetter = 'A' | 'B' | 'C' | 'X';
export type InvoiceStatus = 'borrador' | 'emitida' | 'pagada' | 'vencida';
export type InvoiceTemplate = 'corporativa' | 'minimal' | 'tecnica';
export type CurrencyCode = 'ARS' | 'USD' | 'EUR' | 'MXN' | 'CLP' | 'COP';

export interface TradeExtraField {
  key: string;
  label: string;
  placeholder: string;
}

export interface ServiceCatalogItem {
  id: string;
  tradeId: TradeId;
  name: string;
  description: string;
  unit: string;
  defaultPrice: number;
  category: string;
}

export interface TradeDefinition {
  id: TradeId;
  name: string;
  shortName: string;
  tagline: string;
  accentColor: string;
  bgSoft: string;
  textColor: string;
  borderColor: string;
  extraFields: TradeExtraField[];
  defaultWarranty: string;
  defaultNotes: string;
}

export interface IssuerProfile {
  businessName: string;
  ownerName: string;
  taxId: string;
  taxCondition: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  bankInfo: string;
  logoText: string;
  logoDataUrl?: string;
}

export interface ClientInfo {
  id?: string;
  name: string;
  taxId: string;
  taxCondition: string;
  phone: string;
  email: string;
  address: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  details?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  itemType?: 'mano-obra' | 'materiales' | 'servicio';
}

export interface InvoiceDocument {
  id: string;
  documentKind: DocumentKind;
  letter: InvoiceLetter;
  pointOfSale: string;
  number: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  tradeId: TradeId;
  currency: CurrencyCode;
  taxRate: number;
  globalDiscountPercent: number;
  template: InvoiceTemplate;
  issuer: IssuerProfile;
  client: ClientInfo;
  extraFields: Record<string, string>;
  items: InvoiceLineItem[];
  warranty: string;
  paymentMethod: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedClient extends ClientInfo {
  id: string;
  notes?: string;
  createdAt: string;
}
