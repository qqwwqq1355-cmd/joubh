import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  AppDatabase,
  AppSettings,
  Customer,
  DistributorProfile,
  Factory,
  Payment,
  PaymentMethod,
  Product,
  ReceiptType,
  SalesInvoice,
  SalesInvoiceItem,
  StockReceipt,
  StockReceiptItem,
  CollectionPaymentType
} from '../types/models';
import {
  computePaymentStatus,
  generateDocNumber,
  generateId,
  roundMoney,
  toBaseUnits
} from '../logic/finance';

const STORAGE_KEY = 'joubh_distributor_db_v1';

export function createEmptyDatabase(): AppDatabase {
  return {
    version: 1,
    distributor: null,
    factories: [],
    products: [],
    customers: [],
    stockReceipts: [],
    invoices: [],
    payments: [],
    inventoryMovements: [],
    customerLedger: [],
    cashLedger: [],
    salesReturns: [],
    factoryReturns: [],
    damagedProducts: [],
    notifications: [],
    syncOutbox: [],
    auditLogs: [],
    settings: {
      theme: 'system',
      language: 'ar',
      currency: {
        name: 'ريال يمني',
        code: 'YER',
        symbol: 'ريال',
        decimals: 0
      },
      invoicePrefix: 'INV',
      allowNegativeStock: false,
      print: {
        paperWidth: '58mm',
        copies: 1,
        autoPrint: false,
        showLogo: true,
        showFactoryInfo: true,
        showDistributorInfo: true,
        footerText: 'شكراً لتعاملكم معنا - نتمنى لكم يوماً سعيداً'
      },
      onboardingCompleted: false,
      isLoggedIn: false
    }
  };
}

