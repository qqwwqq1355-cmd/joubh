import React, { useState } from 'react';
import {
  User,
  Factory as FactoryIcon,
  Package,
  Truck,
  Banknote,
  BarChart3,
  RotateCcw,
  Settings,
  Bell,
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  Trash2,
  Printer,
  Database
} from 'lucide-react';
import { useAppStore } from '../store/AppStore';
import { ScreenRoute } from '../components/AppShell';
import { formatArabicDateTime } from '../logic/finance';
import { ThemeMode } from '../types/models';

export const MorePage: React.FC<{ onNavigate: (r: ScreenRoute) => void }> = ({ onNavigate }) => {
  const menu: Array<{ label: string; desc: string; icon: React.ReactNode; route: ScreenRoute }> = [
    { label: 'الملف الشخصي للموزع', desc: 'تعديل الاسم والهاتف والمنطقة', icon: <User size={18} />, route: 'profile' },
    { label: 'بيانات المصنع والشعار', desc: 'إدارة المصانع ورفع شعار الفواتير', icon: <FactoryIcon size={18} />, route: 'factories' },
    { label: 'إدارة الأصناف والمنتجات', desc: 'الأسعار، الوحدات، الكراتين والأكياس', icon: <Package size={18} />, route: 'products' },
    { label: 'استلام البضاعة من المصنع', desc: 'سندات الاستلام وزيادة المخزون', icon: <Truck size={18} />, route: 'stock-receive' },
    { label: 'التحصيلات وسندات القبض', desc: 'قبض الدفعات ومتابعة الديون', icon: <Banknote size={18} />, route: 'collections' },
    { label: 'المرتجعات والتالف', desc: 'مرتجع العملاء، المصنع، التالف', icon: <RotateCcw size={18} />, route: 'returns' },
    { label: 'التقارير والإحصائيات', desc: 'المبيعات، النقد، الديون، الأرباح', icon: <BarChart3 size={18} />, route: 'reports' },
    { label: 'الإعدادات والطباعة والنسخ الاحتياطي', desc: 'الثيم، العملة، الطابعة الحرارية', icon: <Settings size={18} />, route: 'settings' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700 }}>المزيد</h2>
      {menu.map((item) => (
        <button
          key={item.route}
          className="card"
          onClick={() => onNavigate(item.route)}
          style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'right' }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {item.icon}
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{item.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.desc}</div>
          </div>
        </button>
      ))}
    </div>
  );
};

