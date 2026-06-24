import React, { useState } from 'react';
import { ShopProvider, useShop } from './context/ShopContext';
import { translations } from './lib/translations';
import DashboardTab from './components/DashboardTab';
import StockTab from './components/StockTab';
import VenteTab from './components/VenteTab';
import CommandeTab from './components/CommandeTab';
import AchatTab from './components/AchatTab';
import HistoriqueTab from './components/HistoriqueTab';
import SettingsTab from './components/SettingsTab';
import CmsTab from './components/CmsTab';
import BarcodeScanner from './components/BarcodeScanner';
import ProductModal from './components/ProductModal';
import { 
  Home, 
  Package, 
  ShoppingBag, 
  ShoppingCart, 
  FileText, 
  History, 
  Settings as SettingsIcon,
  Cloud,
  Database,
  CloudLightning,
  Menu,
  X,
  Globe,
  Barcode
} from 'lucide-react';

function AppContent() {
  const { 
    lang, 
    activeTab, 
    setActiveTab, 
    isCloudSyncActive, 
    isSyncing,
    shopSettings,
    products,
    orders,
    ventes,
    addOrder,
    setSelectedVenteProduct
  } = useShop();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Global scanner and overlay dialog states
  const [showGlobalScanner, setShowGlobalScanner] = useState(false);
  const [scannedProduct, setScannedProduct] = useState<any | null>(null);
  const [scannedNotFound, setScannedNotFound] = useState<string | null>(null);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [prefilledBarcode, setPrefilledBarcode] = useState('');

  const t = translations[lang];

  // Helper to format currency
  const fCurrency = (val: number) => {
    return val.toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ') + ' ' + (shopSettings?.currency || t.da);
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCA = ventes.filter(v => v.date === todayStr).reduce((s, v) => s + v.total, 0);

  // Dynamic panel rendering
  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab />;
      case 'stock':
        return <StockTab />;
      case 'vente':
        return <VenteTab />;
      case 'commande':
        return <CommandeTab />;
      case 'achat':
        return <AchatTab />;
      case 'historique':
        return <HistoriqueTab />;
      case 'settings':
        return <SettingsTab />;
      case 'cms':
        return <CmsTab />;
      default:
        return <DashboardTab />;
    }
  };

  const navItems = [
    { id: 'dashboard' as const, label: t.dashboard, icon: Home },
    { id: 'stock' as const, label: t.stock, icon: Package },
    { id: 'vente' as const, label: t.vente, icon: ShoppingBag },
    { id: 'commande' as const, label: t.commande, icon: ShoppingCart, badge: orders.length > 0 ? orders.length : undefined },
    { id: 'achat' as const, label: t.achat, icon: FileText },
    { id: 'historique' as const, label: t.historique, icon: History },
    { id: 'cms' as const, label: lang === 'ar' ? '🖥️ محتوى الموقع' : '🖥️ CMS / Contenu', icon: Globe },
    { id: 'settings' as const, label: t.settings, icon: SettingsIcon },
  ];

  return (
    <div className="flex flex-col h-screen bg-[#F3F4F6] text-[#111827] font-sans overflow-hidden select-none" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
      
      {/* ─── APP TITLEBAR ─── */}
      <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-30">
        
        {/* Left/Right logo and Title */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 text-gray-500 hover:text-gray-950 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          <div className="md:hidden flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-sm text-white shadow-md">
              📦
            </div>
            <div>
              <h1 className="font-bold text-xs leading-tight">
                {shopSettings?.shopName || t.appTitle}
              </h1>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <span className="text-gray-500 font-medium text-sm">
              {lang === 'ar' ? 'حالة النظام:' : 'État Système :'}
            </span>
            {isCloudSyncActive ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                <span>{lang === 'ar' ? 'المزامنة سريعة' : 'Sync rapide'}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                <span>{t.offlineMode}</span>
              </span>
            )}
            
            {isSyncing && (
              <span className="animate-pulse inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold">
                <CloudLightning className="w-3.5 h-3.5" />
                <span>Syncing...</span>
              </span>
            )}
          </div>
        </div>

        {/* Center/Right Status Indicators */}
        <div className="flex items-center gap-6">
          
          {/* Daily CA metric */}
          {todayCA > 0 && (
            <div className={`text-start ${lang === 'ar' ? 'border-r pr-6' : 'border-l pl-6'} border-gray-200`}>
              <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">{lang === 'ar' ? 'مبيعات اليوم' : "Ventes d'aujourd'hui"}</p>
              <p className="text-base font-extrabold text-gray-800 font-mono">{fCurrency(todayCA)}</p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowGlobalScanner(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer"
              title={lang === 'ar' ? 'البحث بالبار كود المباشر' : 'Recherche Barcode direct'}
            >
              <Barcode className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'البحث بالباركود' : 'Recherche Barcode'}</span>
            </button>
            <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg text-xs font-bold uppercase">
              {lang}
            </span>
          </div>

        </div>
      </header>

      {/* ─── MAIN LAYOUT CONTAINER ─── */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* ─── SIDEBAR NAVIGATION (Desktop) ─── */}
        <aside className="hidden md:flex flex-col w-64 bg-[#111827] text-white shrink-0">
          <div className="p-6 border-b border-gray-800">
            <h1 className="text-xl font-bold text-blue-400 tracking-tight flex items-center gap-2">
              <span className="text-lg">📦</span>
              <span>{shopSettings?.shopName || t.appTitle}</span>
            </h1>
            <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-widest font-mono">
              {lang === 'ar' ? 'مدير النظام v3.5' : 'Gestionnaire v3.5'}
            </p>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-lg text-sm font-medium transition-all ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10' 
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-500 text-white rounded-full font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          
          <div className="p-4 border-t border-gray-800 bg-gray-900/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center font-bold text-white text-xs">
                {lang === 'ar' ? 'أ' : 'A'}
              </div>
              <div className="flex flex-col text-start">
                <span className="text-xs font-semibold text-gray-200">{shopSettings?.phone || 'Admin'}</span>
                <span className="text-[10px] text-green-400 font-medium">● {lang === 'ar' ? 'متصل الآن' : 'En ligne'}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ─── COLLAPSIBLE DRAWER (Mobile) ─── */}
        {mobileMenuOpen && (
          <div className="absolute inset-0 bg-gray-950/60 z-40 md:hidden" onClick={() => setMobileMenuOpen(false)}>
            <div 
              className={`absolute top-0 bottom-0 w-64 bg-[#111827] text-white shadow-2xl z-50 flex flex-col transition-all duration-300 ${
                lang === 'ar' ? 'right-0' : 'left-0'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-gray-800 bg-gray-900/50 flex justify-between items-center">
                <span className="font-bold text-blue-400 text-sm">{shopSettings?.shopName || t.appTitle}</span>
                <button onClick={() => setMobileMenuOpen(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 p-3 space-y-2 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-3 rounded-lg text-sm font-medium transition-all ${
                        isActive 
                          ? 'bg-blue-600 text-white shadow-md' 
                          : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-500 text-white rounded-full font-mono">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="p-4 border-t border-gray-800 bg-gray-900/30 text-center text-[10px] text-gray-400">
                <p className="font-semibold">v3.5 — Admin Mobile</p>
              </div>
            </div>
          </div>
        )}

        {/* ─── ACTIVE VIEW CONTENT STAGE ─── */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-[#F3F4F6]">
          <div className="max-w-7xl mx-auto pb-12">
            {renderActiveTab()}
          </div>
        </main>

        {/* ─── MOBILE BOTTOM ACTION DOCK ─── */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-white border-t border-gray-200 flex items-center justify-around z-30 shadow-lg px-2">
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center w-14 h-12 rounded-xl transition-all ${
                  isActive ? 'text-blue-600 font-bold scale-110' : 'text-gray-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[9px] mt-0.5">{item.label}</span>
                {item.badge && (
                  <span className="absolute -top-1 -right-1 text-[8px] font-bold px-1.5 py-0.5 bg-rose-500 text-white rounded-full font-mono">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {/* Last trigger triggers settings directly */}
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center justify-center w-14 h-12 rounded-xl transition-all ${
              activeTab === 'settings' ? 'text-blue-600 font-bold scale-110' : 'text-gray-500'
            }`}
          >
            <SettingsIcon className="w-5 h-5" />
            <span className="text-[9px] mt-0.5">{t.settings}</span>
          </button>
        </div>

        {/* ─── GLOBAL CAMERA BARCODE SCANNER OVERLAY ─── */}
        {showGlobalScanner && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-hidden select-none animate-fade-in">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden w-full max-w-md flex flex-col">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-blue-50">
                <h3 className="font-extrabold text-blue-900 text-sm flex items-center gap-1.5">
                  <Barcode className="w-5 h-5" />
                  <span>{lang === 'ar' ? 'مسح الباركود بالكاميرا' : 'Scanner le code-barres'}</span>
                </h3>
                <button 
                  onClick={() => setShowGlobalScanner(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-4 flex-1 flex flex-col items-center justify-center min-h-[300px]">
                <BarcodeScanner 
                  lang={lang}
                  onClose={() => setShowGlobalScanner(false)}
                  onScanSuccess={(code) => {
                    setShowGlobalScanner(false);
                    const found = products.find(p => p.barcode === code.trim());
                    if (found) {
                      setScannedProduct(found);
                    } else {
                      setScannedNotFound(code.trim());
                    }
                  }} 
                />
                <p className="text-[10px] text-slate-400 mt-4 text-center">
                  {lang === 'ar' ? 'ضع الباركود أمام الكاميرا للمسح التلقائي' : 'Placez le code-barres face à la caméra pour le scanner.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ─── SCANNED PRODUCT INFO OVERLAY DIALOG ─── */}
        {scannedProduct && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-hidden select-none animate-fade-in">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl overflow-hidden w-full max-w-md flex flex-col p-6 space-y-5 text-right font-sans" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
              
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">📦</div>
                  <div className="text-right">
                    <h3 className="font-extrabold text-slate-950 text-base leading-snug">
                      {scannedProduct.name}
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400">
                      {lang === 'ar' ? 'الباركود: ' : 'Barcode: '} {scannedProduct.barcode}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={() => setScannedProduct(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 rounded-2xl border border-gray-100 space-y-1 text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">{lang === 'ar' ? 'الكمية المتوفرة' : 'Stock Quantité'}</span>
                  <div className="flex items-center gap-2 justify-start">
                    <span className="text-lg font-black font-mono text-slate-900">{scannedProduct.qty}</span>
                    {scannedProduct.qty <= scannedProduct.min ? (
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-rose-50 border border-rose-100 text-rose-700 rounded-md">
                        {lang === 'ar' ? 'منخفض' : 'Bas'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md">
                        {lang === 'ar' ? 'كافٍ' : 'Suffisant'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-gray-100 space-y-1 text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">{lang === 'ar' ? 'سعر البيع' : 'Prix de Vente'}</span>
                  <span className="text-base font-black font-mono text-emerald-600">
                    {scannedProduct.sell.toLocaleString()} {shopSettings?.currency || t.da}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-50 flex items-center justify-between text-xs text-blue-900 font-semibold">
                <div className="text-right">
                  <span className="text-[9px] text-blue-500 block uppercase font-bold">{lang === 'ar' ? 'سعر الشراء' : "Prix d'Achat"}</span>
                  <span className="font-mono">{scannedProduct.buy.toLocaleString()} {shopSettings?.currency || t.da}</span>
                </div>
                <div className="text-left">
                  <span className="text-[9px] text-blue-500 block uppercase font-bold">{lang === 'ar' ? 'الربح المتوقع' : 'Marge Bénéfice'}</span>
                  <span className="font-mono text-emerald-700">+{ (scannedProduct.sell - scannedProduct.buy).toLocaleString() } {shopSettings?.currency || t.da}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={() => {
                    setSelectedVenteProduct(scannedProduct);
                    setScannedProduct(null);
                    setActiveTab('vente');
                  }}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl text-xs transition-all shadow-md shadow-blue-600/10 flex items-center justify-center gap-1.5"
                >
                  🛒 <span>{lang === 'ar' ? 'إضافة وتمرير مبيعة فورية' : 'Ajouter à la vente immédiate'}</span>
                </button>

                <button
                  onClick={async () => {
                    await addOrder({
                      id: 'ord_' + Date.now(),
                      name: scannedProduct.name,
                      qty: 5,
                      price: scannedProduct.buy
                    });
                    setScannedProduct(null);
                    setActiveTab('commande');
                  }}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  📝 <span>{lang === 'ar' ? 'إضافة لطلب توريد السلع (شراء)' : 'Ajouter à la commande de stock'}</span>
                </button>

                <button
                  onClick={() => setScannedProduct(null)}
                  className="w-full py-2 text-slate-400 hover:text-slate-600 text-xs font-semibold"
                >
                  {lang === 'ar' ? 'إغلاق المعاينة' : 'Fermer'}
                </button>
              </div>

            </div>
          </div>
        )}

        {/* ─── SCANNED NOT FOUND OVERLAY DIALOG ─── */}
        {scannedNotFound && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-hidden select-none animate-fade-in">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl overflow-hidden w-full max-w-md flex flex-col p-6 space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center text-2xl mx-auto">⚠️</div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-900 text-base">
                  {lang === 'ar' ? 'السلعة غير مسجلة !' : 'Article non répertorié !'}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {lang === 'ar' 
                    ? `لم نجد أي مادة مسجلة في المخزن تطابق الباركود التالي: ` 
                    : `Aucun article ne correspond au code-barres suivant : `}
                </p>
                <div className="bg-slate-50 border border-gray-100 px-4 py-2 rounded-xl inline-block font-mono text-sm font-bold text-blue-600 mt-2">
                  {scannedNotFound}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={() => {
                    setPrefilledBarcode(scannedNotFound);
                    setScannedNotFound(null);
                    setShowAddProductModal(true);
                  }}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-blue-600/10"
                >
                  ➕ {lang === 'ar' ? 'تسجيل مادة جديدة بهذا الباركود' : 'Créer un article avec ce code'}
                </button>
                <button
                  onClick={() => setScannedNotFound(null)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs transition-all"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── ADD PRODUCT MODAL FOR SCANNED ITEMS ─── */}
        {showAddProductModal && (
          <ProductModal 
            product={null} 
            onClose={() => setShowAddProductModal(false)} 
            prefilledBarcode={prefilledBarcode}
          />
        )}

      </div>

    </div>
  );
}

export default function App() {
  return (
    <ShopProvider>
      <AppContent />
    </ShopProvider>
  );
}
