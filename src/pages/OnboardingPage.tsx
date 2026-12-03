import React, { useState } from 'react';
import { PackageCheck, Receipt, Users, Printer, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/AppStore';

export const OnboardingPage: React.FC = () => {
  const { saveDistributor, saveFactory, loadSampleData } = useAppStore();
  const [step, setStep] = useState<'welcome' | 'setup'>('welcome');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('صنعاء');
  const [area, setArea] = useState('');
  const [factoryName, setFactoryName] = useState('');

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();
    saveDistributor({
      fullName: fullName.trim() || 'الموزع',
      phone: phone.trim(),
      governorate: governorate.trim(),
      area: area.trim(),
      address: ''
    });
    if (factoryName.trim()) {
      saveFactory({
        name: factoryName.trim(),
        phone: '',
        governorate: governorate.trim(),
        area: '',
        address: ''
      });
    }
  };

  return (
    <div className="app-shell" style={{ justifyContent: 'center', padding: 20 }}>
      {step === 'welcome' ? (
        <div className="card" style={{ padding: 24, textAlign: 'center' }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 20,
              background: 'linear-gradient(135deg, #1d4ed8, #2563eb)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: 28,
              fontWeight: 700
            }}
          >
            ج
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>مرحباً بك في جوبح</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
            نظام متكامل لإدارة الموزعين والمبيعات والمخزون والديون والطباعة الحرارية — يعمل دون إنترنت.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'right', marginBottom: 22 }}>
            {[
              { icon: <Receipt size={18} />, text: 'إصدار فواتير نقدية وآجلة وجزئية بسرعة فائقة' },
              { icon: <PackageCheck size={18} />, text: 'إدارة المخزون بالكرتون والكيس تلقائياً' },
              { icon: <Users size={18} />, text: 'متابعة حسابات البقالات والديون والتحصيلات' },
              { icon: <Printer size={18} />, text: 'معاينة وطباعة الفواتير الحرارية 58mm و 80mm' }
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                <span style={{ color: 'var(--color-primary)' }}>{item.icon}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-primary btn-block" onClick={() => setStep('setup')}>
              بدء الإعداد وتسجيل بياناتي
            </button>
            <button className="btn btn-soft-primary btn-block" onClick={loadSampleData}>
              <Sparkles size={16} />
              دخول سريع ببيانات تجريبية
            </button>
          </div>
        </div>
      ) : (
        <form className="card" style={{ padding: 20 }} onSubmit={handleFinish}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>تسجيل بيانات الموزع</h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
            تظهر هذه البيانات في لوحة التحكم وعلى الفواتير المطبوعة.
          </p>

          <div className="form-group">
            <label className="form-label">الاسم الكامل للموزع *</label>
            <input
              className="form-input"
              required
              placeholder="مثال: أحمد محمد"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">رقم الهاتف *</label>
              <input
                className="form-input"
                required
                type="tel"
                placeholder="77xxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">المحافظة</label>
              <input className="form-input" value={governorate} onChange={(e) => setGovernorate(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">المنطقة</label>
            <input className="form-input" value={area} onChange={(e) => setArea(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">اسم المصنع الرئيسي (اختياري)</label>
            <input
              className="form-input"
              placeholder="مثال: مصنع جوبح للمنتجات الغذائية"
              value={factoryName}
              onChange={(e) => setFactoryName(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block">
            حفظ والدخول للتطبيق
          </button>
        </form>
      )}
    </div>
  );
};

