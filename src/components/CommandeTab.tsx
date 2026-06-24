import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  ShoppingCart, 
  Trash2, 
  Plus, 
  Copy, 
  Printer, 
  Mail, 
  MessageSquare, 
  FileText, 
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { Order } from '../types';

export default function CommandeTab() {
  const { 
    products, 
    orders, 
    addOrder, 
    updateOrderQty, 
    deleteOrder, 
    clearOrders, 
    lang, 
    shopSettings 
  } = useShop();

  const t = translations[lang];

  // Supplier and notes state
  const [fournisseur, setFournisseur] = useState('');
  const [notes, setNotes] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualPrice, setManualPrice] = useState('');

  // Auto-load missing stock items into the active Order
  const handleLoadMissing = async () => {
    const missing = products.filter(p => p.qty <= p.min);
    if (!missing.length) {
      alert(lang === 'ar' ? 'جميع مستويات المواد كافية!' : 'Tous les articles sont en stock suffisant !');
      return;
    }

    let added = 0;
    for (const p of missing) {
      // Check if already in order list
      if (!orders.some(o => o.name === p.name)) {
        const suggestQty = Math.max(1, p.min - p.qty);
        await addOrder({
          id: 'ord_' + Date.now() + Math.random().toString(36).substring(2, 5),
          name: p.name,
          qty: suggestQty,
          price: p.buy
        });
        added++;
      }
    }
    
    if (added > 0) {
      alert(lang === 'ar' ? `تم تحميل ${added} مادة ناقصة في الطلبية` : `${added} articles manquants ajoutés.`);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = manualName.trim();
    if (!name) return;

    if (orders.some(o => o.name.toLowerCase() === name.toLowerCase())) {
      alert(lang === 'ar' ? 'هذه المادة مضافة بالفعل!' : 'Cet article est déjà dans la liste !');
      return;
    }

    const matched = products.find(p => p.name.toLowerCase() === name.toLowerCase());
    const parsedPrice = parseFloat(manualPrice) || (matched ? matched.buy : 0);

    await addOrder({
      id: 'ord_' + Date.now(),
      name,
      qty: 1,
      price: parsedPrice
    });

    setManualName('');
    setManualPrice('');
  };

  const handleQuickAddLow = async (name: string, suggested: number) => {
    if (orders.some(o => o.name === name)) return;
    const matched = products.find(p => p.name === name);
    await addOrder({
      id: 'ord_' + Date.now() + Math.random().toString(36).substring(2, 5),
      name,
      qty: suggested,
      price: matched ? matched.buy : 0
    });
  };

  // Build the EXACT visual format requested by the user
  const buildOrderText = () => {
    const shop = shopSettings?.shopName || 'Magasin';
    const supplierName = fournisseur.trim() || (lang === 'ar' ? 'المورد' : 'Fournisseur');
    const d = new Date().toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let totalVal = 0;

    let txt = `══════════════════════════════\n`;
    txt += `📦 BON DE COMMANDE\n`;
    txt += `══════════════════════════════\n`;
    txt += `🏪 Magasin  : ${shop}\n`;
    txt += `🤝 Fourn.   : ${supplierName}\n`;
    txt += `📅 Date     : ${d}\n`;
    txt += `──────────────────────────────\n`;
    
    orders.forEach((o, i) => {
      const num = String(i + 1).padStart(2, '0');
      const price = o.price || 0;
      const total = price * o.qty;
      totalVal += total;

      const padName = o.name.length > 15 ? o.name.substring(0, 13) + '..' : o.name.padEnd(15, ' ');
      const priceStr = price > 0 ? ` (${price.toLocaleString()} ${shopSettings?.currency || t.da})` : '';
      txt += `${num}. ${padName} × ${o.qty}${priceStr}\n`;
    });
    
    txt += `──────────────────────────────\n`;
    txt += `📊 Total articles : ${orders.length}\n`;
    if (totalVal > 0) {
      txt += `💰 Est. Total     : ${totalVal.toLocaleString()} ${shopSettings?.currency || t.da}\n`;
    }
    if (notes.trim()) {
      txt += `📝 Remarques : ${notes.trim()}\n`;
    }
    txt += `══════════════════════════════`;
    return txt;
  };

  // Action: Copy to clipboard
  const handleCopy = () => {
    const txt = buildOrderText();
    navigator.clipboard.writeText(txt).then(() => {
      alert(t.copied);
    });
  };

  // Action: WhatsApp send
  const handleWhatsApp = () => {
    const cleanPhone = (shopSettings?.supPhone || '').replace('+', '').trim();
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(buildOrderText())}`;
    window.open(url, '_blank');
  };

  // Action: Email send
  const handleEmail = () => {
    const subject = `${lang === 'ar' ? 'طلب سلع ومشتريات' : 'Bon de commande'} — ${new Date().toLocaleDateString()}`;
    const url = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildOrderText())}`;
    window.open(url, '_blank');
  };

  // Action: Print beautifully
  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    
    const shop = shopSettings?.shopName || 'Magasin';
    const supplierName = fournisseur.trim() || '—';
    const dateStr = new Date().toLocaleDateString();

    w.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Bon de commande</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1e293b; direction: ${lang === 'ar' ? 'rtl' : 'ltr'}; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #0f6e56; padding-bottom: 12px; }
          .header h2 { margin: 0; color: #0f6e56; }
          .metadata { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; font-size: 14px; background: #f8fafc; padding: 16px; rounded-xl: 12px; border: 1px solid #e2e8f0; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th { background: #f1f5f9; padding: 12px; font-weight: bold; border: 1px solid #cbd5e1; text-align: ${lang === 'ar' ? 'right' : 'left'}; }
          td { padding: 12px; border: 1px solid #e2e8f0; }
          .notes { margin-top: 24px; padding: 16px; background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px; font-size: 13px; }
          .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>📦 ${lang === 'ar' ? 'بون طلب سلعة' : 'BON DE COMMANDE'}</h2>
        </div>
        <div class="metadata">
          <div><strong>${lang === 'ar' ? '🏪 المحل:' : '🏪 Boutique :'}</strong> ${shop}</div>
          <div><strong>📅 التاريخ:' : '📅 Date :'}</strong> ${dateStr}</div>
          <div><strong>🤝 المورد:' : '🤝 Fournisseur :'}</strong> ${supplierName}</div>
          <div><strong>📊 إجمالي المواد:' : '📊 Total articles :'}</strong> ${orders.length}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 10%">#</th>
              <th>${lang === 'ar' ? 'اسم السلعة والمادة' : 'Désignation'}</th>
              <th style="width: 20%; text-align: center;">${lang === 'ar' ? 'الكمية المطلوبة' : 'Quantité'}</th>
            </tr>
          </thead>
          <tbody>
            ${orders.map((o, i) => `
              <tr>
                <td>${i + 1}</td>
                <td style="font-weight: bold;">${o.name}</td>
                <td style="text-align: center; font-weight: bold;">${o.qty}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ${notes.trim() ? `<div class="notes"><strong>📝 ${lang === 'ar' ? 'ملاحظات:' : 'Notes :'}</strong> ${notes}</div>` : ''}
        <div class="footer">
          Généré par Gestion Stock & Ventes
        </div>
        <script>window.print();</script>
      </body>
      </html>
    `);
    w.document.close();
  };

  const lowStockProducts = products.filter(p => p.qty <= p.min);

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>🛒 {t.orderForm}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">{t.orderSub}</p>
        </div>
        
        <div className="flex gap-2 shrink-0">
          <button 
            onClick={handleLoadMissing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl shadow-md text-sm font-semibold transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.loadMissing}</span>
          </button>
          
          {orders.length > 0 && (
            <button 
              onClick={clearOrders}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 active:scale-95 rounded-xl text-sm font-semibold transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.emptyOrder}</span>
            </button>
          )}
        </div>
      </div>

      {/* Two columns layout: Items At Risk vs Current Active Order List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Low Stock Suggestions (Left / 5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[400px]">
            <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
                <span>{t.itemsAtRisk}</span>
              </h2>
              <span className="text-xs text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-full font-mono">
                {lowStockProducts.length}
              </span>
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto divide-y divide-gray-100">
              {lowStockProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-slate-400">
                  <span className="text-3xl mb-1">✅</span>
                  <p className="text-xs font-semibold">{t.allStockGood}</p>
                </div>
              ) : (
                lowStockProducts.map(p => {
                  const isOrdered = orders.some(o => o.name === p.name);
                  const suggested = Math.max(1, p.min - p.qty);
                  return (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 text-sm truncate" title={p.name}>{p.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {t.qty}: <strong className="font-mono text-slate-800">{p.qty}</strong> / {t.minLimit}: {p.min}
                        </p>
                      </div>
                      <button
                        disabled={isOrdered}
                        onClick={() => handleQuickAddLow(p.name, suggested)}
                        className={`p-1.5 rounded-lg border text-xs font-bold shrink-0 active:scale-95 transition-all ${
                          isOrdered
                            ? 'bg-gray-50 text-slate-400 border-gray-100'
                            : 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700'
                        }`}
                      >
                        {isOrdered ? '✓' : `+${suggested}`}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Active Order Cart List (Right / 7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[400px]">
            <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-blue-600" />
                <span>{lang === 'ar' ? 'سلة الطلب الحالية' : 'Bon de commande actif'}</span>
              </h2>
              
              {/* Manual inline insertion form */}
              <form onSubmit={handleAddManual} className="flex gap-1.5 max-w-xs sm:max-w-md">
                <input 
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder={t.manualAdd}
                  className="px-2 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 w-28 sm:w-36"
                />
                <input 
                  type="number"
                  value={manualPrice}
                  onChange={(e) => setManualPrice(e.target.value)}
                  placeholder={lang === 'ar' ? 'السعر (إختياري)' : 'Prix (opt)'}
                  className="w-20 px-2 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button 
                  type="submit"
                  className="p-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-95 px-2"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-right sm:text-right border-collapse text-slate-800 text-sm">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100 text-xs font-bold text-slate-400">
                    <th className="px-4 py-2 text-right">{lang === 'ar' ? 'المادة' : 'Article'}</th>
                    <th className="px-4 py-2 text-center w-24">{t.qty}</th>
                    <th className="px-4 py-2 text-center w-28">{lang === 'ar' ? 'سعر الوحدة' : 'Prix Unit.'}</th>
                    <th className="px-4 py-2 text-center w-28">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
                    <th className="px-4 py-2 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400">
                        <ShoppingCart className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="text-xs">{lang === 'ar' ? 'سلة الطلب فارغة.' : 'Aucun article chargé.'}</p>
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/20">
                        <td className="px-4 py-2.5 font-semibold text-slate-800 text-sm">
                          {o.name}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <input 
                            type="number" 
                            min="1"
                            value={o.qty}
                            onChange={(e) => updateOrderQty(o.id, parseInt(e.target.value) || 1)}
                            className="w-16 px-1.5 py-1 text-center font-mono text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          <input 
                            type="number" 
                            min="0"
                            value={o.price || 0}
                            onChange={(e) => updateOrderQty(o.id, o.qty, parseFloat(e.target.value) || 0)}
                            className="w-20 px-1.5 py-1 text-center font-mono text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-2 text-center font-bold font-mono text-slate-900 text-xs">
                          {((o.price || 0) * o.qty).toLocaleString()} {shopSettings?.currency || t.da}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button
                            onClick={() => deleteOrder(o.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Total summary bar inside card */}
            {orders.length > 0 && (
              <div className="p-3 bg-blue-50 border-t border-blue-100 flex items-center justify-between px-6 text-sm font-bold text-blue-900">
                <span>{lang === 'ar' ? 'إجمالي قيمة الطلبية التقريبية:' : 'Total de commande estimatif :'}</span>
                <span className="font-mono text-base font-black">
                  {orders.reduce((sum, o) => sum + ((o.price || 0) * o.qty), 0).toLocaleString()} {shopSettings?.currency || t.da}
                </span>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Export / Information output box block */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
        
        {/* Title */}
        <h3 className="font-bold text-sm text-gray-800 flex items-center gap-1.5 border-b border-gray-100 pb-3">
          <FileText className="w-4 h-4 text-gray-500" />
          <span>{lang === 'ar' ? 'بنية الطلب المتولدة للمعلومات' : 'Aperçu du texte généré'}</span>
        </h3>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              {t.fournisseur}
            </label>
            <input 
              type="text"
              value={fournisseur}
              onChange={(e) => setFournisseur(e.target.value)}
              placeholder={lang === 'ar' ? 'مثال: شركة حمزة، أحمد المورد...' : 'Ex: SARL Atlas, Mohamed...'}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm placeholder-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              {t.remarques}
            </label>
            <input 
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={lang === 'ar' ? 'ملاحظات شحن، التوصيل...' : 'Ex: Livraison urgente avant 12h...'}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm placeholder-slate-400"
            />
          </div>
        </div>

        {/* Monospace display requested */}
        <div className="relative rounded-xl border border-slate-800 bg-slate-900 text-slate-300 p-4 font-mono text-xs whitespace-pre overflow-x-auto leading-relaxed shadow-inner max-h-[300px]">
          {orders.length > 0 ? buildOrderText() : (lang === 'ar' ? 'يرجى تحميل أو إضافة سلع لمعاينة الطلب هنا...' : 'Ajoutez des articles pour afficher le texte généré...')}
        </div>

        {/* Actions panel */}
        <div className="flex flex-wrap gap-2 pt-2 justify-end">
          <button
            onClick={handleCopy}
            disabled={orders.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs font-semibold transition-all"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t.copy}</span>
          </button>
          
          <button
            onClick={handleWhatsApp}
            disabled={orders.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs font-semibold transition-all shadow-md shadow-emerald-600/10"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t.whatsapp}</span>
          </button>
          
          <button
            onClick={handleEmail}
            disabled={orders.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs font-semibold transition-all shadow-md shadow-blue-600/10"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{t.email}</span>
          </button>
          
          <button
            onClick={handlePrint}
            disabled={orders.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs font-semibold transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.print}</span>
          </button>
        </div>

      </div>

    </div>
  );
}