function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyDatabase();
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      return createEmptyDatabase();
    }
    return { ...createEmptyDatabase(), ...parsed };
  } catch {
    return createEmptyDatabase();
  }
}

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface AppContextValue {
  db: AppDatabase;
  isOnline: boolean;
  toast: { message: string; type: 'success' | 'danger' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'danger' | 'info') => void;
  getCustomerBalance: (customerId: string) => number;
  saveDistributor: (profile: Omit<DistributorProfile, 'id' | 'createdAt' | 'updatedAt'>) => void;
  saveFactory: (factory: Omit<Factory, 'id' | 'createdAt' | 'updatedAt'>, id?: string) => Factory;
  deleteFactory: (id: string) => void;
  saveProduct: (
    product: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'currentStockBaseUnits'>,
    id?: string
  ) => Product;
  deleteProduct: (id: string) => ActionResult;
  saveCustomer: (
    customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>,
    id?: string
  ) => Customer;
  deleteCustomer: (id: string) => ActionResult;
  deleteStockReceipt: (receiptId: string) => ActionResult;
  deletePayment: (paymentId: string) => ActionResult;
  issueDraftInvoice: (invoiceId: string) => ActionResult<SalesInvoice>;
  deleteDraftInvoice: (invoiceId: string) => ActionResult;
  createStockReceipt: (payload: {
    factoryId: string;
    factoryDocNumber?: string;
    receiptType: ReceiptType;
    date: string;
    items: Array<{
      productId: string;
      unitType: 'base' | 'secondary';
      quantity: number;
      unitCost?: number;
    }>;
    notes?: string;
  }) => ActionResult<StockReceipt>;
  createInvoice: (payload: {
    customerId: string;
    factoryId?: string;
    date: string;
    items: Array<{
      productId: string;
      unitType: 'base' | 'secondary';
      quantity: number;
      unitPrice: number;
      discount: number;
    }>;
    discount: number;
    paymentMethod: PaymentMethod;
    paidAmount: number;
    asDraft?: boolean;
    notes?: string;
  }) => ActionResult<SalesInvoice>;
  cancelInvoice: (invoiceId: string, reason: string) => ActionResult;
  recordPayment: (payload: {
    customerId: string;
    invoiceId?: string;
    amount: number;
    paymentType: CollectionPaymentType;
    referenceNumber?: string;
    date: string;
    notes?: string;
  }) => ActionResult<Payment>;
  recordSalesReturn: (payload: {
    customerId: string;
    invoiceId?: string;
    productId: string;
    unitType: 'base' | 'secondary';
    quantity: number;
    refundAmount: number;
    condition: 'resalable' | 'damaged';
    reason: string;
  }) => ActionResult;
  recordFactoryReturn: (payload: {
    factoryId: string;
    productId: string;
    unitType: 'base' | 'secondary';
    quantity: number;
    reason: string;
  }) => ActionResult;
  recordDamage: (payload: {
    productId: string;
    unitType: 'base' | 'secondary';
    quantity: number;
    reason: string;
    notes?: string;
  }) => ActionResult;
  updateSettings: (patch: Partial<AppSettings>) => void;
  markAllNotificationsRead: () => void;
  syncPendingOutbox: () => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => ActionResult;
  loadSampleData: () => void;
  resetDatabase: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'danger' | 'info' } | null>(
    null
  );

  // Persist DB to localStorage (Offline-First)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
  }, [db]);

  // Apply Theme
  useEffect(() => {
    const applyTheme = () => {
      const mode = db.settings.theme;
      if (mode === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
      } else {
        document.documentElement.setAttribute('data-theme', mode);
      }
    };
    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [db.settings.theme]);

  // Online / Offline listener
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'danger' | 'info' = 'success') => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3000);
    },
    []
  );

  const getCustomerBalance = useCallback(
    (customerId: string): number => {
      const entries = db.customerLedger.filter((e) => e.customerId === customerId);
      if (entries.length === 0) {
        const cust = db.customers.find((c) => c.id === customerId);
        return cust ? cust.openingBalance : 0;
      }
      return entries[entries.length - 1].balanceAfter;
    },
    [db.customerLedger, db.customers]
  );

  const saveDistributor = useCallback(
    (profile: Omit<DistributorProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        distributor: prev.distributor
          ? { ...prev.distributor, ...profile, updatedAt: now }
          : { ...profile, id: generateId(), createdAt: now, updatedAt: now },
        settings: { ...prev.settings, isLoggedIn: true, onboardingCompleted: true }
      }));
      showToast('تم حفظ بيانات الموزع بنجاح');
    },
    [showToast]
  );

  const saveFactory = useCallback(
    (factory: Omit<Factory, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Factory => {
      const now = new Date().toISOString();
      const newObj: Factory = {
        ...factory,
        id: id || generateId(),
        createdAt: now,
        updatedAt: now
      };
      setDb((prev) => {
        const exists = prev.factories.some((f) => f.id === newObj.id);
        const factories = exists
          ? prev.factories.map((f) => (f.id === newObj.id ? { ...f, ...factory, updatedAt: now } : f))
          : [...prev.factories, { ...newObj, isDefault: prev.factories.length === 0 }];
        return { ...prev, factories };
      });
      showToast(id ? 'تم تحديث بيانات المصنع' : 'تم إضافة المصنع بنجاح');
      return newObj;
    },
    [showToast]
  );

  const deleteFactory = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        factories: prev.factories.filter((f) => f.id !== id)
      }));
      showToast('تم حذف المصنع', 'info');
    },
    [showToast]
  );

  const saveProduct = useCallback(
    (
      product: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'currentStockBaseUnits'>,
      id?: string
    ): Product => {
      const now = new Date().toISOString();
      const created: Product = {
        ...product,
        id: id || generateId(),
        currentStockBaseUnits: 0,
        createdAt: now,
        updatedAt: now
      };
      setDb((prev) => {
        const exists = prev.products.some((p) => p.id === created.id);
        const products = exists
          ? prev.products.map((p) =>
              p.id === created.id ? { ...p, ...product, updatedAt: now } : p
            )
          : [...prev.products, created];
        return { ...prev, products };
      });
      showToast(id ? 'تم تحديث الصنف' : 'تم إضافة الصنف بنجاح');
      return created;
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (id: string): ActionResult => {
      const usedInInvoice = db.invoices.some(
        (inv) => inv.status === 'issued' && inv.items.some((it) => it.productId === id)
      );
      if (usedInInvoice) {
        return {
          ok: false,
          error: 'لا يمكن حذف الصنف لوجود فواتير صادرة مرتبطة به حفاظاً على دقة الحسابات'
        };
      }
      setDb((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id)
      }));
      showToast('تم حذف الصنف بنجاح', 'info');
      return { ok: true };
    },
    [db.invoices, showToast]
  );

  const saveCustomer = useCallback(
    (customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>, id?: string): Customer => {
      const now = new Date().toISOString();
      const created: Customer = {
        ...customer,
        id: id || generateId(),
        createdAt: now,
        updatedAt: now
      };
      setDb((prev) => {
        const exists = prev.customers.some((c) => c.id === created.id);
        if (exists) {
          return {
            ...prev,
            customers: prev.customers.map((c) =>
              c.id === created.id ? { ...c, ...customer, updatedAt: now } : c
            )
          };
        }
        const newLedger = [...prev.customerLedger];
        if (customer.openingBalance !== 0) {
          newLedger.push({
            id: generateId(),
            customerId: created.id,
            type: 'opening',
            referenceId: created.id,
            referenceNumber: 'OPEN',
            description: 'رصيد افتتاحي',
            debit: customer.openingBalance > 0 ? customer.openingBalance : 0,
            credit: customer.openingBalance < 0 ? Math.abs(customer.openingBalance) : 0,
            balanceAfter: customer.openingBalance,
            date: now,
            createdAt: now
          });
        }
        return {
          ...prev,
          customers: [...prev.customers, created],
          customerLedger: newLedger
        };
      });
      showToast(id ? 'تم تحديث بيانات العميل' : 'تم إضافة العميل بنجاح');
      return created;
    },
    [showToast]
  );

  const deleteCustomer = useCallback(
    (id: string): ActionResult => {
      const hasInvoices = db.invoices.some((i) => i.customerId === id && i.status === 'issued');
      const hasPayments = db.payments.some((p) => p.customerId === id);
      if (hasInvoices || hasPayments) {
        return {
          ok: false,
          error: 'لا يمكن حذف العميل لوجود فواتير أو تحصيلات مسجلة باسمه حفاظاً على دقة كشف الحساب'
        };
      }
      setDb((prev) => ({
        ...prev,
        customers: prev.customers.filter((c) => c.id !== id),
        customerLedger: prev.customerLedger.filter((e) => e.customerId !== id)
      }));
      showToast('تم حذف العميل بنجاح', 'info');
      return { ok: true };
    },
    [db.invoices, db.payments, showToast]
  );

  const deleteStockReceipt = useCallback(
    (receiptId: string): ActionResult => {
      const receipt = db.stockReceipts.find((r) => r.id === receiptId);
      if (!receipt) return { ok: false, error: 'السند غير موجود' };
      const now = new Date().toISOString();
      const updatedProducts = [...db.products];
      const newMovements = [...db.inventoryMovements];

      for (const item of receipt.items) {
        const idx = updatedProducts.findIndex((p) => p.id === item.productId);
        if (idx === -1) continue;
        const prod = updatedProducts[idx];
        const newStock = roundMoney(prod.currentStockBaseUnits - item.baseQuantity, 2);
        if (!db.settings.allowNegativeStock && newStock < 0) {
          return {
            ok: false,
            error: `لا يمكن إلغاء السند لأن جزءاً من "${prod.name}" تم بيعه بالفعل`
          };
        }
        updatedProducts[idx] = { ...prod, currentStockBaseUnits: newStock, updatedAt: now };
        newMovements.push({
          id: generateId(),
          productId: prod.id,
          productName: prod.name,
          type: 'adjustment_out',
          quantityDeltaBaseUnits: -item.baseQuantity,
          balanceAfterBaseUnits: newStock,
          referenceId: receipt.id,
          referenceNumber: receipt.receiptNumber,
          reason: `إلغاء وحذف سند الاستلام ${receipt.receiptNumber}`,
          date: now,
          createdAt: now
        });
      }

      setDb((prev) => ({
        ...prev,
        products: updatedProducts,
        stockReceipts: prev.stockReceipts.filter((r) => r.id !== receiptId),
        inventoryMovements: newMovements,
        auditLogs: [
          {
            id: generateId(),
            action: 'حذف سند استلام',
            details: `تم حذف السند ${receipt.receiptNumber} وعكس الكميات من المخزون`,
            createdAt: now
          },
          ...prev.auditLogs
        ]
      }));
      showToast(`تم حذف سند الاستلام ${receipt.receiptNumber} وعكس المخزون`, 'info');
      return { ok: true };
    },
    [db, showToast]
  );

  const deletePayment = useCallback(
    (paymentId: string): ActionResult => {
      const pay = db.payments.find((p) => p.id === paymentId);
      if (!pay) return { ok: false, error: 'سند القبض غير موجود' };
      const now = new Date().toISOString();
      const currentBal = getCustomerBalance(pay.customerId);
      const balAfter = roundMoney(currentBal + pay.amount, db.settings.currency.decimals);

      const updatedInvoices = db.invoices.map((inv) => {
        if (pay.invoiceId && inv.id === pay.invoiceId && inv.status === 'issued') {
          const newPaid = Math.max(0, roundMoney(inv.paidAmount - pay.amount, db.settings.currency.decimals));
          const newRem = Math.max(0, roundMoney(inv.total - newPaid, db.settings.currency.decimals));
          return {
            ...inv,
            paidAmount: newPaid,
            remainingAmount: newRem,
            paymentStatus: computePaymentStatus(inv.total, newPaid),
            updatedAt: now
          };
        }
        return inv;
      });

      setDb((prev) => ({
        ...prev,
        invoices: updatedInvoices,
        payments: prev.payments.filter((p) => p.id !== paymentId),
        customerLedger: [
          ...prev.customerLedger,
          {
            id: generateId(),
            customerId: pay.customerId,
            type: 'adjustment',
            referenceId: pay.id,
            referenceNumber: pay.voucherNumber,
            description: `إلغاء سند قبض ${pay.voucherNumber}`,
            debit: pay.amount,
            credit: 0,
            balanceAfter: balAfter,
            date: now,
            createdAt: now
          }
        ],
        cashLedger: [
          ...prev.cashLedger,
          {
            id: generateId(),
            type: 'refund',
            referenceId: pay.id,
            referenceNumber: pay.voucherNumber,
            description: `عكس تحصيل ملغى ${pay.voucherNumber} - ${pay.customerName}`,
            amount: -pay.amount,
            date: now,
            createdAt: now
          }
        ],
        auditLogs: [
          {
            id: generateId(),
            action: 'إلغاء سند قبض',
            details: `تم إلغاء السند ${pay.voucherNumber} بمبلغ ${pay.amount} وعكس رصيد العميل والنقدية`,
            createdAt: now
          },
          ...prev.auditLogs
        ]
      }));
      showToast(`تم إلغاء سند القبض ${pay.voucherNumber} وعكس الحسابات`, 'info');
      return { ok: true };
    },
    [db, getCustomerBalance, showToast]
  );

  const issueDraftInvoice = useCallback(
    (invoiceId: string): ActionResult<SalesInvoice> => {
      const inv = db.invoices.find((i) => i.id === invoiceId);
      if (!inv) return { ok: false, error: 'المسودة غير موجودة' };
      if (inv.status !== 'draft') return { ok: false, error: 'هذه الفاتورة ليست مسودة' };

      const now = new Date().toISOString();
      const updatedProducts = [...db.products];
      const newMovements = [...db.inventoryMovements];
      const newNotifications = [...db.notifications];

      for (const item of inv.items) {
        const prod = updatedProducts.find((p) => p.id === item.productId);
        if (!prod) return { ok: false, error: `الصنف "${item.productName}" غير موجود` };
        if (!db.settings.allowNegativeStock && prod.currentStockBaseUnits < item.baseQuantity) {
          return {
            ok: false,
            error: `المخزون غير كافٍ للصنف "${prod.name}". المتاح: ${prod.currentStockBaseUnits} ${prod.baseUnitName}`
          };
        }
      }

      for (const item of inv.items) {
        const idx = updatedProducts.findIndex((p) => p.id === item.productId);
        const prod = updatedProducts[idx];
        const newStock = roundMoney(prod.currentStockBaseUnits - item.baseQuantity, 2);
        updatedProducts[idx] = { ...prod, currentStockBaseUnits: newStock, updatedAt: now };

        newMovements.push({
          id: generateId(),
          productId: prod.id,
          productName: prod.name,
          type: 'sale',
          quantityDeltaBaseUnits: -item.baseQuantity,
          balanceAfterBaseUnits: newStock,
          referenceId: inv.id,
          referenceNumber: inv.invoiceNumber,
          reason: `اعتماد فاتورة للعميل ${inv.customerName}`,
          date: now,
          createdAt: now
        });

        if (newStock <= prod.lowStockThreshold) {
          newNotifications.unshift({
            id: generateId(),
            title: newStock <= 0 ? 'نفاد مخزون صنف' : 'انخفاض مخزون صنف',
            message: `الصنف "${prod.name}" وصل إلى ${newStock} ${prod.baseUnitName}`,
            type: newStock <= 0 ? 'danger' : 'warning',
            read: false,
            createdAt: now
          });
        }
      }

      const newCustomerLedger = [...db.customerLedger];
      const newCashLedger = [...db.cashLedger];
      const currentBal = getCustomerBalance(inv.customerId);
      const balAfterInvoice = roundMoney(currentBal + inv.total, db.settings.currency.decimals);

      newCustomerLedger.push({
        id: generateId(),
        customerId: inv.customerId,
        type: 'invoice',
        referenceId: inv.id,
        referenceNumber: inv.invoiceNumber,
        description: `فاتورة مبيعات ${inv.invoiceNumber}`,
        debit: inv.total,
        credit: 0,
        balanceAfter: balAfterInvoice,
        date: now,
        createdAt: now
      });

      if (inv.paidAmount > 0) {
        const balAfterPay = roundMoney(balAfterInvoice - inv.paidAmount, db.settings.currency.decimals);
        newCustomerLedger.push({
          id: generateId(),
          customerId: inv.customerId,
          type: 'payment',
          referenceId: inv.id,
          referenceNumber: inv.invoiceNumber,
          description: `دفعة نقدية مع الفاتورة ${inv.invoiceNumber}`,
          debit: 0,
          credit: inv.paidAmount,
          balanceAfter: balAfterPay,
          date: now,
          createdAt: now
        });

        newCashLedger.push({
          id: generateId(),
          type: 'invoice_cash',
          referenceId: inv.id,
          referenceNumber: inv.invoiceNumber,
          description: `مقبوضات فاتورة ${inv.invoiceNumber} - ${inv.customerName}`,
          amount: inv.paidAmount,
          date: now,
          createdAt: now
        });
      }

      const issuedInv: SalesInvoice = { ...inv, status: 'issued', date: now, updatedAt: now };

      setDb((prev) => ({
        ...prev,
        products: updatedProducts,
        invoices: prev.invoices.map((i) => (i.id === invoiceId ? issuedInv : i)),
        inventoryMovements: newMovements,
        customerLedger: newCustomerLedger,
        cashLedger: newCashLedger,
        notifications: newNotifications,
        auditLogs: [
          {
            id: generateId(),
            action: 'اعتماد مسودة فاتورة',
            details: `تم اعتماد الفاتورة ${inv.invoiceNumber} للعميل ${inv.customerName}`,
            createdAt: now
          },
          ...prev.auditLogs
        ]
      }));

      showToast(`تم اعتماد وإصدار الفاتورة ${inv.invoiceNumber} بنجاح`);
      return { ok: true, data: issuedInv };
    },
    [db, getCustomerBalance, showToast]
  );

  const deleteDraftInvoice = useCallback(
    (invoiceId: string): ActionResult => {
      const inv = db.invoices.find((i) => i.id === invoiceId);
      if (!inv) return { ok: false, error: 'الفاتورة غير موجودة' };
      if (inv.status === 'issued') {
        return { ok: false, error: 'لا يمكن حذف فاتورة صادرة؛ استخدم خيار الإلغاء لعكس الحسابات' };
      }
      setDb((prev) => ({
        ...prev,
        invoices: prev.invoices.filter((i) => i.id !== invoiceId)
      }));
      showToast(`تم حذف الفاتورة ${inv.invoiceNumber}`, 'info');
      return { ok: true };
    },
    [db.invoices, showToast]
  );

  const createStockReceipt: AppContextValue['createStockReceipt'] = useCallback(
    (payload) => {
      if (payload.items.length === 0) {
        return { ok: false, error: 'يرجى إضافة صنف واحد على الأقل' };
      }
      const factory = db.factories.find((f) => f.id === payload.factoryId);
      if (!factory) {
        return { ok: false, error: 'يرجى اختيار المصنع' };
      }
      const now = new Date().toISOString();
      const receiptId = generateId();
      const idempotencyKey = generateId();
      const receiptNumber = generateDocNumber('RCV', db.stockReceipts.length);

      const receiptItems: StockReceiptItem[] = [];
      let totalBaseUnits = 0;
      let totalCost = 0;

      const updatedProducts = [...db.products];
      const newMovements = [...db.inventoryMovements];

      for (const item of payload.items) {
        const pIdx = updatedProducts.findIndex((p) => p.id === item.productId);
        if (pIdx === -1) continue;
        const prod = updatedProducts[pIdx];
        const baseQty = toBaseUnits(item.quantity, item.unitType, prod.unitsPerSecondary);
        const unitName = item.unitType === 'secondary' ? prod.secondaryUnitName : prod.baseUnitName;
        const lineCost = item.unitCost ? roundMoney(item.unitCost * item.quantity, 2) : 0;

        receiptItems.push({
          id: generateId(),
          productId: prod.id,
          productName: prod.name,
          unitType: item.unitType,
          unitName,
          quantity: item.quantity,
          baseQuantity: baseQty,
          unitCost: item.unitCost,
          totalCost: lineCost
        });

        totalBaseUnits = roundMoney(totalBaseUnits + baseQty, 2);
        totalCost = roundMoney(totalCost + lineCost, 2);

        const newStock = roundMoney(prod.currentStockBaseUnits + baseQty, 2);
        updatedProducts[pIdx] = { ...prod, currentStockBaseUnits: newStock, updatedAt: now };

        newMovements.push({
          id: generateId(),
          productId: prod.id,
          productName: prod.name,
          type: 'receive',
          quantityDeltaBaseUnits: baseQty,
          balanceAfterBaseUnits: newStock,
          referenceId: receiptId,
          referenceNumber: receiptNumber,
          reason: `استلام من ${factory.name}`,
          date: payload.date,
          createdAt: now
        });
      }

      const receipt: StockReceipt = {
        id: receiptId,
        idempotencyKey,
        receiptNumber,
        factoryId: factory.id,
        factoryName: factory.name,
        factoryDocNumber: payload.factoryDocNumber,
        receiptType: payload.receiptType,
        date: payload.date,
        items: receiptItems,
        totalBaseUnits,
        totalCost,
        notes: payload.notes,
        createdAt: now
      };

      setDb((prev) => ({
        ...prev,
        products: updatedProducts,
        stockReceipts: [receipt, ...prev.stockReceipts],
        inventoryMovements: newMovements,
        notifications: [
          {
            id: generateId(),
            title: 'استلام بضاعة',
            message: `تم اعتماد سند الاستلام ${receiptNumber} من ${factory.name} (${totalBaseUnits} وحدة أساسية)`,
            type: 'success',
            read: false,
            createdAt: now
          },
          ...prev.notifications
        ],
        syncOutbox: [
          {
            id: generateId(),
            idempotencyKey,
            entityType: 'StockReceipt',
            action: 'CREATE',
            status: 'pending',
            createdAt: now
          },
          ...prev.syncOutbox
        ]
      }));

      showToast(`تم اعتماد سند الاستلام ${receiptNumber} وتحديث المخزون`);
      return { ok: true, data: receipt };
    },
    [db, showToast]
  );

  const createInvoice: AppContextValue['createInvoice'] = useCallback(
    (payload) => {
      if (payload.items.length === 0) {
        return { ok: false, error: 'يرجى إضافة صنف واحد على الأقل للفاتورة' };
      }
      const customer = db.customers.find((c) => c.id === payload.customerId);
      if (!customer) {
        return { ok: false, error: 'يرجى اختيار العميل' };
      }

      const now = new Date().toISOString();
      const invoiceId = generateId();
      const idempotencyKey = generateId();
      const invoiceNumber = generateDocNumber(db.settings.invoicePrefix || 'INV', db.invoices.length);

      const updatedProducts = [...db.products];
      const invoiceItems: SalesInvoiceItem[] = [];
      let subtotal = 0;

      for (const item of payload.items) {
        const pIdx = updatedProducts.findIndex((p) => p.id === item.productId);
        if (pIdx === -1) return { ok: false, error: 'صنف غير موجود' };
        const prod = updatedProducts[pIdx];
        const baseQty = toBaseUnits(item.quantity, item.unitType, prod.unitsPerSecondary);

        if (!payload.asDraft && !db.settings.allowNegativeStock && prod.currentStockBaseUnits < baseQty) {
          return {
            ok: false,
            error: `المخزون غير كافٍ للصنف "${prod.name}". المتاح: ${prod.currentStockBaseUnits} ${prod.baseUnitName}`
          };
        }

        const unitName = item.unitType === 'secondary' ? prod.secondaryUnitName : prod.baseUnitName;
        const originalUnitPrice =
          item.unitType === 'secondary' ? prod.secondaryUnitPrice : prod.baseUnitPrice;
        const lineTotal = Math.max(
          0,
          roundMoney(item.quantity * item.unitPrice - item.discount, db.settings.currency.decimals)
        );
        subtotal = roundMoney(subtotal + lineTotal, db.settings.currency.decimals);

        invoiceItems.push({
          id: generateId(),
          productId: prod.id,
          productName: prod.name,
          unitType: item.unitType,
          unitName,
          quantity: item.quantity,
          baseQuantity: baseQty,
          unitPrice: item.unitPrice,
          originalUnitPrice,
          discount: item.discount,
          lineTotal,
          unitCostSnapshot: prod.baseUnitCost
        });
      }

      const total = Math.max(0, roundMoney(subtotal - payload.discount, db.settings.currency.decimals));
      let paidAmount = 0;
      if (payload.paymentMethod === 'cash') {
        paidAmount = total;
      } else if (payload.paymentMethod === 'credit') {
        paidAmount = 0;
      } else {
        paidAmount = Math.min(total, Math.max(0, roundMoney(payload.paidAmount, db.settings.currency.decimals)));
      }
      const remainingAmount = Math.max(0, roundMoney(total - paidAmount, db.settings.currency.decimals));
      const paymentStatus = computePaymentStatus(total, paidAmount);

      const factory =
        db.factories.find((f) => f.id === payload.factoryId) ||
        db.factories.find((f) => f.isDefault) ||
        db.factories[0];

      const invoice: SalesInvoice = {
        id: invoiceId,
        idempotencyKey,
        invoiceNumber,
        customerId: customer.id,
        customerName: customer.shopName,
        customerPhone: customer.phone,
        factoryId: factory?.id,
        identitySnapshot: {
          factoryName: factory?.name || 'المصنع الرئيسي',
          factoryPhone: factory?.phone || '',
          factoryAddress: factory ? `${factory.governorate} - ${factory.area}` : '',
          factoryLogoDataUrl: factory?.logoDataUrl,
          distributorName: db.distributor?.fullName || 'الموزع',
          distributorPhone: db.distributor?.phone || '',
          distributorBusinessName: db.distributor?.businessName
        },
        date: payload.date,
        items: invoiceItems,
        subtotal,
        discount: payload.discount,
        total,
        paidAmount,
        remainingAmount,
        paymentMethod: payload.paymentMethod,
        status: payload.asDraft ? 'draft' : 'issued',
        paymentStatus,
        notes: payload.notes,
        createdAt: now,
        updatedAt: now
      };

      // Atomic state update
      const newMovements = [...db.inventoryMovements];
      const newNotifications = [...db.notifications];
      const newCustomerLedger = [...db.customerLedger];
      const newCashLedger = [...db.cashLedger];

      if (!payload.asDraft) {
        // Deduct stock
        for (const item of invoiceItems) {
          const pIdx = updatedProducts.findIndex((p) => p.id === item.productId);
          if (pIdx === -1) continue;
          const prod = updatedProducts[pIdx];
          const newStock = roundMoney(prod.currentStockBaseUnits - item.baseQuantity, 2);
          updatedProducts[pIdx] = { ...prod, currentStockBaseUnits: newStock, updatedAt: now };

          newMovements.push({
            id: generateId(),
            productId: prod.id,
            productName: prod.name,
            type: 'sale',
            quantityDeltaBaseUnits: -item.baseQuantity,
            balanceAfterBaseUnits: newStock,
            referenceId: invoiceId,
            referenceNumber: invoiceNumber,
            reason: `بيع للعميل ${customer.shopName}`,
            date: payload.date,
            createdAt: now
          });

          if (newStock <= prod.lowStockThreshold) {
            newNotifications.unshift({
              id: generateId(),
              title: newStock <= 0 ? 'نفاد مخزون صنف' : 'انخفاض مخزون صنف',
              message: `الصنف "${prod.name}" وصل إلى ${newStock} ${prod.baseUnitName}`,
              type: newStock <= 0 ? 'danger' : 'warning',
              read: false,
              createdAt: now
            });
          }
        }

        // Customer Ledger
        const currentBal = getCustomerBalance(customer.id);
        const balAfterInvoice = roundMoney(currentBal + total, db.settings.currency.decimals);
        newCustomerLedger.push({
          id: generateId(),
          customerId: customer.id,
          type: 'invoice',
          referenceId: invoiceId,
          referenceNumber: invoiceNumber,
          description: `فاتورة مبيعات ${invoiceNumber}`,
          debit: total,
          credit: 0,
          balanceAfter: balAfterInvoice,
          date: payload.date,
          createdAt: now
        });

        if (paidAmount > 0) {
          const balAfterPay = roundMoney(balAfterInvoice - paidAmount, db.settings.currency.decimals);
          newCustomerLedger.push({
            id: generateId(),
            customerId: customer.id,
            type: 'payment',
            referenceId: invoiceId,
            referenceNumber: invoiceNumber,
            description: `دفعة نقدية مع الفاتورة ${invoiceNumber}`,
            debit: 0,
            credit: paidAmount,
            balanceAfter: balAfterPay,
            date: payload.date,
            createdAt: now
          });

          newCashLedger.push({
            id: generateId(),
            type: 'invoice_cash',
            referenceId: invoiceId,
            referenceNumber: invoiceNumber,
            description: `مقبوضات فاتورة ${invoiceNumber} - ${customer.shopName}`,
            amount: paidAmount,
            date: payload.date,
            createdAt: now
          });
        }
      }

      setDb((prev) => ({
        ...prev,
        products: payload.asDraft ? prev.products : updatedProducts,
        invoices: [invoice, ...prev.invoices],
        inventoryMovements: newMovements,
        customerLedger: newCustomerLedger,
        cashLedger: newCashLedger,
        notifications: newNotifications,
        syncOutbox: [
          {
            id: generateId(),
            idempotencyKey,
            entityType: 'SalesInvoice',
            action: payload.asDraft ? 'DRAFT' : 'ISSUE',
            status: 'pending',
            createdAt: now
          },
          ...prev.syncOutbox
        ],
        auditLogs: [
          {
            id: generateId(),
            action: payload.asDraft ? 'حفظ مسودة فاتورة' : 'إصدار فاتورة',
            details: `${invoiceNumber} للعميل ${customer.shopName} بإجمالي ${total}`,
            createdAt: now
          },
          ...prev.auditLogs
        ]
      }));

      showToast(payload.asDraft ? `تم حفظ المسودة ${invoiceNumber}` : `تم إصدار الفاتورة ${invoiceNumber} بنجاح`);
      return { ok: true, data: invoice };
    },
    [db, getCustomerBalance, showToast]
  );

  const cancelInvoice: AppContextValue['cancelInvoice'] = useCallback(
    (invoiceId, reason) => {
      const inv = db.invoices.find((i) => i.id === invoiceId);
      if (!inv) return { ok: false, error: 'الفاتورة غير موجودة' };
      if (inv.status === 'cancelled') return { ok: false, error: 'الفاتورة ملغاة مسبقاً' };

      const now = new Date().toISOString();
      const updatedProducts = [...db.products];
      const newMovements = [...db.inventoryMovements];
      const newCustomerLedger = [...db.customerLedger];
      const newCashLedger = [...db.cashLedger];

      if (inv.status === 'issued') {
        // Restore stock
        for (const item of inv.items) {
          const pIdx = updatedProducts.findIndex((p) => p.id === item.productId);
          if (pIdx === -1) continue;
          const prod = updatedProducts[pIdx];
          const newStock = roundMoney(prod.currentStockBaseUnits + item.baseQuantity, 2);
          updatedProducts[pIdx] = { ...prod, currentStockBaseUnits: newStock, updatedAt: now };

          newMovements.push({
            id: generateId(),
            productId: prod.id,
            productName: prod.name,
            type: 'invoice_cancel',
            quantityDeltaBaseUnits: item.baseQuantity,
            balanceAfterBaseUnits: newStock,
            referenceId: inv.id,
            referenceNumber: inv.invoiceNumber,
            reason: `إلغاء فاتورة: ${reason}`,
            date: now,
            createdAt: now
          });
        }

        // Reverse remaining debt on customer ledger
        const currentBal = getCustomerBalance(inv.customerId);
        const balAfter = roundMoney(currentBal - inv.remainingAmount, db.settings.currency.decimals);
        if (inv.remainingAmount > 0) {
          newCustomerLedger.push({
            id: generateId(),
            customerId: inv.customerId,
            type: 'invoice_cancel',
            referenceId: inv.id,
            referenceNumber: inv.invoiceNumber,
            description: `عكس مديونية إلغاء فاتورة ${inv.invoiceNumber}: ${reason}`,
            debit: 0,
            credit: inv.remainingAmount,
            balanceAfter: balAfter,
            date: now,
            createdAt: now
          });
        }

        if (inv.paidAmount > 0) {
          newCashLedger.push({
            id: generateId(),
            type: 'refund',
            referenceId: inv.id,
            referenceNumber: inv.invoiceNumber,
            description: `استرداد نقدي لإلغاء فاتورة ${inv.invoiceNumber}`,
            amount: -inv.paidAmount,
            date: now,
            createdAt: now
          });
        }
      }

      setDb((prev) => ({
        ...prev,
        products: updatedProducts,
        invoices: prev.invoices.map((i) =>
          i.id === invoiceId
            ? { ...i, status: 'cancelled', cancelReason: reason, cancelledAt: now, updatedAt: now }
            : i
        ),
        inventoryMovements: newMovements,
        customerLedger: newCustomerLedger,
        cashLedger: newCashLedger,
        auditLogs: [
          {
            id: generateId(),
            action: 'إلغاء فاتورة',
            details: `تم إلغاء الفاتورة ${inv.invoiceNumber} السبب: ${reason}`,
            createdAt: now
          },
          ...prev.auditLogs
        ]
      }));

      showToast(`تم إلغاء الفاتورة ${inv.invoiceNumber} وعكس الحركات`, 'info');
      return { ok: true };
    },
    [db, getCustomerBalance, showToast]
  );

  const recordPayment: AppContextValue['recordPayment'] = useCallback(
    (payload) => {
      if (payload.amount <= 0) {
        return { ok: false, error: 'يجب إدخال مبلغ أكبر من الصفر' };
      }
      const customer = db.customers.find((c) => c.id === payload.customerId);
      if (!customer) return { ok: false, error: 'يرجى اختيار العميل' };

      const now = new Date().toISOString();
      const paymentId = generateId();
      const idempotencyKey = generateId();
      const voucherNumber = generateDocNumber('PAY', db.payments.length);

      const balanceBefore = getCustomerBalance(customer.id);
      const balanceAfter = roundMoney(balanceBefore - payload.amount, db.settings.currency.decimals);

      let linkedInvoiceNumber: string | undefined;
      const updatedInvoices = db.invoices.map((inv) => {
        if (payload.invoiceId && inv.id === payload.invoiceId && inv.status === 'issued') {
          linkedInvoiceNumber = inv.invoiceNumber;
          const newPaid = roundMoney(inv.paidAmount + payload.amount, db.settings.currency.decimals);
          const newRem = Math.max(0, roundMoney(inv.total - newPaid, db.settings.currency.decimals));
          return {
            ...inv,
            paidAmount: newPaid,
            remainingAmount: newRem,
            paymentStatus: computePaymentStatus(inv.total, newPaid),
            updatedAt: now
          };
        }
        return inv;
      });

      const payment: Payment = {
        id: paymentId,
        idempotencyKey,
        voucherNumber,
        customerId: customer.id,
        customerName: customer.shopName,
        invoiceId: payload.invoiceId,
        invoiceNumber: linkedInvoiceNumber,
        amount: payload.amount,
        paymentType: payload.paymentType,
        referenceNumber: payload.referenceNumber,
        date: payload.date,
        balanceBefore,
        balanceAfter,
        notes: payload.notes,
        createdAt: now
      };

      setDb((prev) => ({
        ...prev,
        invoices: updatedInvoices,
        payments: [payment, ...prev.payments],
        customerLedger: [
          ...prev.customerLedger,
          {
            id: generateId(),
            customerId: customer.id,
            type: 'payment',
            referenceId: paymentId,
            referenceNumber: voucherNumber,
            description: linkedInvoiceNumber
              ? `سند قبض ${voucherNumber} مقابل فاتورة ${linkedInvoiceNumber}`
              : `سند قبض ${voucherNumber} من الحساب`,
            debit: 0,
            credit: payload.amount,
            balanceAfter,
            date: payload.date,
            createdAt: now
          }
        ],
        cashLedger: [
          ...prev.cashLedger,
          {
            id: generateId(),
            type: 'collection',
            referenceId: paymentId,
            referenceNumber: voucherNumber,
            description: `تحصيل ${voucherNumber} من ${customer.shopName}`,
            amount: payload.amount,
            date: payload.date,
            createdAt: now
          }
        ],
        notifications: [
          {
            id: generateId(),
            title: 'تسجيل تحصيل',
            message: `تم تحصيل ${payload.amount} ${prev.settings.currency.symbol} من ${customer.shopName}`,
            type: 'success',
            read: false,
            createdAt: now
          },
          ...prev.notifications
        ],
        syncOutbox: [
          {
            id: generateId(),
            idempotencyKey,
            entityType: 'Payment',
            action: 'CREATE',
            status: 'pending',
            createdAt: now
          },
          ...prev.syncOutbox
        ]
      }));

      showToast(`تم تسجيل التحصيل وإصدار سند القبض ${voucherNumber}`);
      return { ok: true, data: payment };
    },
    [db, getCustomerBalance, showToast]
  );

  const recordSalesReturn: AppContextValue['recordSalesReturn'] = useCallback(
    (payload) => {
      const customer = db.customers.find((c) => c.id === payload.customerId);
      const product = db.products.find((p) => p.id === payload.productId);
      if (!customer || !product) return { ok: false, error: 'بيانات غير مكتملة' };

      const now = new Date().toISOString();
      const id = generateId();
      const returnNumber = generateDocNumber('RET', db.salesReturns.length);
      const baseQty = toBaseUnits(payload.quantity, payload.unitType, product.unitsPerSecondary);
      const unitName =
        payload.unitType === 'secondary' ? product.secondaryUnitName : product.baseUnitName;

      const updatedProducts = db.products.map((p) => {
        if (p.id === product.id && payload.condition === 'resalable') {
          return {
            ...p,
            currentStockBaseUnits: roundMoney(p.currentStockBaseUnits + baseQty, 2),
            updatedAt: now
          };
        }
        return p;
      });

      const newStock =
        updatedProducts.find((p) => p.id === product.id)?.currentStockBaseUnits ??
        product.currentStockBaseUnits;

      const balBefore = getCustomerBalance(customer.id);
      const balAfter = roundMoney(balBefore - payload.refundAmount, db.settings.currency.decimals);

      setDb((prev) => ({
        ...prev,
        products: updatedProducts,
        salesReturns: [
          {
            id,
            idempotencyKey: generateId(),
            returnNumber,
            customerId: customer.id,
            customerName: customer.shopName,
            invoiceId: payload.invoiceId,
            productId: product.id,
            productName: product.name,
            unitType: payload.unitType,
            unitName,
            quantity: payload.quantity,
            baseQuantity: baseQty,
            refundAmount: payload.refundAmount,
            condition: payload.condition,
            reason: payload.reason,
            date: now,
            createdAt: now
          },
          ...prev.salesReturns
        ],
        inventoryMovements:
          payload.condition === 'resalable'
            ? [
                ...prev.inventoryMovements,
                {
                  id: generateId(),
                  productId: product.id,
                  productName: product.name,
                  type: 'customer_return',
                  quantityDeltaBaseUnits: baseQty,
                  balanceAfterBaseUnits: newStock,
                  referenceId: id,
                  referenceNumber: returnNumber,
                  reason: `مرتجع صالح من ${customer.shopName}: ${payload.reason}`,
                  date: now,
                  createdAt: now
                }
              ]
            : prev.inventoryMovements,
        customerLedger: [
          ...prev.customerLedger,
          {
            id: generateId(),
            customerId: customer.id,
            type: 'return',
            referenceId: id,
            referenceNumber: returnNumber,
            description: `مرتجع مبيعات ${returnNumber} - ${product.name}`,
            debit: 0,
            credit: payload.refundAmount,
            balanceAfter: balAfter,
            date: now,
            createdAt: now
          }
        ]
      }));

      showToast(`تم تسجيل مرتجع العميل ${returnNumber}`);
      return { ok: true };
    },
    [db, getCustomerBalance, showToast]
  );

  const recordFactoryReturn: AppContextValue['recordFactoryReturn'] = useCallback(
    (payload) => {
      const factory = db.factories.find((f) => f.id === payload.factoryId);
      const product = db.products.find((p) => p.id === payload.productId);
      if (!factory || !product) return { ok: false, error: 'بيانات غير مكتملة' };

      const baseQty = toBaseUnits(payload.quantity, payload.unitType, product.unitsPerSecondary);
      if (!db.settings.allowNegativeStock && product.currentStockBaseUnits < baseQty) {
        return { ok: false, error: 'الكمية المراد إرجاعها أكبر من المخزون المتاح' };
      }

      const now = new Date().toISOString();
      const id = generateId();
      const returnNumber = generateDocNumber('FRET', db.factoryReturns.length);
      const unitName =
        payload.unitType === 'secondary' ? product.secondaryUnitName : product.baseUnitName;
      const newStock = roundMoney(product.currentStockBaseUnits - baseQty, 2);

      setDb((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === product.id ? { ...p, currentStockBaseUnits: newStock, updatedAt: now } : p
        ),
        factoryReturns: [
          {
            id,
            idempotencyKey: generateId(),
            returnNumber,
            factoryId: factory.id,
            factoryName: factory.name,
            productId: product.id,
            productName: product.name,
            unitType: payload.unitType,
            unitName,
            quantity: payload.quantity,
            baseQuantity: baseQty,
            reason: payload.reason,
            date: now,
            createdAt: now
          },
          ...prev.factoryReturns
        ],
        inventoryMovements: [
          ...prev.inventoryMovements,
          {
            id: generateId(),
            productId: product.id,
            productName: product.name,
            type: 'factory_return',
            quantityDeltaBaseUnits: -baseQty,
            balanceAfterBaseUnits: newStock,
            referenceId: id,
            referenceNumber: returnNumber,
            reason: `مرتجع إلى ${factory.name}: ${payload.reason}`,
            date: now,
            createdAt: now
          }
        ]
      }));

      showToast(`تم تسجيل مرتجع إلى المصنع ${returnNumber}`);
      return { ok: true };
    },
    [db, showToast]
  );

  const recordDamage: AppContextValue['recordDamage'] = useCallback(
    (payload) => {
      const product = db.products.find((p) => p.id === payload.productId);
      if (!product) return { ok: false, error: 'يرجى اختيار الصنف' };

      const baseQty = toBaseUnits(payload.quantity, payload.unitType, product.unitsPerSecondary);
      if (!db.settings.allowNegativeStock && product.currentStockBaseUnits < baseQty) {
        return { ok: false, error: 'الكمية التالفة أكبر من المخزون المتاح' };
      }

      const now = new Date().toISOString();
      const id = generateId();
      const damageNumber = generateDocNumber('DMG', db.damagedProducts.length);
      const unitName =
        payload.unitType === 'secondary' ? product.secondaryUnitName : product.baseUnitName;
      const newStock = roundMoney(product.currentStockBaseUnits - baseQty, 2);
      const estimatedCost = roundMoney((product.baseUnitCost || 0) * baseQty, 2);

      setDb((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === product.id ? { ...p, currentStockBaseUnits: newStock, updatedAt: now } : p
        ),
        damagedProducts: [
          {
            id,
            idempotencyKey: generateId(),
            damageNumber,
            productId: product.id,
            productName: product.name,
            unitType: payload.unitType,
            unitName,
            quantity: payload.quantity,
            baseQuantity: baseQty,
            estimatedCost,
            reason: payload.reason,
            notes: payload.notes,
            date: now,
            createdAt: now
          },
          ...prev.damagedProducts
        ],
        inventoryMovements: [
          ...prev.inventoryMovements,
          {
            id: generateId(),
            productId: product.id,
            productName: product.name,
            type: 'damage',
            quantityDeltaBaseUnits: -baseQty,
            balanceAfterBaseUnits: newStock,
            referenceId: id,
            referenceNumber: damageNumber,
            reason: `تالف: ${payload.reason}`,
            date: now,
            createdAt: now
          }
        ]
      }));

      showToast(`تم تسجيل التالف ${damageNumber} وخصمه من المخزون`, 'info');
      return { ok: true };
    },
    [db, showToast]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setDb((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        print: patch.print ? { ...prev.settings.print, ...patch.print } : prev.settings.print,
        currency: patch.currency
          ? { ...prev.settings.currency, ...patch.currency }
          : prev.settings.currency
      }
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true }))
    }));
  }, []);

  const syncPendingOutbox = useCallback(() => {
    if (!isOnline) {
      showToast('لا يوجد اتصال بالإنترنت حالياً. البيانات محفوظة محلياً.', 'info');
      return;
    }
    setDb((prev) => ({
      ...prev,
      syncOutbox: prev.syncOutbox.map((item) => ({ ...item, status: 'synced' }))
    }));
    showToast('تمت مزامنة جميع العمليات بنجاح');
  }, [isOnline, showToast]);

  const exportBackupJson = useCallback((): string => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: now }
    }));
    return JSON.stringify({ ...db, settings: { ...db.settings, lastBackupAt: now } }, null, 2);
  }, [db]);

  const importBackupJson = useCallback(
    (jsonText: string): ActionResult => {
      try {
        const parsed = JSON.parse(jsonText) as AppDatabase;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.products) || !parsed.settings) {
          return { ok: false, error: 'ملف النسخة الاحتياطية غير صالح أو تالف' };
        }
        setDb({ ...createEmptyDatabase(), ...parsed });
        showToast('تم استعادة النسخة الاحتياطية بنجاح');
        return { ok: true };
      } catch {
        return { ok: false, error: 'فشل قراءة ملف JSON' };
      }
    },
    [showToast]
  );

  const loadSampleData = useCallback(() => {
    const now = new Date().toISOString();
    const factoryId = generateId();
    const p1Id = generateId();
    const p2Id = generateId();
    const p3Id = generateId();
    const c1Id = generateId();
    const c2Id = generateId();

    const sampleDb: AppDatabase = {
      ...createEmptyDatabase(),
      distributor: {
        id: generateId(),
        fullName: 'أحمد محمد الصالح',
        phone: '771234567',
        governorate: 'صنعاء',
        area: 'السبعين',
        address: 'شارع الخمسين - جوار جولة المصباحي',
        businessName: 'مؤسسة جوبح للتوزيع الغذائي',
        createdAt: now,
        updatedAt: now
      },
      factories: [
        {
          id: factoryId,
          name: 'مصنع جوبح للمنتجات الغذائية',
          phone: '01445566',
          governorate: 'صنعاء',
          area: 'المنطقة الصناعية',
          address: 'طريق المطار - المنطقة الصناعية',
          isDefault: true,
          createdAt: now,
          updatedAt: now
        }
      ],
      products: [
        {
          id: p1Id,
          name: 'رنجو حار كبير',
          code: 'RNG-01',
          category: 'منتجات رنجو',
          factoryId,
          baseUnitName: 'كيس',
          secondaryUnitName: 'كرتون',
          unitsPerSecondary: 12,
          baseUnitPrice: 500,
          secondaryUnitPrice: 6000,
          baseUnitCost: 400,
          lowStockThreshold: 24,
          currentStockBaseUnits: 120,
          createdAt: now,
          updatedAt: now
        },
        {
          id: p2Id,
          name: 'بفك الذهبي بالجبن',
          code: 'BFK-02',
          category: 'البفك',
          factoryId,
          baseUnitName: 'كيس',
          secondaryUnitName: 'كرتون',
          unitsPerSecondary: 24,
          baseUnitPrice: 250,
          secondaryUnitPrice: 5800,
          baseUnitCost: 200,
          lowStockThreshold: 24,
          currentStockBaseUnits: 96,
          createdAt: now,
          updatedAt: now
        },
        {
          id: p3Id,
          name: 'شيبس بطاطس طبيعي مملح',
          code: 'CHP-03',
          category: 'البطاطس والشيبس',
          factoryId,
          baseUnitName: 'كيس',
          secondaryUnitName: 'كرتون',
          unitsPerSecondary: 12,
          baseUnitPrice: 400,
          secondaryUnitPrice: 4600,
          baseUnitCost: 320,
          lowStockThreshold: 18,
          currentStockBaseUnits: 15,
          createdAt: now,
          updatedAt: now
        }
      ],
      customers: [
        {
          id: c1Id,
          shopName: 'بقالة الأمانة المركزية',
          ownerName: 'صالح علي',
          phone: '777112233',
          governorate: 'صنعاء',
          area: 'حدة',
          address: 'شارع حدة الرئيسي',
          openingBalance: 15000,
          creditLimit: 100000,
          createdAt: now,
          updatedAt: now
        },
        {
          id: c2Id,
          shopName: 'سوبر ماركت النور',
          ownerName: 'خالد يحيى',
          phone: '773445566',
          governorate: 'صنعاء',
          area: 'الأصبحي',
          address: 'شارع المقالح',
          openingBalance: 0,
          creditLimit: 150000,
          createdAt: now,
          updatedAt: now
        }
      ],
      customerLedger: [
        {
          id: generateId(),
          customerId: c1Id,
          type: 'opening',
          referenceId: c1Id,
          referenceNumber: 'OPEN',
          description: 'رصيد افتتاحي',
          debit: 15000,
          credit: 0,
          balanceAfter: 15000,
          date: now,
          createdAt: now
        }
      ],
      notifications: [
        {
          id: generateId(),
          title: 'انخفاض مخزون صنف',
          message: 'الصنف "شيبس بطاطس طبيعي مملح" وصل إلى 15 كيس',
          type: 'warning',
          read: false,
          createdAt: now
        }
      ],
      settings: {
        ...createEmptyDatabase().settings,
        onboardingCompleted: true,
        isLoggedIn: true
      }
    };

    setDb(sampleDb);
    showToast('تم تحميل بيانات تجريبية بنجاح');
  }, [showToast]);

  const resetDatabase = useCallback(() => {
    const empty = createEmptyDatabase();
    setDb(empty);
    showToast('تم تصفير قاعدة البيانات بنجاح', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        db,
        isOnline,
        toast,
        showToast,
        getCustomerBalance,
        saveDistributor,
        saveFactory,
        deleteFactory,
        saveProduct,
        deleteProduct,
        saveCustomer,
        deleteCustomer,
        createStockReceipt,
        deleteStockReceipt,
        createInvoice,
        cancelInvoice,
        issueDraftInvoice,
        deleteDraftInvoice,
        recordPayment,
        deletePayment,
        recordSalesReturn,
        recordFactoryReturn,
        recordDamage,
        updateSettings,
        markAllNotificationsRead,
        syncPendingOutbox,
        exportBackupJson,
        importBackupJson,
        loadSampleData,
        resetDatabase
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

