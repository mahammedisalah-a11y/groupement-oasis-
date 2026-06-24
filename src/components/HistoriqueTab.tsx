import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  History, 
  Trash2, 
  Calendar, 
  TrendingUp, 
  ShoppingBag, 
  CheckCircle,
  Clock
} from 'lucide-react';

export default function HistoriqueTab() {
  const { ventes, lang, shopSettings } = useShop();
  const t = translations[lang];

  const [period, setPeriod] = useState<'all' | 'today' | 'week' | 'month'>('all');

  // Helper to format currency
  const fCurrency = (val: number) => {
    return val.toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ') + ' ' + (shopSettings?.currency || t.da);
  };

  // Filter list by date range
  const filteredVentes = ventes.filter(v => {
    const now = new Date();
    const saleDate = new Date(v.date);
    
    if (period === 'today') {
      return v.date === now.toISOString().slice(0, 10);
    }
    
    if (period === 'week') {
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return saleDate >= oneWeekAgo;
    }
    
    if (period === 'month') {
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return saleDate >= firstDayOfMonth;
    }
    
    return true; // all
  });

  // Calculate stats
  const totalCount = filteredVentes.length;
  const totalRevenue = filteredVentes.reduce((sum, v) => sum + v.total, 0);
  const totalProfit = filteredVentes.reduce((sum, v) => sum + v.benefit, 0);

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>📋 {t.historique}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">{(lang === 'ar' ? 'سجل العمليات السابقة وتقارير الأرباح والمبيعات' : 'Historique complet des ventes et bénéfices')}</p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <Calendar className="w-4 h-4 text-slate-400" />
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-700 bg-white"
          >
            <option value="all">{(lang === 'ar' ? 'كل الأوقات' : 'Toute la période')}</option>
            <option value="today">{(lang === 'ar' ? 'اليوم' : 'Aujourd\'hui')}</option>
            <option value="week">{(lang === 'ar' ? 'هذا الأسبوع' : 'Cette semaine')}</option>
            <option value="month">{(lang === 'ar' ? 'هذا الشهر' : 'Ce mois')}</option>
          </select>
        </div>
      </div>

      {/* KPI Stats Blocks */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Sales count */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              {lang === 'ar' ? 'عدد العمليات' : 'Nombre de ventes'}
            </span>
            <span className="text-2xl font-black text-slate-900 font-mono block">
              {totalCount}
            </span>
          </div>
        </div>

        {/* Revenue CA */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              {lang === 'ar' ? 'إجمالي المبيعات' : 'Chiffre d\'affaires'}
            </span>
            <span className="text-xl font-black text-emerald-600 font-mono block truncate">
              {fCurrency(totalRevenue)}
            </span>
          </div>
        </div>

        {/* Profit */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              {lang === 'ar' ? 'هامش الأرباح' : 'Bénéfice net'}
            </span>
            <span className="text-xl font-black text-purple-600 font-mono block truncate">
              {fCurrency(totalProfit)}
            </span>
          </div>
        </div>

      </div>

      {/* Archive Grid List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right sm:text-right border-collapse text-slate-800 text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3 text-right">{(lang === 'ar' ? 'التاريخ' : 'Date')}</th>
                <th className="px-4 py-3 text-right">{(lang === 'ar' ? 'الوقت' : 'Heure')}</th>
                <th className="px-4 py-3 text-right">{lang === 'ar' ? 'اسم السلعة والمادة' : 'Désignation'}</th>
                <th className="px-4 py-3 text-center">{t.qty}</th>
                <th className="px-4 py-3 text-right">{t.unitPrice}</th>
                <th className="px-4 py-3 text-right">{t.total}</th>
                <th className="px-4 py-3 text-right">{t.margin}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVentes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                    <Clock className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    {t.noData}
                  </td>
                </tr>
              ) : (
                [...filteredVentes].reverse().map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{v.date}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{v.time}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{v.name}</td>
                    <td className="px-4 py-3 text-center font-mono font-bold text-slate-700">{v.qty}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{fCurrency(v.priceSell)}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-950">{fCurrency(v.total)}</td>
                    <td className="px-4 py-3 font-mono text-emerald-600 font-bold">+{fCurrency(v.benefit)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
