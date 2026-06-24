import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  ShoppingBag, 
  Trash2, 
  AlertTriangle, 
  Camera, 
  Search, 
  Check, 
  RotateCcw,
  Barcode
} from 'lucide-react';
import { Vente, Product } from '../types';
import BarcodeScanner from './BarcodeScanner';

export default function VenteTab() {
  const { 
    products, 
    ventes, 
    addVente, 
    deleteVente, 
    lang, 
    shopSettings,
    selectedVenteProduct,
    setSelectedVenteProduct
  } = useShop();

  const t = translations[lang];

  // Form states
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [sellQty, setSellQty] = useState<number | ''>('');
  const [sellPrice, setSellPrice] = useState<number | ''>('');
  const [barcodeInput, setBarcodeInput] = useState('');
  
  // Scanner state
  const [showScanner, setShowScanner] = useState(false);

  // Helper to format currency
  const fCurrency = (val: number) => {
    return val.toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ') + ' ' + (shopSettings?.currency || t.da);
  };

  // Helper to select a product
  const selectProduct = (p: Product) => {
    setSelectedProduct(p);
    setProductSearch(p.name);
    setSellPrice(p.sell);
    setSellQty(1);
    setBarcodeInput('');
  };

  // Consume globally-scanned product
  React.useEffect(() => {
    if (selectedVenteProduct) {
      selectProduct(selectedVenteProduct);
      setSelectedVenteProduct(null);
    }
  }, [selectedVenteProduct, setSelectedVenteProduct]);

  // Barcode manual search / Scanner gun support (auto-match on change or key enter)
  const handleBarcodeSearch = (code: string) => {
    setBarcodeInput(code);
    const trimmed = code.trim();
    if (!trimmed) return;

    const matched = products.find(p => p.barcode === trimmed);
    if (matched) {
      selectProduct(matched);
    }
  };

  // Enter key support for hardware barcode scanners
  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const matched = products.find(p => p.barcode === barcodeInput.trim());
      if (matched) {
        selectProduct(matched);
      } else {
        alert(lang === 'ar' ? 'عذراً، لم نجد أي مادة بهذا الباركود!' : 'Aucun article trouvé pour ce code-barres !');
      }
    }
  };

  const handleAutocompleteSelect = (name: string) => {
    setProductSearch(name);
    const matched = products.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (matched) {
      selectProduct(matched);
    }
  };

  const handleRegisterSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    
    const qty = Number(sellQty) || 1;
    const price = Number(sellPrice) || selectedProduct.sell;

    if (selectedProduct.qty < qty) {
      alert(
        lang === 'ar' 
          ? `الكمية المطلوبة أكبر من المتوفرة بالمخزن! (${selectedProduct.qty} متوفرة فقط)` 
          : `Quantité insuffisante en stock ! (${selectedProduct.qty} disponible)`
      );
      return;
    }

    const total = qty * price;
    const benefit = (price - selectedProduct.buy) * qty;

    const now = new Date();
    const newVente: Vente = {
      id: 'sale_' + Date.now(),
      productId: selectedProduct.id,
      name: selectedProduct.name,
      qty,
      priceSell: price,
      priceBuy: selectedProduct.buy,
      benefit,
      total,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5)
    };

    await addVente(newVente);

    // Reset inputs
    setSelectedProduct(null);
    setProductSearch('');
    setSellQty('');
    setSellPrice('');
    setBarcodeInput('');
  };

  // Daily recap variables
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySalesList = ventes.filter(v => v.date === todayStr);
  const todayRevenue = todaySalesList.reduce((sum, v) => sum + v.total, 0);
  const todayProfit = todaySalesList.reduce((sum, v) => sum + v.benefit, 0);

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <span>💰 {t.vente}</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">{t.newSale}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left Side: POS Form (2 cols) */}
        <div className="xl:col-span-2 space-y-4">
          
          {/* POS Input Panel */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
            
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <span className="font-bold text-sm text-blue-800 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4" />
                <span>{t.newSale}</span>
              </span>
              
              {/* Hardware Barcode input container */}
              <div className="relative flex items-center rounded-lg border border-gray-200 overflow-hidden bg-white max-w-xs focus-within:ring-2 focus-within:ring-blue-500">
                <Barcode className="w-4 h-4 text-slate-400 ml-2 shrink-0" />
                <input 
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => handleBarcodeSearch(e.target.value)}
                  onKeyDown={handleBarcodeKeyDown}
                  placeholder={lang === 'ar' ? 'امسح بجهاز الباركود هنا...' : 'Scanner pistolet...'}
                  className="w-full px-2 py-1 text-xs border-0 focus:outline-none"
                />
              </div>
            </div>

            {/* Input Selection Group */}
            <form onSubmit={handleRegisterSale} className="space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Search / Autocomplete Field */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                    {lang === 'ar' ? 'اسم السلعة / المادة' : 'Désignation article'}
                  </label>
                  <div className="relative flex items-center rounded-xl border border-gray-200 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-blue-500">
                    <input 
                      type="text" 
                      value={productSearch}
                      onChange={(e) => handleAutocompleteSelect(e.target.value)}
                      placeholder={lang === 'ar' ? '🔍 اكتب اسم المادة للبحث...' : 'Saisir le nom de l\'article...'}
                      list="vente-products-dl"
                      className="w-full px-3.5 py-2.5 border-0 focus:outline-none text-sm placeholder-slate-400"
                    />
                    <datalist id="vente-products-dl">
                      {products.map(p => <option key={p.id} value={p.name} />)}
                    </datalist>

                    {/* Camera scan button inside the select */}
                    <button
                      type="button"
                      onClick={() => setShowScanner(true)}
                      className="px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 border-l border-gray-200 text-gray-600 hover:text-blue-600 transition-colors flex items-center gap-1.5 text-xs font-semibold shrink-0"
                      title={t.scanBarcode}
                    >
                      <Camera className="w-4 h-4" />
                      <span className="hidden sm:inline">{t.cameraScan}</span>
                    </button>
                  </div>
                </div>

                {/* Qty field */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                    {t.saleQty}
                  </label>
                  <input 
                    type="number" 
                    min="1"
                    required
                    value={sellQty}
                    onChange={(e) => setSellQty(e.target.value !== '' ? parseInt(e.target.value) : '')}
                    placeholder="1"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono"
                  />
                </div>

              </div>

              {/* Sell Price (Auto/Manual) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                    {t.unitSellPrice} ({shopSettings?.currency || t.da})
                  </label>
                  <input 
                    type="number" 
                    min="0"
                    step="0.01"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value !== '' ? parseFloat(e.target.value) : '')}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono text-blue-800 font-bold"
                  />
                </div>

                {/* Live Stock Indicators */}
                <div className="flex items-end">
                  {selectedProduct ? (
                    <div className="w-full p-2.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider block">
                          {t.enStock}
                        </span>
                        <span className="font-bold text-sm text-slate-800 font-mono">
                          {selectedProduct.qty} {lang === 'ar' ? 'وحدة' : 'unités'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider block">
                          {t.buyPrice}
                        </span>
                        <span className="font-semibold text-xs text-slate-500 font-mono">
                          {fCurrency(selectedProduct.buy)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-11 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400">
                      {lang === 'ar' ? 'اختر مادة لعرض تفاصيل مخزونها' : 'Sélectionnez un article...'}
                    </div>
                  )}
                </div>

              </div>

              {/* Warning on stock deficiency */}
              {selectedProduct && selectedProduct.qty < (Number(sellQty) || 1) && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs flex items-center gap-2 text-rose-600">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar' 
                      ? 'تحذير: الكمية المطلوبة غير متوفرة بالكامل!' 
                      : 'Attention : quantité demandée supérieure au stock !'}
                  </span>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex items-center justify-between pt-2">
                <div className="text-sm font-bold text-slate-700 font-mono">
                  {selectedProduct && sellQty ? (
                    <span>
                      {t.total}: <strong className="text-blue-700 text-base">
                        {fCurrency((Number(sellQty) || 0) * (Number(sellPrice) || selectedProduct.sell))}
                      </strong>
                    </span>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={!selectedProduct}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-md flex items-center gap-1.5 ${
                    selectedProduct 
                      ? 'bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-blue-600/10' 
                      : 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{t.saveSale}</span>
                </button>
              </div>

            </form>

          </div>

          {/* Today Ventes table */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              <h2 className="font-bold text-gray-800 text-sm">
                {t.dailyRecap}
              </h2>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-right sm:text-right border-collapse text-gray-800 text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider">
                    <th className="px-4 py-3 text-right">{t.time}</th>
                    <th className="px-4 py-3 text-right">{t.designation}</th>
                    <th className="px-4 py-3 text-center">{t.qty}</th>
                    <th className="px-4 py-3 text-right">{t.unitPrice}</th>
                    <th className="px-4 py-3 text-right">{t.total}</th>
                    <th className="px-4 py-3 text-right">{t.margin}</th>
                    <th className="px-4 py-3 text-center w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todaySalesList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                        {lang === 'ar' ? 'لا توجد مبيعات مسجلة اليوم.' : 'Aucune transaction aujourd\'hui.'}
                      </td>
                    </tr>
                  ) : (
                    [...todaySalesList].reverse().map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3 text-slate-400 font-mono text-xs">{v.time}</td>
                        <td className="px-4 py-3 font-semibold text-slate-900">{v.name}</td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-slate-700">{v.qty}</td>
                        <td className="px-4 py-3 font-mono text-slate-500">{fCurrency(v.priceSell)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">{fCurrency(v.total)}</td>
                        <td className="px-4 py-3 font-mono text-emerald-600 font-semibold">+{fCurrency(v.benefit)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={async () => {
                              if (confirm(t.cancelSale)) {
                                await deleteVente(v.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded transition-colors"
                            title={t.cancelSale}
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Side: Recap widgets (1 col) */}
        <div className="space-y-4">
          
          {/* Revenue */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm text-center">
            <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
              {t.revenue.toUpperCase()}
            </span>
            <p className="text-2xl font-black text-blue-600 font-mono mt-1">
              {fCurrency(todayRevenue)}
            </p>
            <span className="text-[10px] text-gray-500 mt-1 block">
              {todaySalesList.length} {t.transactions}
            </span>
          </div>

          {/* Gross profit */}
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm text-center">
            <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
              {t.profit.toUpperCase()}
            </span>
            <p className="text-2xl font-black text-emerald-600 font-mono mt-1">
              {fCurrency(todayProfit)}
            </p>
            <span className="text-[10px] text-gray-500 mt-1 block">
              {lang === 'ar' ? 'هامش الربح المسجل لليوم' : 'Marge nette du jour'}
            </span>
          </div>

          {/* Guidelines */}
          <div className="border border-gray-200 rounded-2xl p-5 bg-white border-r-4 border-r-orange-400 shadow-sm space-y-3 text-gray-800">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
              <Barcode className="w-4 h-4 text-blue-600" />
              <span>{lang === 'ar' ? 'مسح الباركود السريع' : 'Scanner de Caisse'}</span>
            </h3>
            <ul className="text-xs text-gray-600 space-y-2 list-disc pl-4 leading-relaxed">
              <li>
                {lang === 'ar' 
                  ? 'يمكنك استعمال كاميرا هاتفك أو حاسوبك بمسح باركود السلعة مباشرة للتعرف عليها.' 
                  : 'Utilisez la caméra de votre téléphone/PC pour scanner l\'article directement.'}
              </li>
              <li>
                {lang === 'ar' 
                  ? 'إذا كنت تملك مسدس باركود USB، فقط قم بمسح الرمز وسيتعرف النظام عليه تلقائياً.' 
                  : 'Si vous possédez un pistolet laser USB, scannez le code-barres et il sera chargé.'}
              </li>
              <li>
                {lang === 'ar' 
                  ? 'عند إتمام عملية البيع يتم خصم كمية المادة من المخزن فوراً ومزامنتها مع حواسيب العمال.' 
                  : 'La vente déduit le stock instantanément et synchronise les écrans des employés.'}
              </li>
            </ul>
          </div>

        </div>

      </div>

      {/* Embedded scanning modal */}
      {showScanner && (
        <BarcodeScanner 
          lang={lang}
          onScanSuccess={(code) => {
            const matched = products.find(p => p.barcode === code);
            if (matched) {
              selectProduct(matched);
            } else {
              alert(
                lang === 'ar' 
                  ? `لم يتم العثور على مادة بالرمز: ${code}` 
                  : `Aucun article trouvé pour le code : ${code}`
              );
            }
            setShowScanner(false);
          }}
          onClose={() => setShowScanner(false)}
        />
      )}

    </div>
  );
}
