export interface Product {
  id: string;
  name: string;
  buy: number;
  sell: number;
  qty: number;
  min: number;
  cat: string;
  barcode: string; // Barcode code for quick search and scan
  added: string;   // ISO Date String
}

export interface Vente {
  id: string;
  productId: string;
  name: string;
  qty: number;
  priceSell: number;
  priceBuy: number;
  benefit: number;
  total: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

export interface AchatRow {
  _id: string;
  name: string;
  qty: number;
  buy: number;
  sell: number;
  updateStock: boolean;
}

export interface Achat {
  id: string;
  date: string; // YYYY-MM-DD
  supplier: string;
  invoice: string;
  total: number;
  rows: AchatRow[];
  validated: string; // ISO date
}

export interface Order {
  id: string;
  name: string;
  qty: number;
  price?: number; // Estimated unit price (buy price)
}

export interface ShopSettings {
  shopId: string;
  shopName: string;
  phone: string;
  addr: string;
  supPhone: string;
  defaultMin: number;
  currency: string;
  duplicate: string;
  confirmDel: string;
  allowedEmails: string[]; // Google emails of employees authorized to edit the store
  ownerId: string;         // Google UID of the shop owner
  dashboardMessage?: string;
  dashboardMessageEnabled?: boolean;
  dashboardMessageTheme?: 'blue' | 'green' | 'yellow' | 'red';
  openingHours?: string;
  facebookLink?: string;
  welcomeMessage?: string;
}

export type AppLanguage = 'ar' | 'fr';

export type AppTab = 'dashboard' | 'stock' | 'vente' | 'commande' | 'achat' | 'historique' | 'settings' | 'cms';
