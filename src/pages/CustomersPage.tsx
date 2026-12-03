import React, { useMemo, useState } from 'react';
import { Plus, Search, Users, Phone, MapPin, X, FileText, Banknote, ArrowRight, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatArabicDate, formatMoney } from '../logic/finance';
import { Customer } from '../types/models';
import { ScreenRoute } from '../components/AppShell';

interface CustomersPageProps {
  onNavigate: (route: ScreenRoute, customerId?: string) => void;
}

export const CustomersPage: React.FC<CustomersPageProps> = ({ onNavigate }) => {
  const { db, getCustomerBalance, saveCustomer, deleteCustomer, showToast } = useAppStore();
  const [search, setSearch] = useState('');
  const [onlyDebtors, setOnlyDebtors] = useState(false);
  const [sortByDebt, setSortByDebt] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  // Form
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('صنعاء');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [notes, setNotes] = useState('');

  const { currency } = db.settings;

  const openAdd = () => {
    setEditing(null);
    setShopName('');
    setOwnerName('');
    setPhone('');
    setGovernorate('صنعاء');
    setArea('');
    setAddress('');
    setOpeningBalance('');
    setCreditLimit('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setShopName(c.shopName);
    setOwnerName(c.ownerName);
    setPhone(c.phone);
    setGovernorate(c.governorate);
    setArea(c.area);
    setAddress(c.address);
    setOpeningBalance(String(c.openingBalance));
    setCreditLimit(c.creditLimit ? String(c.creditLimit) : '');
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    const saved = saveCustomer(
      {
        shopName: shopName.trim(),
        ownerName: ownerName.trim() || shopName.trim(),
        phone: phone.trim(),
        governorate: governorate.trim(),
        area: area.trim(),
        address: address.trim(),
        openingBalance: Number(openingBalance) || 0,
        creditLimit: creditLimit ? Number(creditLimit) : undefined,
        notes: notes.trim() || undefined
      },
      editing?.id
    );
    if (selectedCustomer && editing?.id === selectedCustomer.id) {
      setSelectedCustomer(saved);
    }
    setModalOpen(false);
  };

  const handleDeleteCustomer = (c: Customer) => {
    if (!window.confirm(`هل تريد حذف العميل "${c.shopName}"؟`)) return;
    const res = deleteCustomer(c.id);
    if (!res.ok) {
      showToast(res.error || 'تعذر الحذف', 'danger');
      return;
    }
    setSelectedCustomer(null);
  };

  const filtered = useMemo(() => {
    let list = db.customers.filter((c) => {
      const bal = getCustomerBalance(c.id);
      if (onlyDebtors && bal <= 0) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          c.shopName.toLowerCase().includes(q) ||
          c.ownerName.toLowerCase().includes(q) ||
          c.phone.includes(q)
        );
      }
      return true;
    });
    if (sortByDebt) {
      list = [...list].sort((a, b) => getCustomerBalance(b.id) - getCustomerBalance(a.id));
    }
    return list;
  }, [db.customers, onlyDebtors, sortByDebt, search, getCustomerBalance]);

  const renderModal = () =>
    modalOpen ? (
      <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
        <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
          <div className="card-header">
            <h3 className="card-title">{editing ? 'تعديل بيانات العميل' : 'إضافة بقالة / عميل جديد'}</h3>
            <button onClick={() => setModalOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">اسم البقالة / المحل *</label>
              <input className="form-input" required value={shopName} onChange={(e) => setShopName(e.target.value)} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">اسم صاحب البقالة</label>
                <input className="form-input" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">رقم الهاتف</label>
                <input className="form-input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">المحافظة</label>
                <input className="form-input" value={governorate} onChange={(e) => setGovernorate(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">المنطقة</label>
                <input className="form-input" value={area} onChange={(e) => setArea(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">العنوان التفصيلي</label>
              <input className="form-input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            {!editing && (
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">الرصيد الافتتاحي (دين سابق)</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="0"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">الحد الائتماني (اختياري)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value)}
                  />
                </div>
              </div>
            )}
            <button type="submit" className="btn btn-primary btn-block">
              {editing ? 'حفظ التعديلات' : 'إضافة العميل'}
            </button>
          </form>
        </div>
      </div>
    ) : null;

  // Customer Details & Account Statement View
  if (selectedCustomer) {
    const balance = getCustomerBalance(selectedCustomer.id);
    const ledger = db.customerLedger.filter((e) => e.customerId === selectedCustomer.id);
    const invoices = db.invoices.filter((i) => i.customerId === selectedCustomer.id && i.status === 'issued');
    const totalPurchases = invoices.reduce((s, i) => s + i.total, 0);
    const totalPaid =
      invoices.reduce((s, i) => s + i.paidAmount, 0) +
      db.payments.filter((p) => p.customerId === selectedCustomer.id && !p.invoiceId).reduce((s, p) => s + p.amount, 0);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <button
          className="btn btn-sm btn-secondary"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => setSelectedCustomer(null)}
        >
          <ArrowRight size={15} />
          العودة لقائمة العملاء
        </button>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{selectedCustomer.shopName}</h2>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                المالك: {selectedCustomer.ownerName}
              </div>
              {selectedCustomer.phone && (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  هاتف: {selectedCustomer.phone}
                </div>
              )}
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {selectedCustomer.governorate} - {selectedCustomer.area} {selectedCustomer.address}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-sm btn-secondary" onClick={() => openEdit(selectedCustomer)}>
                تعديل
              </button>
              <button
                className="btn btn-sm btn-soft-danger"
                onClick={() => handleDeleteCustomer(selectedCustomer)}
                title="حذف العميل"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <div
            className="grid-3"
            style={{
              marginTop: 14,
              paddingTop: 12,
              borderTop: '1px solid var(--border-color)',
              textAlign: 'center'
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>المشتريات</div>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{formatMoney(totalPurchases, currency)}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>المدفوعات</div>
              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-success)' }}>
                {formatMoney(totalPaid, currency)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>الرصيد المستحق</div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 13,
                  color: balance > 0 ? 'var(--color-danger)' : 'var(--color-success)'
                }}
              >
                {formatMoney(balance, currency)}
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ marginTop: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('new-invoice', selectedCustomer.id)}>
              <FileText size={14} />
              فاتورة جديدة
            </button>
            <button className="btn btn-success btn-sm" onClick={() => onNavigate('collections', selectedCustomer.id)}>
              <Banknote size={14} />
              تسجيل تحصيل
            </button>
          </div>
        </div>

        {/* Account Statement */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">كشف الحساب التفصيلي</h3>
            <span className="badge badge-neutral">{ledger.length} حركة</span>
          </div>

          {ledger.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'center', padding: 14 }}>
              لا توجد حركات مالية مسجلة لهذا العميل.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ledger.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    padding: 10,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-surface-alt)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{entry.description}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {formatArabicDate(entry.date)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    {entry.debit > 0 && (
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-danger)' }}>
                        +{formatMoney(entry.debit, currency)}
                      </div>
                    )}
                    {entry.credit > 0 && (
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-success)' }}>
                        -{formatMoney(entry.credit, currency)}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      الرصيد: {formatMoney(entry.balanceAfter, currency)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {renderModal()}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>العملاء والبقالات</h2>
        <button className="btn btn-primary btn-sm" onClick={openAdd}>
          <Plus size={16} />
          إضافة عميل
        </button>
      </div>

      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
        />
        <input
          className="form-input"
          style={{ paddingRight: 36 }}
          placeholder="ابحث باسم البقالة أو المالك أو الهاتف..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="chips-row">
        <button
          className={`chip ${!onlyDebtors && !sortByDebt ? 'active' : ''}`}
          onClick={() => {
            setOnlyDebtors(false);
            setSortByDebt(false);
          }}
        >
          الكل ({db.customers.length})
        </button>
        <button className={`chip ${onlyDebtors ? 'active' : ''}`} onClick={() => setOnlyDebtors((v) => !v)}>
          المدينون فقط
        </button>
        <button className={`chip ${sortByDebt ? 'active' : ''}`} onClick={() => setSortByDebt((v) => !v)}>
          الأعلى مديونية
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Users size={24} />
          </div>
          <div style={{ fontWeight: 700 }}>لا يوجد عملاء</div>
          <div style={{ fontSize: 13 }}>أضف البقالات ونقاط البيع التي توزع لها البضاعة.</div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            إضافة أول عميل
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((c) => {
            const bal = getCustomerBalance(c.id);
            return (
              <div
                key={c.id}
                className="card"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedCustomer(c)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{c.shopName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.ownerName}</div>
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: bal > 0 ? 'var(--color-danger)' : 'var(--color-success)'
                      }}
                    >
                      {formatMoney(bal, currency)}
                    </div>
                    <span className={`badge ${bal > 0 ? 'badge-danger' : 'badge-success'}`}>
                      {bal > 0 ? 'مدين' : 'خالص'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {c.phone && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12} /> {c.phone}
                    </span>
                  )}
                  {(c.governorate || c.area) && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={12} /> {c.governorate} {c.area}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {renderModal()}
    </div>
  );
};

