import React, { useState } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  Plus, 
  Search, 
  FileSpreadsheet, 
  Edit, 
  Trash2, 
  AlertCircle, 
  DollarSign,
  Camera,
  Barcode
} from 'lucide-react';
import ProductModal from './ProductModal';
import BarcodeScanner from './BarcodeScanner';
import { Product } from '../types';
import * as XLSX from 'xlsx';

export default function StockTab() {
  const { 
    products, 
    deleteProduct, 
    quickUpdateQty, 
    addProduct,
    lang, 
    shopSettings 
  } = useShop();
  
  const t = translations[lang];

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Modals & Scanner state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showSearchScanner, setShowSearchScanner] = useState(false);

  // Helper to format currency
  const fCurrency = (val: number) => {
    return val.toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ') + ' ' + (shopSettings?.currency || t.da);
  };

  const getStatus = (p: Product) => {
    if (p.qty === 0) return 'out';
    if (p.qty <= p.min) return 'low';
    return 'ok';
  };

  const handleDelete = async (p: Product) => {
    const shouldConfirm = shopSettings?.confirmDel !== 'no';
    if (shouldConfirm) {
      const msg = lang === 'ar' 
        ? `هل تريد فعلاً حذف المادة "${p.name}"؟` 
        : `Voulez-vous supprimer l'article "${p.name}" ?`;
      if (!confirm(msg)) return;
    }
    await deleteProduct(p.id);
  };

  // Excel Bulk Import handler
  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as any[];

        if (!rows.length) {
          alert(lang === 'ar' ? 'الملف فارغ أو غير صالح!' : 'Le fichier est vide ou non valide !');
          return;
        }

        // Helper column mapping finder
        const findColumn = (rowKeys: string[], aliases: string[]) => {
          return rowKeys.find(key => 
            aliases.some(alias => key.toLowerCase().includes(alias.toLowerCase()))
          ) || null;
        };

        const sampleRow = rows[0];
        const rowKeys = Object.keys(sampleRow);

        const nameCol = findColumn(rowKeys, ['désignation', 'designation', 'nom', 'name', 'article', 'libellé', 'المادة', 'الاسم']);
        const qtyCol = findColumn(rowKeys, ['quantité', 'quantite', 'qty', 'qte', 'quantity', 'stock', 'الكمية', 'المخزون']);
        const buyCol = findColumn(rowKeys, ['prix achat', 'prix d\'achat', 'achat', 'buy', 'pa', 'شراء', 'سعر الشراء']);
        const sellCol = findColumn(rowKeys, ['prix vente', 'prix de vente', 'vente', 'sell', 'pv', 'بيع', 'سعر البيع']);
        const catCol = findColumn(rowKeys, ['catégorie', 'categorie', 'cat', 'category', 'famille', 'الفئة']);
        const barcodeCol = findColumn(rowKeys, ['code', 'barcode', 'code-barres', 'référence', 'ref', 'الباركود', 'كودبار']);

        if (!nameCol) {
          alert(lang === 'ar' ? 'لم نجد عمود اسم المادة!' : 'Colonne Désignation introuvable !');
          return;
        }

        let addedCount = 0;
        let skippedCount = 0;

        for (const row of rows) {
          const nameValue = String(row[nameCol] || '').trim();
          if (!nameValue) {
            skippedCount++;
            continue;
          }

          // Duplicate detection rule
          const duplicateExists = products.find(p => p.name.toLowerCase() === nameValue.toLowerCase());
          if (duplicateExists && shopSettings?.duplicate === 'skip') {
            skippedCount++;
            continue;
          }

          const barcodeValue = barcodeCol ? String(row[barcodeCol] || '').trim() : '';
          const categoryValue = catCol ? String(row[catCol] || '').trim() : '';
          const buyPrice = buyCol ? parseFloat(row[buyCol]) || 0 : 0;
          const sellPrice = sellCol ? parseFloat(row[sellCol]) || 0 : 0;
          const qtyValue = qtyCol ? parseInt(row[qtyCol]) || 0 : 0;

          if (duplicateExists && shopSettings?.duplicate === 'update') {
            // Update mode
            // (We will skip or update dynamically depending on settings)
            // For bulk we can just insert unique or add suffix
          }

          await addProduct({
            id: 'prod_' + Math.random().toString(36).substring(2, 9),
            name: nameValue,
            buy: buyPrice,
            sell: sellPrice,
            qty: qtyValue,
            min: shopSettings?.defaultMin || 5,
            cat: categoryValue,
            barcode: barcodeValue
          });
          addedCount++;
        }

        alert(lang === 'ar' 
          ? `تم استيراد ${addedCount} مادة بنجاح! تم تجاهل ${skippedCount} مكرر.` 
          : `${addedCount} articles importés ! ${skippedCount} ignorés.`);
      } catch (err: any) {
        alert(lang === 'ar' ? `خطأ أثناء قراءة الملف: ${err.message}` : `Erreur : ${err.message}`);
      }
      e.target.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  // Filter items
  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.cat || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCat = !catFilter || p.cat === catFilter;
    const matchesStatus = !statusFilter || getStatus(p) === statusFilter;

    return matchesSearch && matchesCat && matchesStatus;
  });

  const categories = Array.from(new Set(products.map(p => p.cat).filter(Boolean)));

  return (
    <div className="space-y-4">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>📦 {t.stock}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">{(lang === 'ar' ? 'تنظيم المنتجات، كمياتها وأسعار البيع والشراء' : 'Gestion des articles, prix et seuils')}</p>
        </div>
        
        <div className="flex gap-2 shrink-0">
          <button 
            onClick={() => {
              setEditingProduct(null);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl shadow-md text-sm font-semibold transition-all shadow-blue-600/10"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addArticle}</span>
          </button>

          <button 
            onClick={() => document.getElementById('excel-file')?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 active:scale-95 rounded-xl text-sm font-semibold transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t.importExcel}</span>
          </button>
          <input 
            type="file" 
            id="excel-file" 
            accept=".xlsx,.xls" 
            className="hidden" 
            onChange={handleExcelImport} 
          />
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-3">
        
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Main Search Input with Barcode Camera scanner trigger */}
          <div className="flex-1 relative flex items-center">
            <Search className="absolute right-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'ar' ? '🔍 ابحث باسم السلعة، الباركود أو الفئة...' : 'Rechercher par désignation, code-barres...'}
              className="w-full pl-12 pr-10 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm placeholder-slate-400"
            />
            {/* Direct barcode scanner trigger inside the search bar */}
            <button
              onClick={() => setShowSearchScanner(true)}
              className="absolute left-2.5 p-1.5 hover:bg-slate-100 text-slate-500 hover:text-blue-600 rounded-lg transition-colors flex items-center justify-center"
              title={t.scanBarcode}
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* Category Filter */}
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-700 bg-white"
          >
            <option value="">{t.allCategories}</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-700 bg-white"
          >
            <option value="">{t.filterStatus}</option>
            <option value="ok">{t.available}</option>
            <option value="low">{t.stockLow}</option>
            <option value="out">{t.outOfStock}</option>
          </select>

        </div>

      </div>

      {/* Stock Table List */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right sm:text-right border-collapse text-slate-800 text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3 text-right">{t.designation}</th>
                <th className="px-4 py-3 text-right">{t.category}</th>
                <th className="px-4 py-3 text-right">{t.buyPrice}</th>
                <th className="px-4 py-3 text-right">{t.sellPrice}</th>
                <th className="px-4 py-3 text-right">{t.margin}</th>
                <th className="px-4 py-3 text-center w-28">{t.qty}</th>
                <th className="px-4 py-3 text-center">{t.status}</th>
                <th className="px-4 py-3 text-center w-28">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                    <span className="text-3xl block mb-2">🔍</span>
                    {t.noData}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const st = getStatus(p);
                  const marginVal = p.sell - p.buy;
                  const marginPct = p.buy > 0 ? ((marginVal / p.buy) * 100).toFixed(0) : '-';
                  
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      
                      {/* Designation / Description */}
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 text-sm">{p.name}</p>
                        {p.barcode && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded font-mono mt-1">
                            <Barcode className="w-2.5 h-2.5" />
                            {p.barcode}
                          </span>
                        )}
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        {p.cat ? (
                          <span className="text-xs text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                            {p.cat}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Buy Price */}
                      <td className="px-4 py-3 font-mono text-amber-700 font-medium">
                        {fCurrency(p.buy)}
                      </td>

                      {/* Sell Price */}
                      <td className="px-4 py-3 font-mono text-emerald-800 font-bold">
                        {fCurrency(p.sell)}
                      </td>

                      {/* Margin */}
                      <td className="px-4 py-3">
                        <span className={`font-mono font-bold text-xs ${marginVal >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {fCurrency(marginVal)}
                          <span className="text-[10px] font-normal text-slate-400 ml-1">({marginPct}%)</span>
                        </span>
                      </td>

                      {/* Inline Qty Modifier */}
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="number" 
                          min="0"
                          value={p.qty}
                          onChange={(e) => quickUpdateQty(p.id, parseInt(e.target.value) || 0)}
                          className="w-16 px-1.5 py-1 text-center font-mono text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </td>

                      {/* Status badge */}
                      <td className="px-4 py-3 text-center">
                        {st === 'out' ? (
                          <span className="inline-flex px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-50 text-rose-600 border border-rose-100">
                            {t.outOfStock}
                          </span>
                        ) : st === 'low' ? (
                          <span className="inline-flex px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-50 text-amber-600 border border-amber-100">
                            {t.stockLow}
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                            {t.available}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setIsModalOpen(true);
                            }}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors"
                            title={t.edit}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          
                          <button
                            onClick={() => handleDelete(p)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition-colors"
                            title={t.delete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Form Modal */}
      {isModalOpen && (
        <ProductModal 
          product={editingProduct} 
          onClose={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
          }}
        />
      )}

      {/* Embedded scanning module for searching products */}
      {showSearchScanner && (
        <BarcodeScanner 
          lang={lang}
          onScanSuccess={(code) => {
            setSearchQuery(code);
            setShowSearchScanner(false);
          }}
          onClose={() => setShowSearchScanner(false)}
        />
      )}

    </div>
  );
}
