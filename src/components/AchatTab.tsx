import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  FileText, 
  Trash2, 
  Plus, 
  FileSpreadsheet, 
  History, 
  User, 
  Check, 
  Eye, 
  AlertCircle
} from 'lucide-react';
import { Achat, AchatRow } from '../types';
import * as XLSX from 'xlsx';

export default function AchatTab() {
  const { 
    products, 
    achats, 
    addAchat, 
    deleteAchat, 
    lang, 
    shopSettings 
  } = useShop();

  const t = translations[lang];

  // Supplier & form states
  const [supplier, setSupplier] = useState('');
  const [phone, setPhone] = useState('');
  const [invoice, setInvoice] = useState('');
  const [date, setDate] = useState('');

  // Items rows
  const [rows, setRows] = useState<AchatRow[]>([]);
  
  // History toggle
  const [showHistory, setShowHistory] = useState(false);

  // Helper to format currency
  const fCurrency = (val: number) => {
    return val.toLocaleString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ') + ' ' + (shopSettings?.currency || t.da);
  };

  useEffect(() => {
    // Set default today's date
    setDate(new Date().toISOString().slice(0, 10));
  }, []);

  const handleAddRow = () => {
    setRows([
      ...rows,
      {
        _id: 'row_' + Math.random().toString(36).substring(2, 9),
        name: '',
        qty: 1,
        buy: 0,
        sell: 0,
        updateStock: true
      }
    ]);
  };

  const handleRemoveRow = (id: string) => {
    setRows(rows.filter(r => r._id !== id));
  };

  const handleRowChange = (id: string, field: keyof AchatRow, value: any) => {
    setRows(rows.map(r => {
      if (r._id === id) {
        const updated = { ...r, [field]: value };
        
        // Autocomplete search: if typing existing name, autofill buy/sell prices
        if (field === 'name') {
          const matched = products.find(p => p.name.toLowerCase() === String(value).trim().toLowerCase());
          if (matched) {
            updated.buy = matched.buy;
            updated.sell = matched.sell;
          }
        }
        return updated;
      }
      return r;
    }));
  };

  // Excel Bulk upload to fill rows
  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const excelRows = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as any[];

        if (!excelRows.length) {
          alert(lang === 'ar' ? 'الملف فارغ!' : 'Le fichier est vide !');
          return;
        }

        const findColumn = (rowKeys: string[], aliases: string[]) => {
          return rowKeys.find(key => aliases.some(alias => key.toLowerCase().includes(alias.toLowerCase()))) || null;
        };

        const first = excelRows[0];
        const keys = Object.keys(first);

        const nameCol = findColumn(keys, ['désignation', 'designation', 'nom', 'name', 'article', 'المادة', 'الاسم']);
        const qtyCol = findColumn(keys, ['quantité', 'quantite', 'qty', 'qte', 'quantity', 'الكمية']);
        const buyCol = findColumn(keys, ['achat', 'buy', 'pa', 'شراء', 'سعر الشراء']);
        const sellCol = findColumn(keys, ['vente', 'sell', 'pv', 'بيع', 'سعر البيع']);

        if (!nameCol) {
          alert(lang === 'ar' ? 'لم نجد عمود اسم المادة!' : 'Colonne Désignation introuvable !');
          return;
        }

        const newRows: AchatRow[] = excelRows.map((row, idx) => {
          const nameValue = String(row[nameCol] || '').trim();
          const matched = products.find(p => p.name.toLowerCase() === nameValue.toLowerCase());

          return {
            _id: 'row_' + idx + Math.random().toString(36).substring(2, 5),
            name: nameValue,
            qty: qtyCol ? parseInt(row[qtyCol]) || 1 : 1,
            buy: buyCol ? parseFloat(row[buyCol]) || (matched ? matched.buy : 0) : (matched ? matched.buy : 0),
            sell: sellCol ? parseFloat(row[sellCol]) || (matched ? matched.sell : 0) : (matched ? matched.sell : 0),
            updateStock: true
          };
        }).filter(r => r.name);

        setRows([...rows, ...newRows]);
        alert(lang === 'ar' ? `تم تحميل ${newRows.length} مادة من ملف إكسل!` : `${newRows.length} articles importés.`);
      } catch (err: any) {
        alert('Error: ' + err.message);
      }
      e.target.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  const handleValidateAchat = async () => {
    const sName = supplier.trim();
    if (!sName) {
      alert(lang === 'ar' ? 'يرجى إدخال اسم المورد!' : 'Le nom du fournisseur est obligatoire !');
      return;
    }

    if (!rows.length) {
      alert(lang === 'ar' ? 'قائمة الفاتورة فارغة!' : 'La facture est vide !');
      return;
    }

    const invalidRow = rows.find(r => !r.name.trim() || r.buy <= 0);
    if (invalidRow) {
      alert(lang === 'ar' ? 'تأكد من إدخال اسم السلعة وسعر شراء أكبر من الصفر لجميع المواد!' : 'Vérifiez les désignations et les prix d\'achat !');
      return;
    }

    const totalInvoice = rows.reduce((sum, r) => sum + r.qty * r.buy, 0);

    const newAchat: Achat = {
      id: 'achat_' + Date.now(),
      date,
      supplier: sName,
      invoice: invoice.trim(),
      total: totalInvoice,
      rows,
      validated: new Date().toISOString()
    };

    await addAchat(newAchat);

    // Reset Form
    setSupplier('');
    setPhone('');
    setInvoice('');
    setRows([]);
    alert(lang === 'ar' ? 'تم اعتماد الفاتورة وتحديث المخازن بنجاح! ✅' : 'Facture validée et stock mis à jour ! ✅');
  };

  const handlePastAchatDetail = (a: Achat) => {
    const formattedRows = a.rows.map((r, i) => 
      `${i+1}. ${r.name} — ${r.qty} × ${fCurrency(r.buy)} = ${fCurrency(r.qty * r.buy)}`
    ).join('\n');
    
    alert(`
      🧾 ${t.invoiceNumber}: ${a.invoice || '—'}
      🏪 ${t.supplierName}: ${a.supplier}
      📅 ${t.purchaseDate}: ${a.date}
      💰 ${t.invoiceTotal}: ${fCurrency(a.total)}
      
      ----------------------------------------
      ${formattedRows}
    `);
  };

  const totalInvoiceAmt = rows.reduce((s, r) => s + r.qty * r.buy, 0);
  const totalUnits = rows.reduce((s, r) => s + r.qty, 0);

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>🧾 {t.purchaseInvoice}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">{t.purchaseSub}</p>
        </div>
        
        <div className="flex gap-2 shrink-0">
          <button 
            onClick={() => document.getElementById('excel-achat')?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 active:scale-95 rounded-xl text-sm font-semibold transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{t.importExcel}</span>
          </button>
          <input 
            type="file" 
            id="excel-achat" 
            accept=".xlsx,.xls" 
            className="hidden" 
            onChange={handleExcelImport} 
          />

          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white active:scale-95 rounded-xl text-sm font-semibold transition-all"
          >
            <History className="w-4 h-4" />
            <span>{t.purchaseHistory}</span>
          </button>
        </div>
      </div>

      {/* Supplier Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 space-y-4">
        <h2 className="font-bold text-sm text-slate-800 flex items-center gap-1 border-b border-gray-100 pb-2">
          <User className="w-4 h-4 text-slate-400" />
          <span>{t.supplierInfo}</span>
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">* {t.supplierName}</label>
            <input 
              type="text"
              required
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="Ex: SARL Atlas, Hamza..."
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.phone}</label>
            <input 
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0555..."
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.invoiceNumber}</label>
            <input 
              type="text"
              value={invoice}
              onChange={(e) => setInvoice(e.target.value)}
              placeholder="F-2026-003..."
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.purchaseDate}</label>
            <input 
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Invoice Items Grid */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        
        <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-sm flex items-center gap-1">
            <FileText className="w-4 h-4 text-slate-400" />
            <span>{t.purchasedItems}</span>
          </h2>
          <button
            onClick={handleAddRow}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-blue-600/10"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.addPurchasedItem}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right sm:text-right border-collapse text-slate-800 text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-slate-500">
                <th className="px-4 py-3 text-right" style={{ width: '35%' }}>{t.designation}</th>
                <th className="px-4 py-3 text-center" style={{ width: '12%' }}>{t.qtyPurchased}</th>
                <th className="px-4 py-3 text-right" style={{ width: '15%' }}>{t.buyPrice}</th>
                <th className="px-4 py-3 text-right" style={{ width: '15%' }}>{t.sellPriceUnit}</th>
                <th className="px-4 py-3 text-right" style={{ width: '13%' }}>{t.total}</th>
                <th className="px-4 py-3 text-center" style={{ width: '10%' }}>{t.updateStockCheck}</th>
                <th className="px-4 py-3 text-center" style={{ width: '5%' }}></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-2 animate-pulse" />
                    <p className="text-xs">
                      {lang === 'ar' ? 'اضغط على زر الإضافة لتسجيل المواد المستلمة.' : 'Ajoutez des articles à la facture pour commencer.'}
                    </p>
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const lineTotal = row.qty * row.buy;
                  const isExisting = products.some(p => p.name.toLowerCase() === row.name.trim().toLowerCase());
                  
                  return (
                    <tr key={row._id} className="hover:bg-slate-50/50">
                      
                      {/* Name Autocomplete input */}
                      <td className="px-4 py-2">
                        <input 
                          type="text"
                          value={row.name}
                          required
                          onChange={(e) => handleRowChange(row._id, 'name', e.target.value)}
                          placeholder={lang === 'ar' ? 'اكتب اسم المادة...' : 'Nom de l\'article...'}
                          list="achat-autocomplete-dl"
                          className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <datalist id="achat-autocomplete-dl">
                          {products.map(p => <option key={p.id} value={p.name} />)}
                        </datalist>
                        {row.name && (
                          <span className={`text-[10px] font-bold mt-1 inline-block ${isExisting ? 'text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded' : 'text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded'}`}>
                            {isExisting 
                              ? (lang === 'ar' ? 'متوفر بالمخزن' : 'Existe déjà') 
                              : (lang === 'ar' ? 'سلعة جديدة كلياً' : 'Nouvel article')}
                          </span>
                        )}
                      </td>

                      {/* Quantity */}
                      <td className="px-4 py-2 text-center">
                        <input 
                          type="number"
                          min="1"
                          value={row.qty}
                          onChange={(e) => handleRowChange(row._id, 'qty', parseInt(e.target.value) || 1)}
                          className="w-20 px-2 py-1.5 text-center font-mono text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </td>

                      {/* Buy Price */}
                      <td className="px-4 py-2">
                        <input 
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.buy || ''}
                          onChange={(e) => handleRowChange(row._id, 'buy', parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="w-full px-3 py-1.5 font-mono text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-amber-700"
                        />
                      </td>

                      {/* Sell Price (Suggested) */}
                      <td className="px-4 py-2">
                        <input 
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.sell || ''}
                          onChange={(e) => handleRowChange(row._id, 'sell', parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="w-full px-3 py-1.5 font-mono text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-blue-800"
                        />
                      </td>

                      {/* Total Line Amount */}
                      <td className="px-4 py-2 font-mono font-bold text-slate-800">
                        {lineTotal > 0 ? fCurrency(lineTotal) : '—'}
                      </td>

                      {/* Stock updating checkbox toggle */}
                      <td className="px-4 py-2 text-center">
                        <input 
                          type="checkbox"
                          checked={row.updateStock}
                          onChange={(e) => handleRowChange(row._id, 'updateStock', e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        />
                      </td>

                      {/* Remove row */}
                      <td className="px-4 py-2 text-center">
                        <button
                          onClick={() => handleRemoveRow(row._id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice summary validation */}
      {rows.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-wrap gap-8 items-center text-center md:text-right">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">{lang === 'ar' ? 'إجمالي المواد' : 'Total articles'}</span>
              <span className="text-xl font-bold font-mono text-slate-800">{rows.length}</span>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">{t.totalQuantities}</span>
              <span className="text-xl font-bold font-mono text-slate-800">{totalUnits}</span>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide block">{t.invoiceTotal}</span>
              <span className="text-xl font-black font-mono text-blue-700">{fCurrency(totalInvoiceAmt)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                if (confirm(lang === 'ar' ? 'مسح الفاتورة؟' : 'Effacer la facture ?')) setRows([]);
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium rounded-xl text-sm"
            >
              {t.clearForm}
            </button>
            <button
              onClick={handleValidateAchat}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-md shadow-blue-600/10 font-bold rounded-xl text-sm"
            >
              {t.validateInvoice}
            </button>
          </div>
        </div>
      )}

      {/* History panel section */}
      {showHistory && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in">
          <div className="p-4 bg-slate-800 text-white flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-1.5">
              <History className="w-4 h-4 text-emerald-400" />
              <span>{t.purchaseHistory}</span>
            </h2>
            <button 
              onClick={() => setShowHistory(false)}
              className="text-xs text-slate-300 hover:text-white"
            >
              {lang === 'ar' ? '✕ إغلاق' : '✕ Fermer'}
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-right sm:text-right border-collapse text-slate-800 text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="px-4 py-3 text-right">{t.purchaseDate}</th>
                  <th className="px-4 py-3 text-right">{t.supplierName}</th>
                  <th className="px-4 py-3 text-right">{t.invoiceNumber}</th>
                  <th className="px-4 py-3 text-center">{lang === 'ar' ? 'الكمية الإجمالية' : 'Articles'}</th>
                  <th className="px-4 py-3 text-right">{t.invoiceTotal}</th>
                  <th className="px-4 py-3 text-center w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {achats.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                      {t.noPurchasesYet}
                    </td>
                  </tr>
                ) : (
                  [...achats].reverse().map(a => (
                    <tr key={a.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-mono text-xs">{a.date}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">{a.supplier}</td>
                      <td className="px-4 py-3 text-slate-500 font-mono text-xs">{a.invoice || '—'}</td>
                      <td className="px-4 py-3 text-center font-mono text-xs">
                        {a.rows.length} {lang === 'ar' ? 'مواد' : 'articles'}, {a.rows.reduce((s, r) => s + r.qty, 0)} {lang === 'ar' ? 'وحدات' : 'unités'}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-amber-700">{fCurrency(a.total)}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handlePastAchatDetail(a)}
                            className="p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100"
                            title={lang === 'ar' ? 'عرض الفاتورة' : 'Voir'}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm(lang === 'ar' ? 'حذف هذه الفاتورة من السجل؟ (المخزون لن يتغير)' : 'Supprimer ?')) {
                                await deleteAchat(a.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-500 rounded hover:bg-slate-100"
                            title={t.delete}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
