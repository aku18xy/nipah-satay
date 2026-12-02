export type Category = 
  | 'sate' 
  | 'istimewa' 
  | 'santai' 
  | 'karipap' 
  | 'minuman' 
  | 'combo' 
  | 'makanan_panas' 
  | 'soto' 
  | 'sarapan_kuih'
  | (string & {});

export interface MenuCategory {
  id: string;
  label: string;
  icon: string;
  subcategories?: { id: string; label: string }[];
  sortOrder?: number;
}

export interface KitchenStation {
  id: string;
  name: string;
  label: string;
  icon: string;
  description?: string;
  sortOrder?: number;
}

export interface MenuVariation {
  id: string;
  label: string;
  price: number; // harga tambahan kepada harga asal item (cth: 0, 0.50)
}

export interface MenuItem {
  id: string;
  name: string;
  category: Category;
  price: number;
  unit: string;
  minOrder?: number;
  image?: string;
  description: string;
  station: 'grill' | 'wok' | 'prep_bar' | (string & {});
  available: boolean;
  costEstimate: number; // raw cost per unit
  variations?: MenuVariation[];
}

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  station: 'grill' | 'wok' | 'prep_bar' | (string & {});
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  type: 'dine_in' | 'takeaway' | 'catering' | 'frozen_delivery';
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  status: 'pending' | 'cooking' | 'ready' | 'completed' | 'cancelled';
  stationStatus: {
    grill?: 'pending' | 'grilling' | 'done';
    wok?: 'pending' | 'cooking' | 'done';
    prep_bar?: 'pending' | 'ready' | 'done';
    [stationId: string]: string | undefined;
  };
  paymentMethod: 'cash' | 'duitnow_qr' | 'card' | 'online_unpaid';
  isPaid: boolean;
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
  completedAt?: string;
}

export interface MeatIntakeRecord {
  id: string;
  date: string;
  supplier: string;
  meatType: 'Ayam (Dada/Paha)' | 'Daging Batang Pinang' | 'Kambing Premium' | 'Perut Lembu';
  grossWeightKg: number;
  trimLossKg: number;
  netWeightKg: number;
  yieldPercent: number;
  targetSticksExpected: number;
  costPerKg: number;
  totalCost: number;
  marinadeBatchCode: string;
  status: 'perap' | 'cucuk' | 'siap_chiller';
}

export interface SkeweringWorkerLog {
  id: string;
  workerName: string;
  date: string;
  shift: 'Pagi' | 'Petang';
  meatType: string;
  sticksCompleted: number;
  ratePerStick: number; // e.g. RM 0.08 per cucuk
  totalEarnings: number;
  qualityCheck: 'Pass' | 'Need Review';
}

export interface ColdStorageInventory {
  ayamRawChiller: number; // sticks
  dagingRawChiller: number; // sticks
  kambingRawChiller: number; // sticks
  perutRawChiller: number; // sticks
  frozenPacks20: number; // 20-stick vac packs
  frozenPacks50: number; // 50-stick vac packs
  kuahKacangLiters: number;
  bambooSkewersLeft: number;
  charcoalBagsLeft: number;
}

export interface PosShift {
  id: string;
  cashierName: string;
  startTime: string; // ISO string or formatted date
  endTime?: string;
  startingFloat: number; // e.g. RM 100 / RM 200 (modal tunai laci)
  status: 'open' | 'closed';
  expectedCash?: number; // startingFloat + cashSales
  actualCash?: number; // cash counted at end shift
  cashDifference?: number; // actualCash - expectedCash (0 = seimbang, negatif = kurang, positif = lebih)
  cashSales?: number;
  qrSales?: number;
  cardSales?: number;
  totalSales?: number;
  totalOrders?: number;
  notes?: string;
  createdAt: string;
  closedAt?: string;
}

