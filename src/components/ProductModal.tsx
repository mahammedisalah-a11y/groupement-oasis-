import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { X, Camera, Barcode } from 'lucide-react';
import { Product } from '../types';
import BarcodeScanner from './BarcodeScanner';

interface ProductModalProps {
  product: Product | null; // Null means adding new product
  onClose: () => void;
  prefilledBarcode?: string;
}

export default function ProductModal({ product, onClose, prefilledBarcode }: ProductModalProps) {
  const { addProduct, updateProduct, products, lang, shopSettings } = useShop();
  const t = translations[lang];

  const [name, setName] = useState('');
  const [buy, setBuy] = useState<number | ''>('');
  const [sell, setSell] = useState<number | ''>('');
  const [qty, setQty] = useState<number | ''>('');
  const [min, setMin] = useState<number | ''>('');
  const [cat, setCat] = useState('');
  const [barcode, setBarcode] = useState('');
  
  const [showScanner, setShowScanner] = useState(false);

  // Load existing values for edit mode
  useEffect(() => {
    if (product) {
      setName(product.name);
      setBuy(product.buy);
      setSell(product.sell);
      setQty(product.qty);
      setMin(product.min);
      setCat(product.cat || '');
      setBarcode(product.barcode || '');
    } else {
      // Set default minimum threshold
      setMin(shopSettings?.defaultMin || 5);
      setQty(0);
      setBarcode(prefilledBarcode || '');
    }
  }, [product, shopSettings, prefilledBarcode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const buyPrice = Number(buy) || 0;
    const sellPrice = Number(sell) || 0;
    const currentQty = Number(qty) || 0;
    const minThreshold = Number(min) || 5;

    if (product) {
      // Edit mode
      await updateProduct({
        ...product,
        name: name.trim(),
        buy: buyPrice,
        sell: sellPrice,
        qty: currentQty,
        min: minThreshold,
        cat: cat.trim(),
        barcode: barcode.trim()
      });
    } else {
      // Add mode
      await addProduct({
        id: 'prod_' + Math.random().toString(36).substring(2, 9),
        name: name.trim(),
        buy: buyPrice,
        sell: sellPrice,
        qty: currentQty,
        min: minThreshold,
        cat: cat.trim(),
        barcode: barcode.trim()
      });
    }
    onClose();
  };

  // Profit calculations
  const buyNum = Number(buy) || 0;
  const sellNum = Number(sell) || 0;
  const marginAmt = sellNum - buyNum;
  const marginPct = buyNum > 0 ? ((marginAmt / buyNum) * 100).toFixed(1) : '0';

  // Get unique categories for autocompleting list
  const categories = Array.from(new Set(products.map(p => p.cat).filter(Boolean)));

  return (
    <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[1000] p-4 font-sans backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 text-slate-850">
          <span className="font-bold text-base flex items-center gap-2">
            <span>{product ? `✏️ ${t.edit}` : `➕ ${t.addArticle}`}</span>
          </span>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto max-h-[80vh] flex-1">
          
          {/* Product Name */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              * {t.designation}
            </label>
            <input 
              type="text" 
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'ar' ? 'أدخل اسم السلعة بالتفصيل...' : 'Ex: Clé à molette 12", Ciment Lafarge...'}
              className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm placeholder-slate-400"
            />
          </div>

          {/* Barcode & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Barcode with camera scan embed */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                <Barcode className="w-3.5 h-3.5 text-slate-400" />
                <span>{t.barcode}</span>
              </label>
              <div className="relative flex rounded-xl border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500">
                <input 
                  type="text" 
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder={lang === 'ar' ? 'كود بار (اختياري)...' : 'Code-barres...'}
                  className="flex-1 px-3.5 py-2 border-0 focus:outline-none text-sm placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowScanner(true)}
                  className="px-3 bg-slate-50 hover:bg-slate-100 border-l border-slate-200 text-slate-600 hover:text-emerald-600 active:scale-95 transition-all flex items-center justify-center"
                  title={t.scanBarcode}
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                {t.category}
              </label>
              <input 
                type="text" 
                value={cat}
                onChange={(e) => setCat(e.target.value)}
                placeholder={lang === 'ar' ? 'الفئة (أدوات، كهرباء...)' : 'Ex: Sanitaire, Outillage...'}
                list="cats-list"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm placeholder-slate-400"
              />
              <datalist id="cats-list">
                {categories.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>

          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-2 gap-4">
            
            {/* Buy Price */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                {t.buyPrice} ({shopSettings?.currency || t.da})
              </label>
              <input 
                type="number" 
                min="0"
                step="0.01"
                value={buy}
                onChange={(e) => setBuy(e.target.value !== '' ? parseFloat(e.target.value) : '')}
                placeholder="0.00"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-mono text-amber-700"
              />
            </div>

            {/* Sell Price */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                {t.sellPrice} ({shopSettings?.currency || t.da})
              </label>
              <input 
                type="number" 
                min="0"
                step="0.01"
                value={sell}
                onChange={(e) => setSell(e.target.value !== '' ? parseFloat(e.target.value) : '')}
                placeholder="0.00"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-mono text-emerald-700 font-semibold"
              />
            </div>

          </div>

          {/* Margins indicator */}
          {buyNum > 0 && sellNum > 0 && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs flex justify-between items-center">
              <span className="font-semibold text-emerald-800">{t.marginPreview}</span>
              <span className={`font-mono font-bold ${marginAmt >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                {marginAmt.toLocaleString()} {shopSettings?.currency || t.da} ({marginPct}%)
              </span>
            </div>
          )}

          {/* Quantity & Alarm */}
          <div className="grid grid-cols-2 gap-4">
            
            {/* Stock Level */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                {t.qty}
              </label>
              <input 
                type="number" 
                min="0"
                value={qty}
                onChange={(e) => setQty(e.target.value !== '' ? parseInt(e.target.value) : '')}
                placeholder="0"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-mono"
              />
            </div>

            {/* Threshold level */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                {t.minLimit}
              </label>
              <input 
                type="number" 
                min="0"
                value={min}
                onChange={(e) => setMin(e.target.value !== '' ? parseInt(e.target.value) : '')}
                placeholder="5"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm font-mono text-amber-600"
              />
            </div>

          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 flex gap-3 justify-end">
            <button 
              type="button" 
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 hover:text-slate-800 text-sm font-medium transition-colors"
            >
              {t.cancel}
            </button>
            <button 
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-600/15 transition-all"
            >
              {product ? t.edit : t.add}
            </button>
          </div>

        </form>

      </div>

      {/* Embedded scanning module */}
      {showScanner && (
        <BarcodeScanner 
          lang={lang}
          onScanSuccess={(code) => {
            setBarcode(code);
            setShowScanner(false);
          }}
          onClose={() => setShowScanner(false)}
        />
      )}

    </div>
  );
}
