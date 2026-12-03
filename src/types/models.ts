export type ThemeMode = 'light' | 'dark' | 'system';

export type PaymentMethod = 'cash' | 'credit' | 'partial';
export type CollectionPaymentType = 'cash' | 'transfer' | 'cheque' | 'other';
export type InvoiceStatus = 'draft' | 'issued' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type ReceiptType = 'purchase' | 'consignment' | 'additional' | 'adjustment';

export type InventoryMovementType =
  | 'receive'
  | 'sale'
  | 'customer_return'
  | 'factory_return'
  | 'damage'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'invoice_cancel';

export interface DistributorProfile {
  id: string;
  fullName: string;
  phone: string;
  governorate: string;
  area: string;
  address: string;
  businessName?: string;
  avatarDataUrl?: string;
  pin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Factory {
  id: string;
  name: string;
  phone: string;
  governorate: string;
  area: string;
  address: string;
  logoDataUrl?: string;
  extraInfo?: string;
  notes?: string;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  code: string;
  category: string;
  factoryId: string;
  imageDataUrl?: string;
  baseUnitName: string; // e.g., كيس
  secondaryUnitName: string; // e.g., كرتون
  unitsPerSecondary: number; // e.g., 12
  baseUnitPrice: number; // price per كيس
  secondaryUnitPrice: number; // price per كرتون
  baseUnitCost?: number; // optional cost per كيس
  lowStockThreshold: number; // in base units
  currentStockBaseUnits: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  governorate: string;
  area: string;
  address: string;
  openingBalance: number;
  creditLimit?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockReceiptItem {
  id: string;
  productId: string;
  productName: string;
  unitType: 'base' | 'secondary';
  unitName: string;
  quantity: number;
  baseQuantity: number;
  unitCost?: number;
  totalCost?: number;
}

export interface StockReceipt {
  id: string;
  idempotencyKey: string;
  receiptNumber: string;
  factoryId: string;
  factoryName: string;
  factoryDocNumber?: string;
  receiptType: ReceiptType;
  date: string;
  items: StockReceiptItem[];
  totalBaseUnits: number;
  totalCost: number;
  notes?: string;
  createdAt: string;
}

export interface InvoiceIdentitySnapshot {
  factoryName: string;
  factoryPhone: string;
  factoryAddress: string;
  factoryLogoDataUrl?: string;
  distributorName: string;
  distributorPhone: string;
  distributorBusinessName?: string;
}

export interface SalesInvoiceItem {
  id: string;
  productId: string;
  productName: string;
  unitType: 'base' | 'secondary';
  unitName: string;
  quantity: number;
  baseQuantity: number;
  unitPrice: number;
  originalUnitPrice: number;
  discount: number;
  lineTotal: number;
  unitCostSnapshot?: number;
}

export interface SalesInvoice {
  id: string;
  idempotencyKey: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  factoryId?: string;
  identitySnapshot: InvoiceIdentitySnapshot;
  date: string;
  items: SalesInvoiceItem[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  remainingAmount: number;
  paymentMethod: PaymentMethod;
  status: InvoiceStatus;
  paymentStatus: PaymentStatus;
  cancelReason?: string;
  cancelledAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  idempotencyKey: string;
  voucherNumber: string;
  customerId: string;
  customerName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amount: number;
  paymentType: CollectionPaymentType;
  referenceNumber?: string;
  date: string;
  balanceBefore: number;
  balanceAfter: number;
  notes?: string;
  createdAt: string;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  type: InventoryMovementType;
  quantityDeltaBaseUnits: number; // positive for in, negative for out
  balanceAfterBaseUnits: number;
  referenceId: string;
  referenceNumber: string;
  reason: string;
  date: string;
  createdAt: string;
}

export interface CustomerLedgerEntry {
  id: string;
  customerId: string;
  type: 'opening' | 'invoice' | 'payment' | 'return' | 'invoice_cancel' | 'adjustment';
  referenceId: string;
  referenceNumber: string;
  description: string;
  debit: number; // increases debt
  credit: number; // decreases debt
  balanceAfter: number;
  date: string;
  createdAt: string;
}

export interface CashLedgerEntry {
  id: string;
  type: 'invoice_cash' | 'collection' | 'refund' | 'expense';
  referenceId: string;
  referenceNumber: string;
  description: string;
  amount: number; // positive in, negative out
  date: string;
  createdAt: string;
}

export interface SalesReturn {
  id: string;
  idempotencyKey: string;
  returnNumber: string;
  customerId: string;
  customerName: string;
  invoiceId?: string;
  invoiceNumber?: string;
  productId: string;
  productName: string;
  unitType: 'base' | 'secondary';
  unitName: string;
  quantity: number;
  baseQuantity: number;
  refundAmount: number;
  condition: 'resalable' | 'damaged';
  reason: string;
  date: string;
  createdAt: string;
}

export interface FactoryReturn {
  id: string;
  idempotencyKey: string;
  returnNumber: string;
  factoryId: string;
  factoryName: string;
  productId: string;
  productName: string;
  unitType: 'base' | 'secondary';
  unitName: string;
  quantity: number;
  baseQuantity: number;
  reason: string;
  date: string;
  createdAt: string;
}

export interface DamagedProduct {
  id: string;
  idempotencyKey: string;
  damageNumber: string;
  productId: string;
  productName: string;
  unitType: 'base' | 'secondary';
  unitName: string;
  quantity: number;
  baseQuantity: number;
  estimatedCost: number;
  reason: string;
  notes?: string;
  date: string;
  createdAt: string;
}

export interface PrintSettings {
  paperWidth: '58mm' | '80mm';
  copies: number;
  autoPrint: boolean;
  showLogo: boolean;
  showFactoryInfo: boolean;
  showDistributorInfo: boolean;
  footerText: string;
  defaultPrinterName?: string;
  connectedPrinter?: string;
}

export interface CurrencySettings {
  name: string;
  code: string;
  symbol: string;
  decimals: number;
}

export interface AppSettings {
  theme: ThemeMode;
  language: 'ar';
  currency: CurrencySettings;
  invoicePrefix: string;
  allowNegativeStock: boolean;
  print: PrintSettings;
  lastBackupAt?: string;
  onboardingCompleted: boolean;
  isLoggedIn: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  read: boolean;
  createdAt: string;
}

export interface SyncOutboxItem {
  id: string;
  idempotencyKey: string;
  entityType: string;
  action: string;
  status: 'pending' | 'synced' | 'failed';
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface AppDatabase {
  version: number;
  distributor: DistributorProfile | null;
  factories: Factory[];
  products: Product[];
  customers: Customer[];
  stockReceipts: StockReceipt[];
  invoices: SalesInvoice[];
  payments: Payment[];
  inventoryMovements: InventoryMovement[];
  customerLedger: CustomerLedgerEntry[];
  cashLedger: CashLedgerEntry[];
  salesReturns: SalesReturn[];
  factoryReturns: FactoryReturn[];
  damagedProducts: DamagedProduct[];
  notifications: NotificationItem[];
  syncOutbox: SyncOutboxItem[];
  auditLogs: AuditLogItem[];
  settings: AppSettings;
}

