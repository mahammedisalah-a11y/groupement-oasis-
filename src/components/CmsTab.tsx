import React, { useState, useEffect } from 'react';
import { useShop } from '../context/ShopContext';
import { translations } from '../lib/translations';
import { 
  Globe, 
  Save, 
  MessageSquare, 
  Clock, 
  Link, 
  Layout, 
  CheckCircle, 
  Eye, 
  Smartphone,
  Facebook
} from 'lucide-react';

export default function CmsTab() {
  const { lang, shopSettings, saveLocalSettings } = useShop();
  const t = translations[lang];

  // CMS content fields
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [dashboardMessage, setDashboardMessage] = useState('');
  const [dashboardMessageEnabled, setDashboardMessageEnabled] = useState(false);
  const [dashboardMessageTheme, setDashboardMessageTheme] = useState<'blue' | 'green' | 'yellow' | 'red'>('blue');
  const [facebookLink, setFacebookLink] = useState('');
  
  const [isSaved, setIsSaved] = useState(false);

  // Initialize fields
  useEffect(() => {
    if (shopSettings) {
      setWelcomeMessage(shopSettings.welcomeMessage || '');
      setOpeningHours(shopSettings.openingHours || '');
      setDashboardMessage(shopSettings.dashboardMessage || '');
      setDashboardMessageEnabled(shopSettings.dashboardMessageEnabled || false);
      setDashboardMessageTheme(shopSettings.dashboardMessageTheme || 'blue');
      setFacebookLink(shopSettings.facebookLink || '');
    }
  }, [shopSettings]);

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveLocalSettings({
      welcomeMessage: welcomeMessage.trim(),
      openingHours: openingHours.trim(),
      dashboardMessage: dashboardMessage.trim(),
      dashboardMessageEnabled,
      dashboardMessageTheme,
      facebookLink: facebookLink.trim()
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  // Label Dictionary
  const arDict = {
    title: '🖥️ نظام إدارة محتوى الموقع (CMS)',
    subtitle: 'تحكم بمحتوى وعروض المتجر المعروضة للموظفين والزبائن من هاتفك أو حاسوبك مباشرة',
    welcome: 'العنوان الترحيبي بالواجهة',
    welcomePl: 'أهلاً بكم في متجرنا للسلع العامة والحلويات...',
    hours: 'ساعات العمل والافتتاح',
    hoursPl: 'يومياً من الساعة 08:00 صباحاً إلى 22:00 مساءً...',
    announcement: 'شريط الإعلانات والتنبيهات المباشر',
    announcementPl: 'اكتب إعلان يظهر في أعلى لوحة التحكم لجميع الأجهزة والعمال والمستخدمين...',
    announcementStatus: 'حالة تفعيل شريط الإعلان',
    announcementTheme: 'لون وتنسيق الشريط الإعلاني',
    fbUrl: 'رابط صفحة فيسبوك أو التواصل',
    fbPl: 'https://facebook.com/yourshop...',
    saveBtn: 'حفظ وتحديث المحتوى الآن',
    previewTitle: '👁️ معاينة سريعة للهواتف والحواسيب',
    annOn: 'نشط ويظهر الآن',
    annOff: 'غير مفعل ومخفي',
    themeBlue: 'أزرق (معلوماتي)',
    themeGreen: 'أخضر (نجاح وعروض)',
    themeYellow: 'أصفر (تنبيه هام)',
    themeRed: 'أحمر (عاجل وتنبيه خطر)',
    previewTab: 'الواجهة الترحيبية المعروضة:'
  };

  const frDict = {
    title: '🖥️ Gestionnaire de Contenu (CMS)',
    subtitle: 'Gérez facilement le contenu et les annonces de votre boutique depuis votre PC ou smartphone.',
    welcome: 'Message d\'accueil de la boutique',
    welcomePl: 'Bienvenue chez notre super boutique !...',
    hours: 'Horaires d\'ouverture',
    hoursPl: 'Tous les jours de 08:00 à 22:00...',
    announcement: 'Bandeau d\'annonce et d\'alerte',
    announcementPl: 'Écrivez une annonce qui s\'affichera en haut du tableau de bord pour tous...',
    announcementStatus: 'Statut de l\'annonce',
    announcementTheme: 'Style de l\'annonce',
    fbUrl: 'Lien de page Facebook ou contact',
    fbPl: 'https://facebook.com/votre_boutique...',
    saveBtn: 'Enregistrer et mettre à jour le contenu',
    previewTitle: '👁️ Aperçu temps-réel (Mobile & PC)',
    annOn: 'Active',
    annOff: 'Désactivée',
    themeBlue: 'Bleu (Information)',
    themeGreen: 'Vert (Succès & Offres)',
    themeYellow: 'Jaune (Attention)',
    themeRed: 'Rouge (Urgent)',
    previewTab: 'Aperçu de la page d\'accueil :'
  };

  const d = lang === 'ar' ? arDict : frDict;

  // Banner theme styling helper
  const getThemeClass = (theme: typeof dashboardMessageTheme) => {
    switch (theme) {
      case 'green':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'yellow':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'red':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'blue':
      default:
        return 'bg-blue-50 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <span>{d.title}</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">{d.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column: Responsive Form (7 cols) */}
        <form onSubmit={handleSaveCms} className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
          
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <Layout className="w-5 h-5 text-blue-600" />
            <h2 className="font-bold text-slate-800 text-sm">
              {lang === 'ar' ? 'تعديل المحتوى العام للموقع والمحل' : 'Modifier le contenu général'}
            </h2>
          </div>

          {/* Welcome Message input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">
              {d.welcome}
            </label>
            <div className="relative">
              <MessageSquare className="absolute right-3 top-3 w-4 h-4 text-slate-400" />
              <input 
                type="text"
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                placeholder={d.welcomePl}
                className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
          </div>

          {/* Opening Hours & Facebook URL side-by-side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Opening Hours */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">
                {d.hours}
              </label>
              <div className="relative">
                <Clock className="absolute right-3 top-3 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  placeholder={d.hoursPl}
                  className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            {/* Facebook link */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">
                {d.fbUrl}
              </label>
              <div className="relative">
                <Facebook className="absolute right-3 top-3 w-4 h-4 text-slate-400" />
                <input 
                  type="url"
                  value={facebookLink}
                  onChange={(e) => setFacebookLink(e.target.value)}
                  placeholder={d.fbPl}
                  className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

          </div>

          {/* Announcement Card Form Section */}
          <div className="p-4 bg-slate-50 rounded-xl border border-gray-100 space-y-4">
            
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">
                {d.announcement}
              </label>
              <textarea 
                value={dashboardMessage}
                onChange={(e) => setDashboardMessage(e.target.value)}
                placeholder={d.announcementPl}
                rows={2}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Toggle Enable */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">
                  {d.announcementStatus}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDashboardMessageEnabled(true)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      dashboardMessageEnabled 
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                        : 'bg-white text-slate-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {d.annOn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDashboardMessageEnabled(false)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      !dashboardMessageEnabled 
                        ? 'bg-slate-600 text-white border-slate-600 shadow-sm' 
                        : 'bg-white text-slate-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {d.annOff}
                  </button>
                </div>
              </div>

              {/* Theme selection */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">
                  {d.announcementTheme}
                </label>
                <select
                  value={dashboardMessageTheme}
                  onChange={(e) => setDashboardMessageTheme(e.target.value as any)}
                  className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="blue">{d.themeBlue}</option>
                  <option value="green">{d.themeGreen}</option>
                  <option value="yellow">{d.themeYellow}</option>
                  <option value="red">{d.themeRed}</option>
                </select>
              </div>

            </div>

          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            {isSaved ? (
              <span className="text-xs font-bold text-green-600 flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                <span>{t.saveSuccess}</span>
              </span>
            ) : <span />}
            
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-sm font-semibold shadow-md shadow-blue-600/10 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{d.saveBtn}</span>
            </button>
          </div>

        </form>

        {/* Right column: Interactive Preview Stage (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden p-5 flex flex-col">
            
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3 mb-4 justify-between">
              <div className="flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-slate-500" />
                <h3 className="font-bold text-slate-800 text-xs">
                  {d.previewTitle}
                </h3>
              </div>
              <Smartphone className="w-4 h-4 text-slate-400" />
            </div>

            {/* Smart simulated smartphone screen container */}
            <div className="border border-gray-200 rounded-2xl overflow-hidden bg-slate-50 shadow-inner p-4 relative flex flex-col min-h-[320px] max-w-sm mx-auto w-full select-none">
              
              {/* Smartphone Status bar */}
              <div className="flex justify-between items-center text-[10px] text-gray-400 font-bold mb-4">
                <span>12:00</span>
                <div className="flex items-center gap-1">
                  <span>📶</span>
                  <span>🔋 98%</span>
                </div>
              </div>

              {/* Dynamic Announcement banner in the preview */}
              {dashboardMessageEnabled && dashboardMessage && (
                <div className={`p-2.5 rounded-lg border text-[11px] leading-relaxed mb-4 text-right animate-pulse border-l-4 ${getThemeClass(dashboardMessageTheme)}`}>
                  📢 {dashboardMessage}
                </div>
              )}

              {/* Welcome card section in the preview */}
              <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-sm">🏪</div>
                  <div>
                    <h4 className="font-bold text-xs text-gray-900 leading-tight">
                      {shopSettings?.shopName || 'Boutique'}
                    </h4>
                    <span className="text-[9px] text-gray-400 block font-mono">
                      {shopSettings?.phone || '0555-00-00-00'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-50 space-y-2 text-right">
                  <p className="text-xs font-bold text-gray-800">
                    {welcomeMessage || (lang === 'ar' ? 'أهلاً بكم في متجرنا!' : 'Bienvenue dans notre boutique !')}
                  </p>
                  
                  {openingHours && (
                    <p className="text-[10px] text-gray-500 flex items-center gap-1 justify-end font-medium">
                      <span>{openingHours}</span>
                      <Clock className="w-3 h-3 text-slate-400" />
                    </p>
                  )}

                  {facebookLink && (
                    <div className="pt-1 flex justify-end">
                      <a 
                        href="#" 
                        onClick={(e) => e.preventDefault()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-[9px] font-bold transition-all"
                      >
                        <Facebook className="w-3 h-3" />
                        <span>Facebook Page</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Smartphone Bottom home bar */}
              <div className="w-24 h-1 bg-gray-300 rounded-full mx-auto mt-4"></div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
