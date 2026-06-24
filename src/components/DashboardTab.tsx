import React from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  Package, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  TrendingUp, 
  PlusCircle, 
  ShoppingBag,
  Bell,
  Clock,
  Megaphone,
  Facebook
} from 'lucide-react';

export default function DashboardTab() {
  const { products, ventes, lang, setActiveTab, addOrder, orders, shopSettings } = useShop();
  const t = translations[lang];

  // Helper to format currency
  const fCurrency = (val: number) => {
    return val.toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ') + ' ' + (shopSettings?.currency || t.da);
  };

  // Stats calculation
  const totalArticles = products.length;
  const stockOkCount = products.filter(p => p.qty > p.min).length;
  const stockLowCount = products.filter(p => p.qty > 0 && p.qty <= p.min).length;
  const stockOutCount = products.filter(p => p.qty === 0).length;

  // Today's Date
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySales = ventes.filter(v => v.date === todayStr);
  const caToday = todaySales.reduce((sum, v) => sum + v.total, 0);

  // List of low/out stock items
  const lowStockProducts = products.filter(p => p.qty <= p.min);

  // Recent 5 sales
  const recentSales = [...ventes]
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, 5);

  const handleQuickOrder = async (pName: string, minQty: number, currentQty: number) => {
    const suggested = Math.max(1, minQty - currentQty);
    // Check if already in orders
    if (orders.some(o => o.name === pName)) return;
    await addOrder({
      id: 'ord_' + Date.now(),
      name: pName,
      qty: suggested
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <span>{t.dashboard}</span>
            <span className="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-100 font-medium font-mono">
              {new Date().toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', { weekday: 'long', day: 'numeric', month: 'short' })}
            </span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">{t.appSub}</p>
        </div>
        
        <button 
          onClick={() => setActiveTab('stock')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl shadow-md shadow-blue-600/15 font-medium text-sm transition-all self-start md:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t.addArticle}</span>
        </button>
      </div>

      {/* ─── DYNAMIC WELCOME & ANNOUNCEMENT CMS BANNERS ─── */}
      {(shopSettings?.dashboardMessageEnabled && shopSettings?.dashboardMessage) || 
       shopSettings?.welcomeMessage || 
       shopSettings?.openingHours ? (
        <div className="space-y-4">
          
          {/* Announcement Banner */}
          {shopSettings?.dashboardMessageEnabled && shopSettings?.dashboardMessage && (
            <div className={`p-4 rounded-2xl border text-sm leading-relaxed flex items-start gap-3 shadow-sm ${
              shopSettings.dashboardMessageTheme === 'green'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : shopSettings.dashboardMessageTheme === 'yellow'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : shopSettings.dashboardMessageTheme === 'red'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}>
              <Megaphone className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="font-semibold">{shopSettings.dashboardMessage}</div>
            </div>
          )}

          {/* Welcome details card */}
          {(shopSettings?.welcomeMessage || shopSettings?.openingHours) && (
            <div className="bg-gradient-to-r from-blue-50 via-indigo-50/30 to-white rounded-2xl border border-blue-100 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-900 text-sm md:text-base">
                  {shopSettings?.welcomeMessage || (lang === 'ar' ? 'أهلاً بكم في متجرنا!' : 'Bienvenue chez nous !')}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'ar' ? 'تم تحديث البيانات للتو عبر نظام إدارة المحتوى.' : 'Contenu mis à jour en temps réel via le CMS.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {shopSettings?.openingHours && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold shadow-xs">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    <span>{shopSettings.openingHours}</span>
                  </span>
                )}
                
                {shopSettings?.facebookLink && (
                  <a 
                    href={shopSettings.facebookLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm active:scale-95 transition-all"
                  >
                    <Facebook className="w-3.5 h-3.5" />
                    <span>Facebook</span>
                  </a>
                )}
              </div>
            </div>
          )}

        </div>
      ) : null}

      {/* Grid Cards Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Total */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500 font-semibold tracking-wider uppercase">{t.totalItems}</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Package className="w-5 h-5" /></div>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-gray-950">{totalArticles}</span>
            <span className="text-xs text-gray-400 block mt-1">{t.enStock}</span>
          </div>
        </div>

        {/* Stock OK */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500 font-semibold tracking-wider uppercase">{t.stockOk}</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle className="w-5 h-5" /></div>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-emerald-600">{stockOkCount}</span>
            <span className="text-xs text-emerald-500 block mt-1">{t.available}</span>
          </div>
        </div>

        {/* Stock Low */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500 font-semibold tracking-wider uppercase">{t.stockLow}</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><AlertTriangle className="w-5 h-5" /></div>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-amber-600">{stockLowCount}</span>
            <span className="text-xs text-amber-500 block mt-1">{(lang === 'ar' ? 'يحتاج تموين' : 'à réapprovisionner')}</span>
          </div>
        </div>

        {/* Rupture */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500 font-semibold tracking-wider uppercase">{t.outOfStock}</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl"><XCircle className="w-5 h-5" /></div>
          </div>
          <div className="mt-4">
            <span className="text-2xl font-black text-rose-600">{stockOutCount}</span>
            <span className="text-xs text-rose-500 block mt-1">{(lang === 'ar' ? 'نفد تماماً' : 'épuisé')}</span>
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm col-span-2 lg:col-span-1 flex flex-col justify-between bg-gradient-to-br from-blue-900 via-[#1e293b] to-[#0f172a] text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-300 font-semibold tracking-wider uppercase">{t.caToday}</span>
            <div className="p-2 bg-white/10 text-emerald-400 rounded-xl"><TrendingUp className="w-5 h-5" /></div>
          </div>
          <div className="mt-4">
            <span className="text-xl font-black font-mono block truncate">{fCurrency(caToday)}</span>
            <span className="text-xs text-emerald-300 block mt-1">{todaySales.length} {t.transactions}</span>
          </div>
        </div>

      </div>

      {/* Main content split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Card: Low Stock Alerts */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-500 animate-bounce" />
              <span>{t.stockAlerts}</span>
            </h2>
            {lowStockProducts.length > 0 && (
              <button 
                onClick={() => setActiveTab('commande')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
              >
                {t.reorderAll}
              </button>
            )}
          </div>
          
          <div className="p-4 flex-1 overflow-y-auto max-h-[350px]">
            {lowStockProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                <span className="text-3xl mb-2">🎉</span>
                <p className="text-sm font-medium">{t.allStockGood}</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {lowStockProducts.map((p) => {
                  const isOut = p.qty === 0;
                  const isOrdered = orders.some(o => o.name === p.name);
                  return (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-bold text-gray-800 text-sm truncate">{p.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                          <span className={isOut ? "text-rose-600 font-semibold" : "text-amber-600 font-semibold"}>
                            {isOut ? t.outOfStock : t.stockLow}
                          </span>
                          <span>•</span>
                          <span>{t.qty}: <strong className="font-mono">{p.qty}</strong></span>
                          <span>•</span>
                          <span>{t.minLimit}: <strong className="font-mono">{p.min}</strong></span>
                        </p>
                      </div>
                      <button
                        disabled={isOrdered}
                        onClick={() => handleQuickOrder(p.name, p.min, p.qty)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                          isOrdered 
                            ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
                            : "bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 active:scale-95"
                        }`}
                      >
                        {isOrdered ? (lang === 'ar' ? 'مطلوب ⏳' : 'Demandé') : t.quickSell}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Card: Recent sales */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <h2 className="font-bold text-gray-800 text-sm flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-500" />
              <span>{t.recentSales}</span>
            </h2>
          </div>

          <div className="p-4 flex-1 overflow-y-auto max-h-[350px]">
            {recentSales.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400">
                <span className="text-3xl mb-2">💰</span>
                <p className="text-sm font-medium">{t.noSalesYet}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentSales.map((v) => (
                  <div key={v.id} className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-800 text-sm truncate">{v.name}</p>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                        <span className="bg-blue-50 text-blue-800 px-1.5 py-0.5 rounded text-[10px] font-bold">
                          {v.qty} × {fCurrency(v.priceSell)}
                        </span>
                        <span>•</span>
                        <span className="font-mono">{v.time}</span>
                        <span>•</span>
                        <span>{v.date}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-gray-900 text-sm font-mono">{fCurrency(v.total)}</p>
                      <p className="text-[10px] text-emerald-600 font-bold mt-0.5 font-mono">
                        +{fCurrency(v.benefit)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
