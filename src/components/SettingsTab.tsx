import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  Settings, 
  User, 
  Users, 
  Copy, 
  Trash2, 
  Download, 
  Upload, 
  LogOut, 
  Globe, 
  Save, 
  AlertCircle,
  Link,
  Plus,
  Mail,
  ShieldAlert
} from 'lucide-react';

export default function SettingsTab() {
  const { 
    user, 
    authLoading, 
    shopSettings, 
    isCloudSyncActive, 
    isSyncing, 
    lang, 
    setLang, 
    signInWithGoogle, 
    logOut, 
    connectToCloudSync, 
    disconnectCloudSync, 
    saveLocalSettings,
    products,
    ventes,
    achats,
    orders
  } = useShop();

  const t = translations[lang];

  // Shop settings form state
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [addr, setAddr] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [defaultMin, setDefaultMin] = useState(5);
  const [currency, setCurrency] = useState('DA');
  const [duplicate, setDuplicate] = useState('skip');
  const [confirmDel, setConfirmDel] = useState('yes');

  // Employee connect state
  const [syncCodeInput, setSyncCodeInput] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  
  // Manage allowed emails
  const [newEmail, setNewEmail] = useState('');

  // Load state when settings load
  useEffect(() => {
    if (shopSettings) {
      setShopName(shopSettings.shopName || '');
      setPhone(shopSettings.phone || '');
      setAddr(shopSettings.addr || '');
      setSupPhone(shopSettings.supPhone || '');
      setDefaultMin(shopSettings.defaultMin || 5);
      setCurrency(shopSettings.currency || 'DA');
      setDuplicate(shopSettings.duplicate || 'skip');
      setConfirmDel(shopSettings.confirmDel || 'yes');
    }
  }, [shopSettings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveLocalSettings({
      shopName: shopName.trim(),
      phone: phone.trim(),
      addr: addr.trim(),
      supPhone: supPhone.trim(),
      defaultMin: Number(defaultMin) || 5,
      currency,
      duplicate,
      confirmDel
    });
    alert(t.saveSuccess);
  };

  const handleConnectSync = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = syncCodeInput.trim();
    if (!code) return;

    setIsConnecting(true);
    const success = await connectToCloudSync(code);
    setIsConnecting(false);
    
    if (success) {
      alert(lang === 'ar' ? 'تم الاتصال بالمتجر السحابي بنجاح! ✅' : 'Connecté à la boutique cloud avec succès ! ✅');
      setSyncCodeInput('');
    } else {
      alert(
        lang === 'ar' 
          ? 'عذراً، فشل الاتصال! يرجى التأكد من صحة الرمز ومن أن بريدك الإلكتروني مصرح له بالدخول.' 
          : 'Échec de la connexion ! Vérifiez le code ou l\'autorisation de votre e-mail.'
      );
    }
  };

  const handleAddEmployeeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailToAdd = newEmail.trim().toLowerCase();
    if (!emailToAdd || !shopSettings) return;

    if (shopSettings.allowedEmails?.includes(emailToAdd)) {
      alert(lang === 'ar' ? 'هذا البريد مضاف مسبقاً!' : 'Cet e-mail existe déjà !');
      return;
    }

    const updatedEmails = [...(shopSettings.allowedEmails || []), emailToAdd];
    await saveLocalSettings({
      allowedEmails: updatedEmails
    });
    setNewEmail('');
    alert(t.employeeAdded);
  };

  const handleRemoveEmployeeEmail = async (email: string) => {
    if (!shopSettings) return;
    if (!confirm(lang === 'ar' ? `حذف العامل "${email}"؟` : `Supprimer l'employé "${email}" ?`)) return;

    const updatedEmails = (shopSettings.allowedEmails || []).filter(e => e !== email);
    await saveLocalSettings({
      allowedEmails: updatedEmails
    });
  };

  // Export JSON Backup
  const handleDownloadBackup = () => {
    const backupObj = {
      products,
      ventes,
      achats,
      orders,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  // Restore JSON Backup
  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = JSON.parse(evt.target?.result as string);
        if (!data.products) throw new Error('Format invalide');

        if (!confirm(lang === 'ar' ? `هل تريد استعادة ${data.products.length} مادة؟ سيتم استبدال البيانات الحالية!` : `Restaurer ${data.products.length} articles ?`)) return;
        
        // Save using Local storage triggers
        localStorage.setItem('sm2_products', JSON.stringify(data.products || []));
        localStorage.setItem('sm2_ventes', JSON.stringify(data.ventes || []));
        localStorage.setItem('sm2_achats', JSON.stringify(data.achats || []));
        localStorage.setItem('sm2_orders', JSON.stringify(data.orders || []));
        
        alert(lang === 'ar' ? 'تمت استعادة البيانات بنجاح! يرجى إعادة تحميل الصفحة.' : 'Données restaurées !');
        window.location.reload();
      } catch (err) {
        alert(lang === 'ar' ? 'الملف غير صالح!' : 'Fichier invalide !');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearAllData = () => {
    const pass = lang === 'ar' ? 'نعم' : 'yes';
    const check = prompt(lang === 'ar' ? 'تحذير: سيتم مسح كافة البيانات نهائياً! اكتب "نعم" للتأكيد:' : 'ATTENTION: Tout sera supprimé définitivement ! Écrivez "yes" pour valider:');
    if (check === pass) {
      localStorage.clear();
      alert(lang === 'ar' ? 'تم مسح البيانات بنجاح. سيتم إعادة تشغيل الموقع.' : 'Données effacées.');
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <span>⚙️ {t.settings}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">{t.displaySettings}</p>
        </div>

        {/* Language switch */}
        <button
          onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all"
        >
          <Globe className="w-4 h-4" />
          <span>{lang === 'ar' ? 'Français' : 'العربية'}</span>
        </button>
      </div>

      {/* Collaboration and Sync Panel */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
        
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <Users className="w-5 h-5 text-blue-600" />
          <h2 className="font-bold text-slate-800 text-sm">{t.collaborationTitle}</h2>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">{t.collaborationDesc}</p>

        {/* Sign in card */}
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {authLoading ? (
            <div className="text-xs text-slate-500">{t.loading}</div>
          ) : user ? (
            <div className="flex items-center gap-3">
              <img src={user.photoURL || ''} alt="" className="w-10 h-10 rounded-full border-2 border-emerald-500" />
              <div>
                <p className="text-xs text-slate-400">{t.signedInAs}</p>
                <p className="font-bold text-slate-900 text-sm">{user.displayName}</p>
                <p className="text-xs font-mono text-slate-500">{user.email}</p>
              </div>
            </div>
          ) : (
            <div>
              <p className="font-bold text-slate-800 text-xs">{t.signInGoogle}</p>
              <p className="text-[10px] text-slate-500 mt-1">{t.authNote}</p>
            </div>
          )}

          {!authLoading && (
            user ? (
              <button
                onClick={logOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition-all self-start md:self-auto"
              >
                <LogOut className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Déconnexion'}</span>
              </button>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95"
              >
                <span>Google Sign In</span>
              </button>
            )
          )}
        </div>

        {/* Cloud Sync connection parameters */}
        {user && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            
            {/* If current user is the shop owner, show sync code to share */}
            <div className="space-y-2 p-4 bg-blue-50/30 border border-blue-100 rounded-xl">
              <h3 className="font-bold text-xs text-blue-800 flex items-center gap-1">
                <Link className="w-4 h-4" />
                <span>{lang === 'ar' ? 'توصيل هاتف عمال المحل' : 'Partager l\'accès aux employés'}</span>
              </h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {lang === 'ar' 
                  ? 'قم بنسخ هذا الرمز لعمالك وإدخاله في هواتفهم للاتصال بنفس المخزن وتعديله في نفس الوقت.' 
                  : 'Partagez ce code à vos employés pour qu\'ils se connectent à votre stock.'}
              </p>
              <div className="flex gap-1.5 mt-2 bg-white rounded-lg border border-blue-200 overflow-hidden p-1.5">
                <code className="flex-1 font-mono text-xs text-blue-900 break-all select-all flex items-center justify-center font-bold">
                  {user.uid}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(user.uid);
                    alert(t.copied);
                  }}
                  className="p-1.5 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded transition-colors"
                  title="Copy"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Connect form to connect to another owner's code */}
            <div className="space-y-2 p-4 bg-blue-50/50 border border-blue-100 rounded-xl">
              <h3 className="font-bold text-xs text-blue-800 flex items-center gap-1">
                <User className="w-4 h-4" />
                <span>{t.connectToShop}</span>
              </h3>
              
              {isCloudSyncActive ? (
                <div className="space-y-2">
                  <div className="text-xs">
                    {lang === 'ar' ? 'مصل بجهاز المحل:' : 'Connecté à la boutique :'} <strong className="font-mono text-blue-950 block select-all break-all">{shopSettings?.shopId}</strong>
                  </div>
                  <button
                    onClick={disconnectCloudSync}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-all"
                  >
                    {t.disconnectBtn}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleConnectSync} className="flex gap-2 items-center pt-1">
                  <input 
                    type="text"
                    required
                    value={syncCodeInput}
                    onChange={(e) => setSyncCodeInput(e.target.value)}
                    placeholder={t.enterCode}
                    className="flex-1 px-3 py-1.5 bg-white border border-blue-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shrink-0 active:scale-95"
                  >
                    {isConnecting ? '...' : t.connectBtn}
                  </button>
                </form>
              )}
            </div>

          </div>
        )}

        {/* Employee authorization permissions panel (Visible to owner only) */}
        {user && isCloudSyncActive && shopSettings && (user.uid === shopSettings.ownerId || shopSettings.shopId === user.uid) && (
          <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl space-y-3">
            <h3 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" />
              <span>{t.employeeEmails}</span>
            </h3>
            
            {/* List existing */}
            <div className="flex flex-wrap gap-2">
              {(shopSettings.allowedEmails || []).map(email => (
                <span key={email} className="inline-flex items-center gap-1.5 bg-white border border-slate-200 pl-2 pr-3 py-1 rounded-full text-xs font-mono text-slate-700">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{email}</span>
                  {email !== user.email && (
                    <button 
                      onClick={() => handleRemoveEmployeeEmail(email)}
                      className="text-rose-500 hover:text-rose-700 font-bold ml-1 hover:scale-110"
                    >
                      ✕
                    </button>
                  )}
                </span>
              ))}
            </div>

            {/* Form inline */}
            <form onSubmit={handleAddEmployeeEmail} className="flex gap-2 max-w-md pt-1">
              <input 
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Ex: worker@gmail.com..."
                className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shrink-0"
              >
                {t.addEmployee}
              </button>
            </form>
          </div>
        )}

      </div>

      {/* Core Settings Form */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
        
        <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
          <Settings className="w-5 h-5 text-blue-600" />
          <h2 className="font-bold text-slate-800 text-sm">{t.shopDetails}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.shopName}</label>
            <input 
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.phone}</label>
            <input 
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.address}</label>
            <input 
              type="text"
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.whatsappSupplier}</label>
            <input 
              type="text"
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
        </div>

        {/* Display configurations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.defaultMinLimit}</label>
            <input 
              type="number"
              min="1"
              value={defaultMin}
              onChange={(e) => setDefaultMin(parseInt(e.target.value) || 5)}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.currency}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              <option value="DA">DA (Dinar Algérien)</option>
              <option value="€">€ (Euro)</option>
              <option value="$">$ (Dollar)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.duplicatePolicy}</label>
            <select
              value={duplicate}
              onChange={(e) => setDuplicate(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              <option value="skip">{t.duplicateSkip}</option>
              <option value="update">{t.duplicateUpdate}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{t.askDeleteConfirm}</label>
            <select
              value={confirmDel}
              onChange={(e) => setConfirmDel(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              <option value="yes">{(lang === 'ar' ? 'نعم - اسألني للتأكيد' : 'Oui')}</option>
              <option value="no">{(lang === 'ar' ? 'لا - احذف فوراً' : 'Non')}</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-gray-100 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/10 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{t.saveLocalSettings({})}</span>
          </button>
        </div>

      </form>

      {/* Backup and storage card */}
      {!isCloudSyncActive && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
          
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <Download className="w-5 h-5 text-amber-600" />
            <h2 className="font-bold text-slate-800 text-sm">{t.backupSettings}</h2>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.downloadBackup}</span>
            </button>

            <button
              onClick={() => document.getElementById('restore-file-input')?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 active:scale-95 text-white rounded-xl text-xs font-semibold shadow-md transition-all"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t.restoreBackup}</span>
            </button>
            <input 
              type="file" 
              id="restore-file-input" 
              accept=".json" 
              className="hidden" 
              onChange={handleRestoreBackup} 
            />

            <button
              onClick={handleClearAllData}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 active:scale-95 rounded-xl text-xs font-semibold transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.clearAllData}</span>
            </button>
          </div>

          <p className="text-[10px] text-slate-400 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>{lang === 'ar' ? 'النسخ الاحتياطي اليدوي آمن ويسمح لك بنقل مبيعاتك لجهاز آخر بصيغة ملف JSON.' : 'Les sauvegardes JSON vous permettent de transférer vos ventes en toute sécurité.'}</span>
          </p>

        </div>
      )}

    </div>
  );
}
