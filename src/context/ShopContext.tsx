import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  onSnapshot, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDoc,
  writeBatch
} from 'firebase/firestore';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  User, 
  onAuthStateChanged 
} from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product, Vente, Achat, Order, ShopSettings, AppLanguage, AppTab } from '../types';

interface ShopContextType {
  user: User | null;
  authLoading: boolean;
  shopId: string | null;
  shopSettings: ShopSettings | null;
  products: Product[];
  ventes: Vente[];
  achats: Achat[];
  orders: Order[];
  isCloudSyncActive: boolean;
  isSyncing: boolean;
  lang: AppLanguage;
  activeTab: AppTab;
  setLang: (l: AppLanguage) => void;
  setActiveTab: (t: AppTab) => void;
  selectedVenteProduct: Product | null;
  setSelectedVenteProduct: (p: Product | null) => void;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
  connectToCloudSync: (code: string) => Promise<boolean>;
  disconnectCloudSync: () => void;
  saveLocalSettings: (settings: Partial<ShopSettings>) => void;
  
  // Business logic methods
  addProduct: (product: Omit<Product, 'added'>) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  quickUpdateQty: (id: string, qty: number) => Promise<void>;
  
  addVente: (vente: Vente) => Promise<void>;
  deleteVente: (id: string) => Promise<void>;
  
  addAchat: (achat: Achat) => Promise<void>;
  deleteAchat: (id: string) => Promise<void>;
  
  addOrder: (order: Order) => Promise<void>;
  updateOrderQty: (id: string, qty: number, price?: number) => Promise<void>;
  deleteOrder: (id: string) => Promise<void>;
  clearOrders: () => Promise<void>;
}