export const FactoriesPage: React.FC = () => {
  const { db, saveFactory, deleteFactory } = useAppStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('صنعاء');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    saveFactory({
      name: name.trim(),
      phone: phone.trim(),
      governorate: governorate.trim(),
      area: area.trim(),
      address: address.trim(),
      logoDataUrl
    });
    setName('');
    setPhone('');
    setArea('');
    setAddress('');
    setLogoDataUrl(undefined);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700 }}>إعداد بيانات المصنع والشعار</h2>

      <form className="card" onSubmit={handleAdd}>
        <h3 className="card-title" style={{ marginBottom: 10 }}>إضافة مصنع جديد</h3>
        <div className="form-group">
          <label className="form-label">اسم المصنع *</label>
          <input className="form-input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">رقم الهاتف</label>
            <input className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">المحافظة</label>
            <input className="form-input" value={governorate} onChange={(e) => setGovernorate(e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">شعار المصنع (يظهر في أعلى الفاتورة الحرارية)</label>
          <input type="file" accept="image/*" className="form-input" onChange={handleLogoUpload} />
          {logoDataUrl && (
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={logoDataUrl} alt="معاينة الشعار" style={{ height: 48, borderRadius: 6 }} />
              <button type="button" className="btn btn-sm btn-soft-danger" onClick={() => setLogoDataUrl(undefined)}>
                حذف الشعار
              </button>
            </div>
          )}
        </div>
        <button type="submit" className="btn btn-primary btn-block">حفظ المصنع</button>
      </form>

      {db.factories.map((f) => (
        <div key={f.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {f.logoDataUrl && (
              <img src={f.logoDataUrl} alt={f.name} style={{ width: 42, height: 42, objectFit: 'contain', borderRadius: 6 }} />
            )}
            <div>
              <div style={{ fontWeight: 700 }}>{f.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {f.phone} • {f.governorate} {f.area}
              </div>
            </div>
          </div>
          <button className="btn btn-sm btn-soft-danger" onClick={() => deleteFactory(f.id)}>
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { db, saveDistributor } = useAppStore();
  const [fullName, setFullName] = useState(db.distributor?.fullName || '');
  const [phone, setPhone] = useState(db.distributor?.phone || '');
  const [governorate, setGovernorate] = useState(db.distributor?.governorate || 'صنعاء');
  const [area, setArea] = useState(db.distributor?.area || '');
  const [address, setAddress] = useState(db.distributor?.address || '');
  const [businessName, setBusinessName] = useState(db.distributor?.businessName || '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveDistributor({ fullName, phone, governorate, area, address, businessName });
  };

  return (
    <form className="card" onSubmit={handleSave}>
      <h2 className="card-title" style={{ marginBottom: 12 }}>بيانات الموزع</h2>
      <div className="form-group">
        <label className="form-label">الاسم الكامل *</label>
        <input className="form-input" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>
      <div className="form-group">
        <label className="form-label">اسم النشاط / المؤسسة</label>
        <input className="form-input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
      </div>
      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">رقم الهاتف *</label>
          <input className="form-input" required value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">المحافظة</label>
          <input className="form-input" value={governorate} onChange={(e) => setGovernorate(e.target.value)} />
        </div>
      </div>
      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">المنطقة</label>
          <input className="form-input" value={area} onChange={(e) => setArea(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">العنوان التفصيلي</label>
          <input className="form-input" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-block">حفظ البيانات</button>
    </form>
  );
};

export const SettingsPage: React.FC = () => {
  const { db, updateSettings, exportBackupJson, importBackupJson, loadSampleData, resetDatabase, showToast } =
    useAppStore();
  const { settings } = db;

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `joubh-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تنزيل النسخة الاحتياطية');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result));
      if (!res.ok) showToast(res.error || 'فشل الاستعادة', 'danger');
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700 }}>الإعدادات</h2>

      {/* Theme */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 10 }}>المظهر والثيم</h3>
        <div className="grid-3">
          {([
            { k: 'light', l: 'نهاري', icon: <Sun size={16} /> },
            { k: 'dark', l: 'ليلي', icon: <Moon size={16} /> },
            { k: 'system', l: 'تلقائي', icon: <Monitor size={16} /> }
          ] as Array<{ k: ThemeMode; l: string; icon: React.ReactNode }>).map((t) => (
            <button
              key={t.k}
              className={`btn btn-sm ${settings.theme === t.k ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateSettings({ theme: t.k })}
            >
              {t.icon}
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* Thermal Printer Settings */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Printer size={16} color="var(--color-primary)" />
            <h3 className="card-title">إعدادات الطابعة الحرارية</h3>
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">عرض الورق</label>
            <select
              className="form-select"
              value={settings.print.paperWidth}
              onChange={(e) =>
                updateSettings({ print: { ...settings.print, paperWidth: e.target.value as '58mm' | '80mm' } })
              }
            >
              <option value="58mm">58mm</option>
              <option value="80mm">80mm</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">عدد النسخ</label>
            <input
              type="number"
              min="1"
              max="5"
              className="form-input"
              value={settings.print.copies}
              onChange={(e) => updateSettings({ print: { ...settings.print, copies: Number(e.target.value) || 1 } })}
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">العبارة الختامية للفاتورة</label>
          <input
            className="form-input"
            value={settings.print.footerText}
            onChange={(e) => updateSettings({ print: { ...settings.print, footerText: e.target.value } })}
          />
        </div>
      </div>

      {/* Currency & Stock Rules */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 10 }}>العملة والمخزون</h3>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">رمز العملة</label>
            <input
              className="form-input"
              value={settings.currency.symbol}
              onChange={(e) => updateSettings({ currency: { ...settings.currency, symbol: e.target.value } })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">بادئة الفاتورة</label>
            <input
              className="form-input"
              value={settings.invoicePrefix}
              onChange={(e) => updateSettings({ invoicePrefix: e.target.value })}
            />
          </div>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={settings.allowNegativeStock}
            onChange={(e) => updateSettings({ allowNegativeStock: e.target.checked })}
          />
          السماح بالمخزون السالب عند البيع (معطل افتراضياً)
        </label>
      </div>

      {/* Backup & Restore */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Database size={16} color="var(--color-primary)" />
            <h3 className="card-title">النسخ الاحتياطي والبيانات</h3>
          </div>
        </div>
        {settings.lastBackupAt && (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10 }}>
            آخر نسخة احتياطية: {formatArabicDateTime(settings.lastBackupAt)}
          </div>
        )}
        <div className="grid-2" style={{ marginBottom: 10 }}>
          <button className="btn btn-primary btn-sm" onClick={handleDownloadBackup}>
            <Download size={14} />
            تصدير نسخة JSON
          </button>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            استعادة نسخة
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleImportBackup} />
          </label>
        </div>
        <div className="grid-2">
          <button className="btn btn-soft-primary btn-sm" onClick={loadSampleData}>
            تحميل بيانات تجريبية
          </button>
          <button
            className="btn btn-soft-danger btn-sm"
            onClick={() => {
              if (window.confirm('هل أنت متأكد من مسح جميع البيانات؟')) resetDatabase();
            }}
          >
            تصفير البيانات
          </button>
        </div>
      </div>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { db, markAllNotificationsRead } = useAppStore();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>مركز الإشعارات</h2>
        {db.notifications.length > 0 && (
          <button className="btn btn-sm btn-secondary" onClick={markAllNotificationsRead}>
            تحديد الكل كمقروء
          </button>
        )}
      </div>

      {db.notifications.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <Bell size={24} />
          </div>
          <div>لا توجد إشعارات حالياً</div>
        </div>
      ) : (
        db.notifications.map((n) => (
          <div key={n.id} className="card" style={{ opacity: n.read ? 0.75 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <strong style={{ fontSize: 14 }}>{n.title}</strong>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{formatArabicDateTime(n.createdAt)}</span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{n.message}</div>
          </div>
        ))
      )}
    </div>
  );
};

