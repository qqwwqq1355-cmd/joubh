import React, { useMemo, useState } from 'react';
import { Plus, Search, Package, Edit2, X } from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { formatMoney, formatStockBreakdown } from '../logic/finance';
import { Product } from '../types/models';

export const ProductsPage: React.FC = () => {
  const { db, saveProduct } = useAppStore();
  const [search, setSearch] = useState('');
  const [filterLowStock, setFilterLowStock] = useState(false);
  const [factoryFilter, setFactoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('منتجات رنجو');
  const [factoryId, setFactoryId] = useState('');
  const [baseUnitName, setBaseUnitName] = useState('كيس');
  const [secondaryUnitName, setSecondaryUnitName] = useState('كرتون');
  const [unitsPerSecondary, setUnitsPerSecondary] = useState('12');
  const [baseUnitPrice, setBaseUnitPrice] = useState('');
  const [secondaryUnitPrice, setSecondaryUnitPrice] = useState('');
  const [baseUnitCost, setBaseUnitCost] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('12');
  const [notes, setNotes] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCode('');
    setCategory('منتجات رنجو');
    setFactoryId(db.factories[0]?.id || '');
    setBaseUnitName('كيس');
    setSecondaryUnitName('كرتون');
    setUnitsPerSecondary('12');
    setBaseUnitPrice('');
    setSecondaryUnitPrice('');
    setBaseUnitCost('');
    setLowStockThreshold('12');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setCode(p.code);
    setCategory(p.category);
    setFactoryId(p.factoryId);
    setBaseUnitName(p.baseUnitName);
    setSecondaryUnitName(p.secondaryUnitName);
    setUnitsPerSecondary(String(p.unitsPerSecondary));
    setBaseUnitPrice(String(p.baseUnitPrice));
    setSecondaryUnitPrice(String(p.secondaryUnitPrice));
    setBaseUnitCost(p.baseUnitCost !== undefined ? String(p.baseUnitCost) : '');
    setLowStockThreshold(String(p.lowStockThreshold));
    setNotes(p.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveProduct(
      {
        name: name.trim(),
        code: code.trim() || `PRD-${db.products.length + 1}`,
        category,
        factoryId: factoryId || db.factories[0]?.id || 'default',
        baseUnitName: baseUnitName.trim() || 'كيس',
        secondaryUnitName: secondaryUnitName.trim() || 'كرتون',
        unitsPerSecondary: Math.max(1, Number(unitsPerSecondary) || 1),
        baseUnitPrice: Number(baseUnitPrice) || 0,
        secondaryUnitPrice: Number(secondaryUnitPrice) || 0,
        baseUnitCost: baseUnitCost ? Number(baseUnitCost) : undefined,
        lowStockThreshold: Number(lowStockThreshold) || 0,
        notes: notes.trim() || undefined
      },
      editing?.id
    );
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    return db.products.filter((p) => {
      if (filterLowStock && p.currentStockBaseUnits > p.lowStockThreshold) return false;
      if (factoryFilter !== 'all' && p.factoryId !== factoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      }
      return true;
    });
  }, [db.products, filterLowStock, factoryFilter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>إدارة الأصناف</h2>
        <button className="btn btn-primary btn-sm" onClick={openAdd}>
          <Plus size={16} />
          إضافة صنف
        </button>
      </div>

      {/* Search & Filters */}
      <div style={{ position: 'relative' }}>
        <Search
          size={16}
          style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
        />
        <input
          className="form-input"
          style={{ paddingRight: 36 }}
          placeholder="ابحث باسم الصنف أو الكود..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="chips-row">
        <button
          className={`chip ${!filterLowStock && factoryFilter === 'all' ? 'active' : ''}`}
          onClick={() => {
            setFilterLowStock(false);
            setFactoryFilter('all');
          }}
        >
          الكل ({db.products.length})
        </button>
        <button
          className={`chip ${filterLowStock ? 'active' : ''}`}
          onClick={() => setFilterLowStock((v) => !v)}
        >
          منخفض المخزون
        </button>
        {db.factories.map((f) => (
          <button
            key={f.id}
            className={`chip ${factoryFilter === f.id ? 'active' : ''}`}
            onClick={() => setFactoryFilter(f.id)}
          >
            {f.name}
          </button>
        ))}
      </div>

      {/* Products List */}
      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Package size={24} />
          </div>
          <div style={{ fontWeight: 700 }}>لا توجد أصناف مطابقة</div>
          <div style={{ fontSize: 13 }}>أضف أصناف البفك والشيبس ومنتجات رنجو وحدد أسعارها ووحداتها.</div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            إضافة أول صنف
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((p) => {
            const isLow = p.currentStockBaseUnits <= p.lowStockThreshold;
            const factoryName = db.factories.find((f) => f.id === p.factoryId)?.name || 'المصنع';
            return (
              <div key={p.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {p.code} • {p.category} • {factoryName}
                    </div>
                  </div>
                  <button className="btn btn-sm btn-secondary" onClick={() => openEdit(p)}>
                    <Edit2 size={13} />
                    تعديل
                  </button>
                </div>

                <div
                  className="grid-2"
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-color)',
                    fontSize: 12
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>سعر ال{p.baseUnitName}: </span>
                    <strong>{formatMoney(p.baseUnitPrice, db.settings.currency)}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      سعر ال{p.secondaryUnitName} ({p.unitsPerSecondary}):{' '}
                    </span>
                    <strong>{formatMoney(p.secondaryUnitPrice, db.settings.currency)}</strong>
                  </div>
                </div>

                <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>المتوفر في المخزون:</span>
                  <span className={`badge ${p.currentStockBaseUnits <= 0 ? 'badge-danger' : isLow ? 'badge-warning' : 'badge-success'}`}>
                    {formatStockBreakdown(p)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">{editing ? 'تعديل صنف' : 'إضافة صنف جديد'}</h3>
              <button onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">اسم الصنف *</label>
                <input
                  className="form-input"
                  required
                  placeholder="مثال: رنجو حار"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">كود الصنف</label>
                  <input className="form-input" placeholder="RNG-01" value={code} onChange={(e) => setCode(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">التصنيف</label>
                  <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="البفك">البفك</option>
                    <option value="البطاطس والشيبس">البطاطس والشيبس</option>
                    <option value="منتجات رنجو">منتجات رنجو</option>
                    <option value="التسالي والمقرمشات">التسالي والمقرمشات</option>
                    <option value="منتجات غذائية أخرى">منتجات غذائية أخرى</option>
                  </select>
                </div>
              </div>

              {db.factories.length > 0 && (
                <div className="form-group">
                  <label className="form-label">المصنع</label>
                  <select className="form-select" value={factoryId} onChange={(e) => setFactoryId(e.target.value)}>
                    {db.factories.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid-3">
                <div className="form-group">
                  <label className="form-label">الوحدة الأساسية</label>
                  <input className="form-input" value={baseUnitName} onChange={(e) => setBaseUnitName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">الوحدة الكبرى</label>
                  <input className="form-input" value={secondaryUnitName} onChange={(e) => setSecondaryUnitName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">العدد بالعبوة</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={unitsPerSecondary}
                    onChange={(e) => setUnitsPerSecondary(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">سعر ال{baseUnitName} *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    className="form-input"
                    value={baseUnitPrice}
                    onChange={(e) => setBaseUnitPrice(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">سعر ال{secondaryUnitName} *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    className="form-input"
                    value={secondaryUnitPrice}
                    onChange={(e) => setSecondaryUnitPrice(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">تكلفة ال{baseUnitName} (اختياري)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={baseUnitCost}
                    onChange={(e) => setBaseUnitCost(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">حد تنبيه المخزون</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-block">
                {editing ? 'حفظ التعديلات' : 'إضافة الصنف'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