const ShopContext = createContext<ShopContextType | undefined>(undefined);

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used within a ShopProvider');
  return context;
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [shopId, setShopId] = useState<string | null>(null);
  const [shopSettings, setShopSettings] = useState<ShopSettings | null>(null);
  
  const [products, setProducts] = useState<Product[]>([]);
  const [ventes, setVentes] = useState<Vente[]>([]);
  const [achats, setAchats] = useState<Achat[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [isCloudSyncActive, setIsCloudSyncActive] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lang, setLangState] = useState<AppLanguage>('ar');
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedVenteProduct, setSelectedVenteProduct] = useState<Product | null>(null);

  // Wrap language change and cache
  const setLang = (newLang: AppLanguage) => {
    setLangState(newLang);
    localStorage.setItem('sm2_lang', newLang);
  };

  // Listen to Auth State
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    
    // Load cached language
    const cachedLang = localStorage.getItem('sm2_lang');
    if (cachedLang === 'ar' || cachedLang === 'fr') {
      setLangState(cachedLang);
    }
    
    // Load local storage values if cloud sync not yet active
    const savedCloudCode = localStorage.getItem('sm2_cloud_code');
    if (savedCloudCode) {
      setShopId(savedCloudCode);
      setIsCloudSyncActive(true);
    } else {
      loadLocalData();
    }

    return unsub;
  }, []);

  // Sync state loader from LocalStorage (Fallback)
  const loadLocalData = () => {
    try {
      setProducts(JSON.parse(localStorage.getItem('sm2_products') || '[]'));
      setVentes(JSON.parse(localStorage.getItem('sm2_ventes') || '[]'));
      setAchats(JSON.parse(localStorage.getItem('sm2_achats') || '[]'));
      setOrders(JSON.parse(localStorage.getItem('sm2_orders') || '[]'));
      const localSettings = JSON.parse(localStorage.getItem('sm2_settings') || '{}');
      setShopSettings({
        shopId: 'local',
        shopName: localSettings.shop || 'Magasin / محل',
        phone: localSettings.phone || '',
        addr: localSettings.addr || '',
        supPhone: localSettings.sup_phone || '',
        defaultMin: parseInt(localSettings.defaultMin) || 5,
        currency: localSettings.currency || 'DA',
        duplicate: localSettings.duplicate || 'skip',
        confirmDel: localSettings.confirmDel || 'yes',
        allowedEmails: [],
        ownerId: '',
        dashboardMessage: localSettings.dashboardMessage || '',
        dashboardMessageEnabled: localSettings.dashboardMessageEnabled || false,
        dashboardMessageTheme: localSettings.dashboardMessageTheme || 'blue',
        openingHours: localSettings.openingHours || '',
        facebookLink: localSettings.facebookLink || '',
        welcomeMessage: localSettings.welcomeMessage || ''
      });
      setIsCloudSyncActive(false);
    } catch (e) {
      console.error('Failed to load local storage data', e);
    }
  };

  // Set real-time listeners when cloud sync is active and we have a shopId
  useEffect(() => {
    if (!isCloudSyncActive || !shopId) {
      loadLocalData();
      return;
    }

    setIsSyncing(true);
    const unsubs: (() => void)[] = [];

    // 1. Listen to Shop Settings
    const unsubSettings = onSnapshot(doc(db, 'shops', shopId), (snapshot) => {
      if (snapshot.exists()) {
        setShopSettings(snapshot.data() as ShopSettings);
      } else {
        // Create initial settings if missing
        const defaultSettings: ShopSettings = {
          shopId: shopId,
          shopName: 'Magasin de ' + (user?.displayName || 'Sync'),
          phone: '',
          addr: '',
          supPhone: '',
          defaultMin: 5,
          currency: 'DA',
          duplicate: 'skip',
          confirmDel: 'yes',
          allowedEmails: [user?.email || ''].filter(Boolean),
          ownerId: user?.uid || ''
        };
        setDoc(doc(db, 'shops', shopId), defaultSettings)
          .then(() => setShopSettings(defaultSettings))
          .catch(err => handleFirestoreError(err, OperationType.WRITE, `shops/${shopId}`));
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `shops/${shopId}`);
    });
    unsubs.push(unsubSettings);

    // 2. Listen to Products
    const unsubProducts = onSnapshot(collection(db, 'shops', shopId, 'products'), (snapshot) => {
      const prodList: Product[] = [];
      snapshot.forEach(doc => prodList.push(doc.data() as Product));
      // Sort alphabetically
      prodList.sort((a, b) => a.name.localeCompare(b.name));
      setProducts(prodList);
      setIsSyncing(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/products`);
    });
    unsubs.push(unsubProducts);

    // 3. Listen to Ventes (Sales)
    const unsubVes = onSnapshot(collection(db, 'shops', shopId, 'ventes'), (snapshot) => {
      const salesList: Vente[] = [];
      snapshot.forEach(doc => salesList.push(doc.data() as Vente));
      setVentes(salesList);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/ventes`);
    });
    unsubs.push(unsubVes);

    // 4. Listen to Achats (Purchases)
    const unsubAch = onSnapshot(collection(db, 'shops', shopId, 'achats'), (snapshot) => {
      const purchasesList: Achat[] = [];
      snapshot.forEach(doc => purchasesList.push(doc.data() as Achat));
      setAchats(purchasesList);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/achats`);
    });
    unsubs.push(unsubAch);

    // 5. Listen to Orders
    const unsubOrders = onSnapshot(collection(db, 'shops', shopId, 'orders'), (snapshot) => {
      const ordersList: Order[] = [];
      snapshot.forEach(doc => ordersList.push(doc.data() as Order));
      setOrders(ordersList);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${shopId}/orders`);
    });
    unsubs.push(unsubOrders);

    return () => {
      unsubs.forEach(unsub => unsub());
    };
  }, [isCloudSyncActive, shopId, user]);

  // Auth Operations
  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logOut = async () => {
    await signOut(auth);
    disconnectCloudSync();
  };

  // Cloud Connect
  const connectToCloudSync = async (code: string): Promise<boolean> => {
    const targetCode = code.trim();
    if (!targetCode) return false;
    
    setIsSyncing(true);
    try {
      // Validate that shop exists or current user is the owner
      const shopRef = doc(db, 'shops', targetCode);
      const shopSnap = await getDoc(shopRef);
      
      // If shop doesn't exist and user is logged in, we let them create it.
      // If it exists, they can connect if they have permission or are logged in.
      if (!shopSnap.exists() && user && user.uid === targetCode) {
        // Safe to initialize
      } else if (shopSnap.exists()) {
        const data = shopSnap.data() as ShopSettings;
        // Verify user is owner or allowed email
        if (user) {
          const isOwner = data.ownerId === user.uid || data.shopId === user.uid;
          const isAllowed = data.allowedEmails?.includes(user.email || '');
          if (!isOwner && !isAllowed) {
            setIsSyncing(false);
            return false;
          }
        }
      } else if (!user) {
        // Require login
        setIsSyncing(false);
        return false;
      }

      setShopId(targetCode);
      setIsCloudSyncActive(true);
      localStorage.setItem('sm2_cloud_code', targetCode);
      setIsSyncing(false);
      return true;
    } catch (e) {
      console.error('Error connecting to cloud sync:', e);
      setIsSyncing(false);
      return false;
    }
  };

  const disconnectCloudSync = () => {
    setShopId(null);
    setIsCloudSyncActive(false);
    localStorage.removeItem('sm2_cloud_code');
    loadLocalData();
  };

  // Settings Save
  const saveLocalSettings = async (settings: Partial<ShopSettings>) => {
    if (isCloudSyncActive && shopId) {
      const updated = { ...shopSettings, ...settings } as ShopSettings;
      try {
        await setDoc(doc(db, 'shops', shopId), updated);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}`);
      }
    } else {
      // Update locally
      const localSettings = JSON.parse(localStorage.getItem('sm2_settings') || '{}');
      const updatedLocal = {
        shop: settings.shopName ?? localSettings.shop,
        phone: settings.phone ?? localSettings.phone,
        addr: settings.addr ?? localSettings.addr,
        sup_phone: settings.supPhone ?? localSettings.sup_phone,
        defaultMin: settings.defaultMin ?? localSettings.defaultMin,
        currency: settings.currency ?? localSettings.currency,
        duplicate: settings.duplicate ?? localSettings.duplicate,
        confirmDel: settings.confirmDel ?? localSettings.confirmDel,
        dashboardMessage: settings.dashboardMessage ?? localSettings.dashboardMessage,
        dashboardMessageEnabled: settings.dashboardMessageEnabled ?? localSettings.dashboardMessageEnabled,
        dashboardMessageTheme: settings.dashboardMessageTheme ?? localSettings.dashboardMessageTheme,
        openingHours: settings.openingHours ?? localSettings.openingHours,
        facebookLink: settings.facebookLink ?? localSettings.facebookLink,
        welcomeMessage: settings.welcomeMessage ?? localSettings.welcomeMessage,
      };
      localStorage.setItem('sm2_settings', JSON.stringify(updatedLocal));
      loadLocalData();
    }
  };

  // CRUD OPERATIONS FOR STOCK & TRANSACTIONS
  const addProduct = async (productData: Omit<Product, 'added'>) => {
    const newProduct: Product = {
      ...productData,
      added: new Date().toISOString()
    };
    
    if (isCloudSyncActive && shopId) {
      try {
        await setDoc(doc(db, 'shops', shopId, 'products', newProduct.id), newProduct);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/products/${newProduct.id}`);
      }
    } else {
      const updated = [...products, newProduct];
      localStorage.setItem('sm2_products', JSON.stringify(updated));
      setProducts(updated);
    }
  };

  const updateProduct = async (updatedProduct: Product) => {
    if (isCloudSyncActive && shopId) {
      try {
        await setDoc(doc(db, 'shops', shopId, 'products', updatedProduct.id), updatedProduct);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/products/${updatedProduct.id}`);
      }
    } else {
      const updated = products.map(p => p.id === updatedProduct.id ? updatedProduct : p);
      localStorage.setItem('sm2_products', JSON.stringify(updated));
      setProducts(updated);
    }
  };

  const deleteProduct = async (id: string) => {
    if (isCloudSyncActive && shopId) {
      try {
        await deleteDoc(doc(db, 'shops', shopId, 'products', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `shops/${shopId}/products/${id}`);
      }
    } else {
      const updated = products.filter(p => p.id !== id);
      localStorage.setItem('sm2_products', JSON.stringify(updated));
      setProducts(updated);
    }
  };

  const quickUpdateQty = async (id: string, qty: number) => {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const updated = { ...p, qty };
    await updateProduct(updated);
  };

  const addVente = async (vente: Vente) => {
    // 1. Write the transaction
    if (isCloudSyncActive && shopId) {
      try {
        // Write transaction and update product quantity atomically
        const batch = writeBatch(db);
        
        // Add sale
        const saleRef = doc(db, 'shops', shopId, 'ventes', vente.id);
        batch.set(saleRef, vente);
        
        // Decrement product qty
        const prod = products.find(p => p.id === vente.productId);
        if (prod) {
          const prodRef = doc(db, 'shops', shopId, 'products', vente.productId);
          batch.update(prodRef, { qty: Math.max(0, prod.qty - vente.qty) });
        }
        
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/ventes/${vente.id}`);
      }
    } else {
      // Offline mode
      const updatedVentes = [...ventes, vente];
      localStorage.setItem('sm2_ventes', JSON.stringify(updatedVentes));
      setVentes(updatedVentes);

      // Decrement product qty
      const updatedProducts = products.map(p => {
        if (p.id === vente.productId) {
          return { ...p, qty: Math.max(0, p.qty - vente.qty) };
        }
        return p;
      });
      localStorage.setItem('sm2_products', JSON.stringify(updatedProducts));
      setProducts(updatedProducts);
    }
  };

  const deleteVente = async (id: string) => {
    const v = ventes.find(x => x.id === id);
    if (!v) return;

    if (isCloudSyncActive && shopId) {
      try {
        const batch = writeBatch(db);
        // Delete sale
        batch.delete(doc(db, 'shops', shopId, 'ventes', id));
        
        // Restore product quantity
        const prod = products.find(p => p.name === v.name);
        if (prod) {
          batch.update(doc(db, 'shops', shopId, 'products', prod.id), { qty: prod.qty + v.qty });
        }
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `shops/${shopId}/ventes/${id}`);
      }
    } else {
      // Restock offline
      const updatedProducts = products.map(p => {
        if (p.name === v.name) {
          return { ...p, qty: p.qty + v.qty };
        }
        return p;
      });
      localStorage.setItem('sm2_products', JSON.stringify(updatedProducts));
      setProducts(updatedProducts);

      const updatedVentes = ventes.filter(x => x.id !== id);
      localStorage.setItem('sm2_ventes', JSON.stringify(updatedVentes));
      setVentes(updatedVentes);
    }
  };

  const addAchat = async (achat: Achat) => {
    if (isCloudSyncActive && shopId) {
      try {
        const batch = writeBatch(db);
        
        // 1. Add purchase invoice
        batch.set(doc(db, 'shops', shopId, 'achats', achat.id), achat);
        
        // 2. Add or update items in products list
        achat.rows.forEach(row => {
          if (!row.updateStock) return;
          const existing = products.find(p => p.name.toLowerCase() === row.name.trim().toLowerCase());
          
          if (existing) {
            const pRef = doc(db, 'shops', shopId, 'products', existing.id);
            batch.update(pRef, {
              qty: existing.qty + (row.qty || 0),
              buy: row.buy,
              sell: row.sell > 0 ? row.sell : existing.sell
            });
          } else {
            const newId = 'prod_' + Math.random().toString(36).substring(2, 9);
            const pRef = doc(db, 'shops', shopId, 'products', newId);
            const newProd: Product = {
              id: newId,
              name: row.name.trim(),
              buy: row.buy,
              sell: row.sell || 0,
              qty: row.qty || 0,
              min: shopSettings?.defaultMin || 5,
              cat: '',
              barcode: '',
              added: new Date().toISOString()
            };
            batch.set(pRef, newProd);
          }
        });
        
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/achats/${achat.id}`);
      }
    } else {
      // Offline purchases
      const updatedAchats = [...achats, achat];
      localStorage.setItem('sm2_achats', JSON.stringify(updatedAchats));
      setAchats(updatedAchats);

      // Update local products
      const localProductsCopy = [...products];
      achat.rows.forEach(row => {
        if (!row.updateStock) return;
        const index = localProductsCopy.findIndex(p => p.name.toLowerCase() === row.name.trim().toLowerCase());
        
        if (index !== -1) {
          localProductsCopy[index] = {
            ...localProductsCopy[index],
            qty: localProductsCopy[index].qty + (row.qty || 0),
            buy: row.buy,
            sell: row.sell > 0 ? row.sell : localProductsCopy[index].sell
          };
        } else {
          localProductsCopy.push({
            id: 'prod_' + Math.random().toString(36).substring(2, 9),
            name: row.name.trim(),
            buy: row.buy,
            sell: row.sell || 0,
            qty: row.qty || 0,
            min: shopSettings?.defaultMin || 5,
            cat: '',
            barcode: '',
            added: new Date().toISOString()
          });
        }
      });
      localStorage.setItem('sm2_products', JSON.stringify(localProductsCopy));
      setProducts(localProductsCopy);
    }
  };

  const deleteAchat = async (id: string) => {
    if (isCloudSyncActive && shopId) {
      try {
        await deleteDoc(doc(db, 'shops', shopId, 'achats', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `shops/${shopId}/achats/${id}`);
      }
    } else {
      const updated = achats.filter(x => x.id !== id);
      localStorage.setItem('sm2_achats', JSON.stringify(updated));
      setAchats(updated);
    }
  };

  // Orders
  const addOrder = async (order: Order) => {
    if (isCloudSyncActive && shopId) {
      try {
        await setDoc(doc(db, 'shops', shopId, 'orders', order.id), order);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/orders/${order.id}`);
      }
    } else {
      const updated = [...orders, order];
      localStorage.setItem('sm2_orders', JSON.stringify(updated));
      setOrders(updated);
    }
  };

  const updateOrderQty = async (id: string, qty: number, price?: number) => {
    const o = orders.find(x => x.id === id);
    if (!o) return;
    const updated = { ...o, qty, price: price !== undefined ? price : o.price };
    if (isCloudSyncActive && shopId) {
      try {
        await setDoc(doc(db, 'shops', shopId, 'orders', id), updated);
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/orders/${id}`);
      }
    } else {
      const updatedList = orders.map(x => x.id === id ? updated : x);
      localStorage.setItem('sm2_orders', JSON.stringify(updatedList));
      setOrders(updatedList);
    }
  };

  const deleteOrder = async (id: string) => {
    if (isCloudSyncActive && shopId) {
      try {
        await deleteDoc(doc(db, 'shops', shopId, 'orders', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `shops/${shopId}/orders/${id}`);
      }
    } else {
      const updated = orders.filter(x => x.id !== id);
      localStorage.setItem('sm2_orders', JSON.stringify(updated));
      setOrders(updated);
    }
  };

  const clearOrders = async () => {
    if (isCloudSyncActive && shopId) {
      try {
        // Run batch delete for all orders
        const batch = writeBatch(db);
        orders.forEach(o => {
          batch.delete(doc(db, 'shops', shopId, 'orders', o.id));
        });
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `shops/${shopId}/orders/bulk_delete`);
      }
    } else {
      localStorage.setItem('sm2_orders', '[]');
      setOrders([]);
    }
  };

  return (
    <ShopContext.Provider value={{
      user,
      authLoading,
      shopId,
      shopSettings,
      products,
      ventes,
      achats,
      orders,
      isCloudSyncActive,
      isSyncing,
      lang,
      activeTab,
      setLang,
      setActiveTab,
      selectedVenteProduct,
      setSelectedVenteProduct,
      signInWithGoogle,
      logOut,
      connectToCloudSync,
      disconnectCloudSync,
      saveLocalSettings,
      addProduct,
      updateProduct,
      deleteProduct,
      quickUpdateQty,
      addVente,
      deleteVente,
      addAchat,
      deleteAchat,
      addOrder,
      updateOrderQty,
      deleteOrder,
      clearOrders
    }}>
      {children}
    </ShopContext.Provider>
  );
}
