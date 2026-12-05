'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { 
  Flame, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  QrCode, 
  Banknote, 
  Printer, 
  Check, 
  Clock, 
  Sparkles, 
  ShoppingBag, 
  CheckCircle2, 
  ArrowLeft,
  Send,
  ChevronDown,
  ChevronUp,
  X,
  Thermometer,
  Layers,
  KeyRound,
  Lock,
  Unlock,
  Receipt,
  History,
  Coins,
  Calculator,
  AlertTriangle,
  Copy,
  Calendar,
  Edit3
} from 'lucide-react';
import RadialThumbArc from '@/components/RadialThumbArc';
import { EXECUTIVE_PINS } from '@/components/AuthRoleContext';
import { INITIAL_MENU_ITEMS, INITIAL_ORDERS } from '@/lib/data';
import { MenuItem, Category, OrderItem, Order, PosShift } from '@/lib/types';

// Senarai Meja Restoran Nipah Satay (Format Minimalis)
const RESTAURANT_TABLES = [
  { id: 'M-01', name: 'Meja 1', short: 'M1' },
  { id: 'M-02', name: 'Meja 2', short: 'M2' },
  { id: 'M-03', name: 'Meja 3', short: 'M3' },
  { id: 'M-04', name: 'Meja 4', short: 'M4' },
  { id: 'M-05', name: 'Meja 5', short: 'M5' },
  { id: 'M-06', name: 'Meja 6', short: 'M6' },
  { id: 'M-07', name: 'Meja 7', short: 'M7' },
  { id: 'M-08', name: 'Meja 8', short: 'M8' },
  { id: 'M-09', name: 'Meja 9', short: 'M9' },
  { id: 'M-10', name: 'Meja 10', short: 'M10' },
  { id: 'M-11', name: 'Meja 11', short: 'M11' },
  { id: 'M-12', name: 'Meja 12', short: 'M12' },
  { id: 'VIP-1', name: 'VIP', short: 'VIP' },
];

// Helper pemetaan ikon makanan Nipah Satay
function getItemDisplayIcon(item: MenuItem): { emoji: string; accentColor: string } {
  const name = item.name.toLowerCase();
  
  if (name.includes('ayam')) return { emoji: '🐔', accentColor: 'text-amber-400' };
  if (name.includes('daging') || name.includes('lembu')) return { emoji: '🥩', accentColor: 'text-red-400' };
  if (name.includes('kambing')) return { emoji: '🐐', accentColor: 'text-orange-400' };
  if (name.includes('perut') || name.includes('babat')) return { emoji: '🍢', accentColor: 'text-yellow-400' };
  if (name.includes('ketupat')) return { emoji: '🍙', accentColor: 'text-emerald-400' };
  if (name.includes('soto') || name.includes('sup')) return { emoji: '🍲', accentColor: 'text-amber-400' };
  if (name.includes('mee') || name.includes('mihun') || name.includes('bihun')) return { emoji: '🍜', accentColor: 'text-yellow-400' };
  if (name.includes('nasi lemak') || name.includes('set santai')) return { emoji: '🍛', accentColor: 'text-emerald-400' };
  if (name.includes('karipap')) return { emoji: '🥟', accentColor: 'text-amber-400' };
  if (name.includes('lai chee kang') || name.includes('lck')) return { emoji: '🍧', accentColor: 'text-rose-400' };
  if (name.includes('teh')) return { emoji: '🫖', accentColor: 'text-amber-400' };
  if (name.includes('kopi') || name.includes('nescafe')) return { emoji: '☕', accentColor: 'text-amber-600' };
  if (name.includes('milo') || name.includes('horlicks') || name.includes('neslo')) return { emoji: '🍫', accentColor: 'text-amber-500' };
  if (name.includes('limau') || name.includes('lemon')) return { emoji: '🍋', accentColor: 'text-yellow-400' };
  if (name.includes('laici')) return { emoji: '🍒', accentColor: 'text-pink-400' };
  if (name.includes('barli')) return { emoji: '🌾', accentColor: 'text-amber-300' };
  if (name.includes('sirap')) return { emoji: '🧃', accentColor: 'text-rose-400' };
  if (name.includes('coke') || name.includes('100 plus') || name.includes('soya')) return { emoji: '🥫', accentColor: 'text-blue-400' };
  if (name.includes('ais') || name.includes('mineral')) return { emoji: '🧊', accentColor: 'text-cyan-400' };
  if (item.category === 'minuman') return { emoji: '🥤', accentColor: 'text-sky-400' };
  return { emoji: '🍢', accentColor: 'text-orange-400' };
}

// Kategori POS Utama Nipah Satay
const POS_CATEGORIES = [
  { id: 'all', label: 'Semua', icon: '🔥' },
  { id: 'sate', label: 'Sate', icon: '🍢' },
  { id: 'istimewa', label: 'Sup/Mee', icon: '🍲' },
  { id: 'santai', label: 'Nasi', icon: '🍙' },
  { id: 'karipap', label: 'Karipap', icon: '🥟' },
  { id: 'minuman', label: 'Air', icon: '🥤' },
];

// Pilihan Suhu & Variasi mengikut Kategori (Attribute Panas / Sejuk)
function getItemTemperatureOptions(item: MenuItem): { id: string; label: string; icon: string }[] {
  if (item.category === 'minuman') {
    return [
      { id: 'Ais', label: 'Ais / Sejuk', icon: '🧊' },
      { id: 'Panas', label: 'Panas', icon: '♨️' },
      { id: 'Biasa', label: 'Suam / Biasa', icon: '🥤' },
    ];
  }
  if (item.category === 'sate') {
    return [
      { id: 'Kuah Asing', label: 'Kuah Asing', icon: '🥜' },
      { id: 'Kuah Campur', label: 'Kuah Campur', icon: '🍲' },
      { id: 'Pedas Ekstra', label: 'Pedas Ekstra', icon: '🌶️' },
    ];
  }
  if (item.category === 'istimewa' || item.category === 'santai' || item.category === 'soto' || item.category === 'makanan_panas') {
    return [
      { id: 'Panas Segar', label: 'Panas Segar', icon: '♨️' },
      { id: 'Pedas', label: 'Pedas', icon: '🌶️' },
      { id: 'Kurang Sayur', label: 'Kurang Sayur', icon: '🥬' },
    ];
  }
  if (item.category === 'karipap') {
    return [
      { id: 'Panas Garing', label: 'Panas Garing', icon: '♨️' },
      { id: 'Suhu Bilik', label: 'Suhu Bilik', icon: '🥟' },
      { id: 'Bungkus Asing', label: 'Bungkus Asing', icon: '📦' },
    ];
  }
  return [
    { id: 'Panas', label: 'Panas', icon: '♨️' },
    { id: 'Sejuk', label: 'Sejuk', icon: '🧊' },
  ];
}

// Kata kunci cepat untuk Permintaan Khas (Attribute Open-Ended)
function getItemQuickNotes(item: MenuItem): string[] {
  if (item.category === 'minuman') {
    return ['Kurang Manis', 'Kurang Ais', 'Extra Manis', 'Kaw', 'Kosong', 'Bungkus'];
  }
  if (item.category === 'sate') {
    return ['Bakar Garing', 'Kurang Minyak', 'Kuah Lebih', 'Timun Lebih', 'Bawang Lebih'];
  }
  if (item.category === 'istimewa' || item.category === 'santai' || item.category === 'soto') {
    return ['Tanpa Taugeh', 'Kuah Asing', 'Kuah Lebih', 'Sambal Asing', 'Tak Mau Pedas'];
  }
  return ['Bungkus Asing', 'Panaskan Dulu', 'Makan Sini', 'Sos Lebih'];
}

// Label Stesen Dapur Standard
function getStationLabel(station?: string): string {
  if (!station) return '';
  const s = station.toLowerCase();
  if (s === 'grill') return 'Arang';
  if (s === 'wok') return 'Kuali';
  if (s === 'drink') return 'Bar Air';
  if (s === 'prep_bar' || s === 'prep') return 'Kaunter';
  return station.toUpperCase();
}

export default function PosPage() {
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [categories, setCategories] = useState<{ id: string; label: string; icon: string }[]>(POS_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Navigasi POS: 'tables' (Skrin 1) vs 'menu' (Skrin 2)
  const [posView, setPosView] = useState<'tables' | 'menu'>('tables');

  // Top Dynamic Island Notification State (Semua notifikasi menggunakan morph island atas)
  const [islandNotification, setIslandNotification] = useState<string | null>(null);
  const islandNotificationTimer = useRef<NodeJS.Timeout | null>(null);
  const [thumbArcOpen, setThumbArcOpen] = useState(false);

  const showIslandNotification = useCallback((msg: string, duration = 2500) => {
    // Bersihkan emoji tanda tick berulang jika mesej sudah ada ikon sendiri
    const cleanMsg = msg.replace(/^✅\s*/, '');
    setIslandNotification(cleanMsg);
    if (islandNotificationTimer.current) clearTimeout(islandNotificationTimer.current);
    islandNotificationTimer.current = setTimeout(() => {
      setIslandNotification(null);
      setThumbArcOpen(false); // Auto hide thumb arc sama masa dengan pill oren hilang
    }, duration);
  }, []);

  // Multi-Attribute Accordion Matrix State
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [matrixQty, setMatrixQty] = useState<number>(1);
  const [matrixTemp, setMatrixTemp] = useState<string>('Ais');
  const [matrixNotes, setMatrixNotes] = useState<string>('');
  
  // Pilihan Meja, Bungkus & Troli
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [tableNumber, setTableNumber] = useState('M-01');
  const [selectedTakeawayOrder, setSelectedTakeawayOrder] = useState<Order | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [liveOrders, setLiveOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [selectedDetailOrder, setSelectedDetailOrder] = useState<Order | null>(null);

  // Modal Bayaran Bil Meja (Bila Selesai Makan)
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [settlingOrder, setSettlingOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'duitnow_qr' | 'card'>('cash');
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Ubahsuai / Void Pesanan Dihantar (Dengan PIN Pengurus)
  const [isEditingDetailOrder, setIsEditingDetailOrder] = useState(false);
  const [editingDetailItems, setEditingDetailItems] = useState<OrderItem[]>([]);
  const [isSavingOrderEdit, setIsSavingOrderEdit] = useState(false);
  const [completedOrdersModalOpen, setCompletedOrdersModalOpen] = useState(false);
  const [managerPinModalOpen, setManagerPinModalOpen] = useState(false);
  const [managerPinInput, setManagerPinInput] = useState('');
  const [managerPinError, setManagerPinError] = useState('');
  const [pendingPinAction, setPendingPinAction] = useState<{
    type: 'edit_items' | 'void_order';
    order: Order;
  } | null>(null);

  // ========================================================
  // PENGURUSAN SYIF POS (START SHIFT / END SHIFT)
  // ========================================================
  const [activeShift, setActiveShift] = useState<PosShift | null>(null);
  const [allShifts, setAllShifts] = useState<PosShift[]>([]);
  const [startShiftModalOpen, setStartShiftModalOpen] = useState(false);
  const [endShiftModalOpen, setEndShiftModalOpen] = useState(false);
  const [shiftHistoryModalOpen, setShiftHistoryModalOpen] = useState(false);
  const [isSubmittingShift, setIsSubmittingShift] = useState(false);

  // Form Mula Syif
  const [shiftCashierInput, setShiftCashierInput] = useState('Kak Siti');
  const [shiftFloatInput, setShiftFloatInput] = useState<number>(200);
  const [shiftStartNotes, setShiftStartNotes] = useState('');

  // Form Tutup Syif
  const [shiftActualCashInput, setShiftActualCashInput] = useState<number>(0);
  const [shiftEndNotes, setShiftEndNotes] = useState('');
  const [showDenomCalc, setShowDenomCalc] = useState(false);
  const [denoms, setDenoms] = useState<{ [key: string]: number }>({
    '100': 0,
    '50': 0,
    '20': 0,
    '10': 0,
    '5': 0,
    '1': 0,
    coin: 0,
  });

  const updateDenom = (key: string, count: number) => {
    const val = Math.max(0, count);
    const newDenoms = { ...denoms, [key]: val };
    setDenoms(newDenoms);
    const total = 
      (newDenoms['100'] || 0) * 100 +
      (newDenoms['50'] || 0) * 50 +
      (newDenoms['20'] || 0) * 20 +
      (newDenoms['10'] || 0) * 10 +
      (newDenoms['5'] || 0) * 5 +
      (newDenoms['1'] || 0) * 1 +
      (newDenoms['coin'] || 0);
    setShiftActualCashInput(Number(total.toFixed(2)));
  };

  // Kiraan metrik jualan semasa syif
  const getShiftMetrics = useCallback((shift: PosShift | null, orders: Order[]) => {
    if (!shift) {
      return {
        cashSales: 0,
        qrSales: 0,
        cardSales: 0,
        totalSales: 0,
        totalOrders: 0,
        expectedCash: 0,
      };
    }

    const shiftStartMs = new Date(shift.startTime).getTime();
    const paidOrders = orders.filter((o) => {
      if (!o.isPaid || o.status === 'cancelled' || !o.completedAt) return false;
      const compMs = new Date(o.completedAt).getTime();
      return !isNaN(compMs) && compMs >= shiftStartMs;
    });

    const cashSales = paidOrders
      .filter((o) => o.paymentMethod === 'cash')
      .reduce((sum, o) => sum + (o.total || 0), 0);

    const qrSales = paidOrders
      .filter((o) => o.paymentMethod === 'duitnow_qr')
      .reduce((sum, o) => sum + (o.total || 0), 0);

    const cardSales = paidOrders
      .filter((o) => o.paymentMethod === 'card')
      .reduce((sum, o) => sum + (o.total || 0), 0);

    const totalSales = cashSales + qrSales + cardSales;
    const totalOrders = paidOrders.length;
    const expectedCash = Number(((shift.startingFloat || 0) + cashSales).toFixed(2));

    return {
      cashSales,
      qrSales,
      cardSales,
      totalSales,
      totalOrders,
      expectedCash,
      paidOrders,
    };
  }, []);

  const fetchShifts = useCallback(async () => {
    try {
      const res = await fetch('/api/shifts', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setActiveShift(data.activeShift || null);
        if (Array.isArray(data.allShifts)) {
          setAllShifts(data.allShifts);
        }
      }
    } catch (e) {
      try {
        const cached = localStorage.getItem('nipah_active_shift');
        if (cached) {
          setActiveShift(JSON.parse(cached));
        }
      } catch {}
    }
  }, []);

  const handleStartShift = async () => {
    if (!shiftCashierInput.trim()) {
      showIslandNotification('⚠️ Sila masukkan nama juruwang!');
      return;
    }
    setIsSubmittingShift(true);
    try {
      const res = await fetch('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cashierName: shiftCashierInput.trim(),
          startingFloat: Number(shiftFloatInput) || 0,
          notes: shiftStartNotes.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveShift(data.shift);
        setAllShifts((prev) => [data.shift, ...prev]);
        try {
          localStorage.setItem('nipah_active_shift', JSON.stringify(data.shift));
        } catch {}
        setStartShiftModalOpen(false);
        showIslandNotification(`🟢 Syif ${data.shift.cashierName} dibuka! Modal: RM ${data.shift.startingFloat.toFixed(2)}`);
      } else {
        showIslandNotification('❌ Gagal memulakan syif');
      }
    } catch (e) {
      showIslandNotification('❌ Ralat memulakan syif');
    } finally {
      setIsSubmittingShift(false);
    }
  };

  const handleOpenEndShiftModal = () => {
    if (!activeShift) return;
    const metrics = getShiftMetrics(activeShift, liveOrders);
    setShiftActualCashInput(metrics.expectedCash);
    setShowDenomCalc(false);
    setShiftEndNotes('');
    setEndShiftModalOpen(true);
  };

  const handleEndShift = async () => {
    if (!activeShift) return;
    setIsSubmittingShift(true);
    try {
      const metrics = getShiftMetrics(activeShift, liveOrders);
      const actual = Number(shiftActualCashInput) || 0;
      const diff = Number((actual - metrics.expectedCash).toFixed(2));

      const res = await fetch(`/api/shifts/${activeShift.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'end',
          actualCash: actual,
          expectedCash: metrics.expectedCash,
          cashDifference: diff,
          cashSales: metrics.cashSales,
          qrSales: metrics.qrSales,
          cardSales: metrics.cardSales,
          totalSales: metrics.totalSales,
          totalOrders: metrics.totalOrders,
          notes: shiftEndNotes.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setActiveShift(null);
        setAllShifts((prev) =>
          prev.map((s) => (s.id === activeShift.id ? data.shift : s))
        );
        try {
          localStorage.removeItem('nipah_active_shift');
        } catch {}
        setEndShiftModalOpen(false);
        const tallyMsg = diff === 0 ? 'Tally' : diff > 0 ? `+RM ${diff.toFixed(2)}` : `-RM ${Math.abs(diff).toFixed(2)}`;
        showIslandNotification(`🏁 Syif ${activeShift.cashierName} ditutup! Tunai: RM ${actual.toFixed(2)} (${tallyMsg})`);
      } else {
        showIslandNotification('❌ Gagal menutup syif');
      }
    } catch (e) {
      showIslandNotification('❌ Ralat menutup syif');
    } finally {
      setIsSubmittingShift(false);
    }
  };

  const handlePrintOrCopyZReport = () => {
    if (!activeShift) return;
    const metrics = getShiftMetrics(activeShift, liveOrders);
    const actual = Number(shiftActualCashInput) || 0;
    const diff = Number((actual - metrics.expectedCash).toFixed(2));

    const text = `
========================================
       NIPAH SATAY™ - SLIP TUTUP SYIF
========================================
Tarikh: ${new Date().toLocaleDateString('ms-MY')}
Masa Syif: ${new Date(activeShift.startTime).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })} - ${new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })}
Juruwang: ${activeShift.cashierName}
----------------------------------------
Modal Permulaan (Float) : RM ${activeShift.startingFloat.toFixed(2)}
Jualan Tunai (Cash)     : RM ${metrics.cashSales.toFixed(2)}
Jualan DuitNow QR       : RM ${metrics.qrSales.toFixed(2)}
Jualan Kad / PayWave    : RM ${metrics.cardSales.toFixed(2)}
----------------------------------------
JUMLAH JUALAN KASAR     : RM ${metrics.totalSales.toFixed(2)}
Jumlah Pesanan          : ${metrics.totalOrders} pesanan
----------------------------------------
Jangkaan Tunai Laci     : RM ${metrics.expectedCash.toFixed(2)}
Tunai Sebenar Dikira    : RM ${actual.toFixed(2)}
Varians / Beza          : RM ${diff >= 0 ? '+' : ''}${diff.toFixed(2)} (${diff === 0 ? 'SEIMBANG/TALLY' : diff > 0 ? 'LEBIH' : 'KURANG'})
----------------------------------------
Nota: ${shiftEndNotes || 'Tiada'}
========================================
`.trim();

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      showIslandNotification('📋 Slip Tutup Syif disalin ke papan klip!');
    } else {
      showIslandNotification('Slip dijana!');
    }
  };

  // Ambil pesanan aktif & data menu dari Neon Postgres
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          setLiveOrders(data.orders);
        }
      }
    } catch (e) {}
  }, []);

  const fetchMenuData = useCallback(async () => {
    try {
      const res = await fetch('/api/menu', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          setMenu(data.items);
        }
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchMenuData();
    fetchShifts();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, [fetchOrders, fetchMenuData, fetchShifts]);

  // Kawalan Butang Back (Android/Browser): Tutup lapisan UI satu persatu
  const backGuardActiveRef = useRef(false);
  const uiLayerRef = useRef({
    managerPinModalOpen: false,
    completedOrdersModalOpen: false,
    shiftHistoryModalOpen: false,
    startShiftModalOpen: false,
    endShiftModalOpen: false,
    paymentModalOpen: false,
    cartModalOpen: false,
    expandedItemId: null as string | null,
    thumbArcOpen: false,
    selectedDetailOrder: null as Order | null,
    posView: 'tables' as 'tables' | 'menu',
  });

  uiLayerRef.current = {
    managerPinModalOpen,
    completedOrdersModalOpen,
    shiftHistoryModalOpen,
    startShiftModalOpen,
    endShiftModalOpen,
    paymentModalOpen,
    cartModalOpen,
    expandedItemId,
    thumbArcOpen,
    selectedDetailOrder,
    posView,
  };

  const hasOpenUiLayer =
    managerPinModalOpen ||
    completedOrdersModalOpen ||
    shiftHistoryModalOpen ||
    startShiftModalOpen ||
    endShiftModalOpen ||
    paymentModalOpen ||
    cartModalOpen ||
    Boolean(expandedItemId) ||
    thumbArcOpen ||
    Boolean(selectedDetailOrder) ||
    posView === 'menu';

  useEffect(() => {
    if (hasOpenUiLayer && !backGuardActiveRef.current) {
      window.history.pushState({ posBackGuard: true }, '');
      backGuardActiveRef.current = true;
    }
  }, [hasOpenUiLayer]);

  useEffect(() => {
    const handlePopState = () => {
      backGuardActiveRef.current = false;
      const s = uiLayerRef.current;
      if (s.managerPinModalOpen) setManagerPinModalOpen(false);
      else if (s.completedOrdersModalOpen) setCompletedOrdersModalOpen(false);
      else if (s.shiftHistoryModalOpen) setShiftHistoryModalOpen(false);
      else if (s.startShiftModalOpen) setStartShiftModalOpen(false);
      else if (s.endShiftModalOpen) setEndShiftModalOpen(false);
      else if (s.paymentModalOpen) setPaymentModalOpen(false);
      else if (s.cartModalOpen) setCartModalOpen(false);
      else if (s.expandedItemId) setExpandedItemId(null);
      else if (s.thumbArcOpen) setThumbArcOpen(false);
      else if (s.selectedDetailOrder) {
        setIsEditingDetailOrder(false);
        setSelectedDetailOrder(null);
      }
      else if (s.posView === 'menu') setPosView('tables');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Semak pesanan aktif semasa:
  // - Bagi 'dine_in': Semak meja semasa
  // - Bagi 'takeaway': Hanya aktif jika pengguna memilih pesanan bungkus sedia ada untuk 'Tambah Menu'
  const activeTableOrder = orderType === 'dine_in'
    ? liveOrders.find((o) => o.type === 'dine_in' && o.tableNumber === tableNumber && !o.isPaid && o.status !== 'cancelled')
    : null;

  const currentActiveOrder = orderType === 'dine_in' ? activeTableOrder : selectedTakeawayOrder;

  // Tapis katalog menu mengikut pilihan rotari Radial Thumb Arc & ketersediaan stok (susun ikut abjad A-Z)
  const filteredMenu = menu
    .filter((item) => {
      return item.available !== false && (selectedCategory === 'all' || item.category === selectedCategory);
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ms', { sensitivity: 'base' }));

  const activeExpandedItem = menu.find((m) => m.id === expandedItemId);

  const showToast = (msg: string) => {
    showIslandNotification(msg);
  };

  // Togol Accordion Matrix untuk Item Menu
  const toggleItemAccordion = (item: MenuItem) => {
    if (expandedItemId === item.id) {
      setExpandedItemId(null);
      return;
    }
    setExpandedItemId(item.id);
    setMatrixQty(1);

    // Lalai tiada variasi kecuali item mempunyai variasi daripada Urus Menu
    const vars = Array.isArray(item.variations) ? item.variations : [];
    setMatrixTemp(vars.length > 0 ? vars[0].label : '');
    setMatrixNotes('');
  };

  // Masukkan item dari Multi-Attribute Accordion Matrix ke dalam Troli
  const handleApplyMatrixToCart = (item: MenuItem) => {
    const finalQty = Math.max(1, matrixQty || 1);
    const vars = Array.isArray(item.variations) ? item.variations : [];
    const selectedVar = vars.find((v) => v.label === matrixTemp);
    const extraPrice = selectedVar ? Number(selectedVar.price || 0) : 0;
    const unitPrice = Number(item.price) + extraPrice;

    const parts: string[] = [];
    if (matrixTemp) {
      parts.push(`[${matrixTemp}]`);
    }
    if (matrixNotes.trim()) {
      parts.push(matrixNotes.trim());
    }
    const combinedNotes = parts.join(' ');

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.itemId === item.id && (i.notes || '') === combinedNotes && i.price === unitPrice
      );

      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + finalQty,
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            itemId: item.id,
            name: item.name,
            price: unitPrice,
            quantity: finalQty,
            station: item.station,
            notes: combinedNotes || undefined,
          },
        ];
      }
    });

    const displayNotes = combinedNotes ? combinedNotes.replace(/\[|\]/g, '').trim() : '';
    showToast(`✅ ${finalQty}x ${item.name}${displayNotes ? ` (${displayNotes})` : ''} ditambah!`);
    setExpandedItemId(null); // Tutup panel ubahsuai selepas berjaya ditambah
  };

  // Kemas kini kuantiti item troli yang spesifik notasinya
  const updateCartItemQuantity = (itemId: string, notes: string | undefined, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.itemId === itemId && (item.notes || '') === (notes || '')) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as OrderItem[];
    });
  };

  // Buang item tertentu dari troli
  const removeCartItem = (itemId: string, notes: string | undefined) => {
    setCart((prev) => prev.filter((i) => !(i.itemId === itemId && (i.notes || '') === (notes || ''))));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName('');
  };

  // Pengiraan Subtotal
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Navigasi: Pilih Meja -> Masuk ke Menu
  const handleSelectTableAndNavigate = (tblId: string) => {
    setSelectedTakeawayOrder(null);
    setOrderType('dine_in');
    setTableNumber(tblId);
    setCart([]);
    setCustomerName('');
    setExpandedItemId(null);
    setPosView('menu');
  };

  // Navigasi: Buka Menu Bungkus Baru
  const handleSelectTakeawayAndNavigate = () => {
    setSelectedTakeawayOrder(null);
    setOrderType('takeaway');
    setCart([]);
    setCustomerName('');
    setExpandedItemId(null);
    setPosView('menu');
  };

  // Navigasi: Tambah Menu ke Pesanan Bungkus Sedia Ada
  const handleSelectExistingTakeawayAndNavigate = (ord: Order) => {
    setSelectedTakeawayOrder(ord);
    setOrderType('takeaway');
    setCustomerName(ord.customerName || '');
    setCart([]);
    setExpandedItemId(null);
    setPosView('menu');
  };

  // 1. MAKAN DULU / BUNGKUS: Hantar Pesanan Baru ke Dapur
  const handleSendToKitchen = async () => {
    if (cart.length === 0 || isSubmittingOrder) return;
    setIsSubmittingOrder(true);

    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      
      const newOrder: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `#NS-${Math.floor(1000 + Math.random() * 9000)}`,
        type: orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber : undefined,
        customerName: customerName.trim() || (orderType === 'dine_in' ? `Meja ${tableNumber}` : 'Bungkus Walk-in'),
        items: cart,
        status: 'cooking',
        stationStatus: {
          grill: cart.some((i) => i.station === 'grill') ? 'pending' : 'done',
          wok: cart.some((i) => i.station === 'wok') ? 'pending' : 'done',
          prep_bar: cart.some((i) => i.station === 'prep_bar') ? 'pending' : 'done',
        },
        paymentMethod: 'online_unpaid',
        isPaid: false, // MAKAN DULU / BAYAR BILA AMBIL!
        subtotal,
        discount: 0,
        total: subtotal,
        createdAt: timeStr,
      };

      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder),
      });

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('nipah_kds_channel');
          bc.postMessage({ type: 'NEW_ORDER', order: newOrder });
          bc.close();
        }
      } catch {}

      setLiveOrders((prev) => [newOrder, ...prev]);
      clearCart();
      setCartModalOpen(false);
      showToast(
        orderType === 'dine_in'
          ? `🍽️ Pesanan Meja ${tableNumber} dihantar ke Dapur! Sedia makan dulu.`
          : `🛍️ Pesanan bungkus (${newOrder.orderNumber}) dihantar ke Dapur! Boleh dibayar bila siap/ambil.`
      );
      setPosView('tables');
    } catch (e) {
      console.error('Failed to submit order:', e);
      showToast('Gagal menghantar pesanan ke dapur');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // 2. TAMBAH PESANAN: Tambah Makanan Semasa Sedang Makan / Bungkus
  const handleAppendOrder = async () => {
    const targetOrder = orderType === 'dine_in' ? activeTableOrder : selectedTakeawayOrder;
    if (!targetOrder || cart.length === 0 || isSubmittingOrder) return;
    setIsSubmittingOrder(true);

    try {
      const mergedItems = [...targetOrder.items];
      for (const newItem of cart) {
        const existing = mergedItems.find(
          (i) => i.itemId === newItem.itemId && (i.notes || '') === (newItem.notes || '')
        );
        if (existing) {
          existing.quantity += newItem.quantity;
        } else {
          mergedItems.push({ ...newItem });
        }
      }

      const newSubtotal = mergedItems.reduce((acc, i) => acc + i.price * i.quantity, 0);

      const newStationStatus = { ...targetOrder.stationStatus };
      if (cart.some((i) => i.station === 'grill')) newStationStatus.grill = 'pending';
      if (cart.some((i) => i.station === 'wok')) newStationStatus.wok = 'pending';
      if (cart.some((i) => i.station === 'prep_bar')) newStationStatus.prep_bar = 'pending';

      await fetch(`/api/orders/${targetOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: mergedItems,
          subtotal: newSubtotal,
          total: newSubtotal,
          stationStatus: newStationStatus,
          status: 'cooking',
        }),
      });

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('nipah_kds_channel');
          bc.postMessage({ type: 'NEW_ORDER', order: targetOrder });
          bc.close();
        }
      } catch {}

      setLiveOrders((prev) =>
        prev.map((o) =>
          o.id === targetOrder.id
            ? { ...o, items: mergedItems, subtotal: newSubtotal, total: newSubtotal, stationStatus: newStationStatus, status: 'cooking' }
            : o
        )
      );

      clearCart();
      setCartModalOpen(false);
      setSelectedTakeawayOrder(null);
      showToast(
        orderType === 'dine_in'
          ? `➕ Pesanan tambahan Meja ${tableNumber} dihantar ke Dapur!`
          : `➕ Pesanan tambahan Bungkus (${targetOrder.orderNumber}) dihantar ke Dapur!`
      );
      setPosView('tables');
    } catch (e) {
      showToast('Gagal menambah pesanan');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // 3. BAYAR TERUS DI KAUNTER (Untuk Pesanan Bungkus Baru)
  const handlePayNowDirectly = () => {
    if (cart.length === 0) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

    const tempOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `#NS-${Math.floor(1000 + Math.random() * 9000)}`,
      type: 'takeaway',
      customerName: customerName.trim() || 'Bungkus Walk-in',
      items: cart,
      status: 'cooking',
      stationStatus: {
        grill: cart.some((i) => i.station === 'grill') ? 'pending' : 'done',
        wok: cart.some((i) => i.station === 'wok') ? 'pending' : 'done',
        prep_bar: cart.some((i) => i.station === 'prep_bar') ? 'pending' : 'done',
      },
      paymentMethod: 'cash',
      isPaid: false,
      subtotal,
      discount: 0,
      total: subtotal,
      createdAt: timeStr,
    };

    setSettlingOrder(tempOrder);
    setCashTendered(Math.ceil(subtotal / 5) * 5);
    setPaymentModalOpen(true);
  };

  // 4. BUKA MODAL KIRA BIL (Meja Makan Dulu atau Bungkus Belum Bayar)
  const handleOpenSettleModal = (orderToSettle: Order) => {
    setSettlingOrder(orderToSettle);
    setCashTendered(Math.ceil(orderToSettle.total / 5) * 5);
    setPaymentModalOpen(true);
  };

  // 5. SAHKAN BAYARAN & SELESAIKAN BIL
  const handleConfirmSettlement = async () => {
    if (!settlingOrder) return;
    setPaymentSuccess(true);

    try {
      const isNewUnsavedOrder = !liveOrders.some((o) => o.id === settlingOrder.id);
      const paidAt = new Date().toISOString();
      
      if (isNewUnsavedOrder) {
        const finalOrder: Order = {
          ...settlingOrder,
          isPaid: true,
          status: 'cooking',
          paymentMethod,
          completedAt: paidAt,
        };
        await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(finalOrder),
        });

        try {
          if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel('nipah_kds_channel');
            bc.postMessage({ type: 'NEW_ORDER', order: finalOrder });
            bc.close();
          }
        } catch {}

        setLiveOrders((prev) => [finalOrder, ...prev]);
        clearCart();
        setCartModalOpen(false);
      } else {
        await fetch(`/api/orders/${settlingOrder.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isPaid: true,
            status: settlingOrder.type === 'dine_in' ? 'completed' : settlingOrder.status,
            paymentMethod,
          }),
        });

        setLiveOrders((prev) =>
          prev.map((o) =>
            o.id === settlingOrder.id
              ? {
                  ...o,
                  isPaid: true,
                  status: settlingOrder.type === 'dine_in' ? 'completed' : o.status,
                  paymentMethod,
                  completedAt: paidAt,
                }
              : o
          )
        );
      }
    } catch (e) {
      console.error('Failed to settle payment:', e);
    }

    setTimeout(() => {
      setPaymentSuccess(false);
      setPaymentModalOpen(false);
      const title = settlingOrder.tableNumber
        ? `Meja ${settlingOrder.tableNumber}`
        : `${settlingOrder.customerName || 'Pesanan Bungkus'} (${settlingOrder.orderNumber})`;
      showToast(`✅ Bayaran ${title} (RM ${settlingOrder.total.toFixed(2)}) selesai!`);
      setSettlingOrder(null);
      setPosView('tables');
    }, 1500);
  };

  // 6. SERAH MAKANAN BUNGKUS KEPADA PELANGGAN (ARKIBKAN)
  const handleCompleteTakeawayHandover = async (ord: Order) => {
    try {
      await fetch(`/api/orders/${ord.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'completed',
        }),
      });

      setLiveOrders((prev) =>
        prev.map((o) => (o.id === ord.id ? { ...o, status: 'completed' } : o))
      );

      showToast(`📦 Pesanan Bungkus ${ord.orderNumber} telah diserahkan & selesai!`);
    } catch (e) {
      showToast('Gagal mengemas kini status');
    }
  };

  // 7. MINTA PIN PENGURUS UNTUK UBAH / BATAL (VOID) PESANAN
  const requestManagerAction = (type: 'edit_items' | 'void_order', order: Order) => {
    setPendingPinAction({ type, order });
    setManagerPinInput('');
    setManagerPinError('');
    setManagerPinModalOpen(true);
  };

  const handleVoidOrder = async (orderToVoid: Order) => {
    setIsSavingOrderEdit(true);
    try {
      const res = await fetch(`/api/orders/${orderToVoid.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'cancelled',
          isPaid: false,
        }),
      });

      if (!res.ok) {
        throw new Error('Gagal kemas kini status void di pelayan');
      }

      setLiveOrders((prev) =>
        prev.map((o) =>
          o.id === orderToVoid.id ? { ...o, status: 'cancelled', isPaid: false } : o
        )
      );

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('nipah_kds_channel');
          bc.postMessage({ type: 'NEW_ORDER', order: { ...orderToVoid, status: 'cancelled' } });
          bc.close();
        }
      } catch {}

      setIsEditingDetailOrder(false);
      setSelectedDetailOrder(null);
      await fetchOrders();
      showToast(`🚫 Pesanan ${orderToVoid.orderNumber} telah dibatalkan (Void)!`);
    } catch (e) {
      showToast('❌ Gagal membatalkan pesanan. Sila cuba lagi.');
    } finally {
      setIsSavingOrderEdit(false);
    }
  };

  const handleSaveEditedOrderItems = async () => {
    if (!selectedDetailOrder) return;
    if (editingDetailItems.length === 0) {
      await handleVoidOrder(selectedDetailOrder);
      return;
    }

    setIsSavingOrderEdit(true);
    try {
      const newSubtotal = editingDetailItems.reduce(
        (acc, it) => acc + Number(it.price) * Number(it.quantity),
        0
      );
      const newStationStatus = {
        grill: editingDetailItems.some((i) => i.station === 'grill') ? 'pending' : 'done',
        wok: editingDetailItems.some((i) => i.station === 'wok') ? 'pending' : 'done',
        prep_bar: editingDetailItems.some((i) => i.station === 'prep_bar') ? 'pending' : 'done',
      } as Order['stationStatus'];

      const updatedStatus =
        selectedDetailOrder.status === 'completed' ? 'completed' : 'cooking';

      const res = await fetch(`/api/orders/${selectedDetailOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: editingDetailItems,
          subtotal: newSubtotal,
          total: newSubtotal,
          stationStatus: newStationStatus,
          status: updatedStatus,
        }),
      });

      if (!res.ok) {
        throw new Error('Gagal simpan ubahsuai');
      }

      const updatedOrder: Order = {
        ...selectedDetailOrder,
        items: editingDetailItems,
        subtotal: newSubtotal,
        total: newSubtotal,
        stationStatus: newStationStatus,
        status: updatedStatus,
      };

      setLiveOrders((prev) =>
        prev.map((o) => (o.id === selectedDetailOrder.id ? updatedOrder : o))
      );
      setSelectedDetailOrder(updatedOrder);
      setIsEditingDetailOrder(false);

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('nipah_kds_channel');
          bc.postMessage({ type: 'NEW_ORDER', order: updatedOrder });
          bc.close();
        }
      } catch {}

      showToast(`✏️ Pesanan ${selectedDetailOrder.orderNumber} dikemas kini!`);
    } catch (e) {
      showToast('❌ Gagal mengemas kini pesanan');
    } finally {
      setIsSavingOrderEdit(false);
    }
  };

  const handleVerifyManagerPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EXECUTIVE_PINS.includes(managerPinInput.trim())) {
      setManagerPinError('PIN Pengurus tidak sah (cuba: 1990)');
      return;
    }

    const action = pendingPinAction;
    setManagerPinModalOpen(false);
    setPendingPinAction(null);
    setManagerPinInput('');
    setManagerPinError('');

    if (!action) return;
    if (action.type === 'edit_items') {
      setEditingDetailItems(action.order.items.map((it) => ({ ...it })));
      setIsEditingDetailOrder(true);
    } else if (action.type === 'void_order') {
      await handleVoidOrder(action.order);
    }
  };

  const currentCategoryObj = categories.find((c) => c.id === selectedCategory) || categories[0];

  return (
    <div className="space-y-3 pb-24 sm:pb-20">

      {/* ======================================================== */}
      {/* SKRIN 1: PILIHAN MEJA & BUNGKUS (MINIMALIS)               */}
      {/* ======================================================== */}
      {posView === 'tables' && (
        <div className={`space-y-3 transition-[padding] duration-300 ${selectedDetailOrder ? 'pb-[52vh] sm:pb-[56vh]' : 'pb-20'}`}>
          {/* ======================================================== */}
          {/* TOP DYNAMIC ISLAND: HANYA STATUS MEJA / NOTIFIKASI MORPH */}
          {/* (Gunakan struktur kapsul sama seperti dalam menu)         */}
          {/* ======================================================== */}
          <div className="sticky top-16 z-30 max-w-xl mx-auto w-full px-2 select-none flex justify-center transition-all duration-300">
            {islandNotification ? (
              /* Kapsul Berubah Jadi Pill Oren Notifikasi Persis Gambar Rujukan */
              <div
                onClick={() => {
                  setIslandNotification(null);
                  setThumbArcOpen(false);
                }}
                className="cursor-pointer rounded-full px-5 py-2 sm:py-2.5 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 border border-orange-400 shadow-[0_4px_22px_rgba(234,88,12,0.6)] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-300 transform scale-100 animate-fadeIn hover:brightness-110 active:scale-95 max-w-md mx-auto"
                title="Ketik untuk tutup notifikasi"
              >
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span className="truncate">{islandNotification}</span>
              </div>
            ) : (
              /* Top Island Bersatu: Status Meja & Status Syif */
              <div className="dynamic-island-top w-full max-w-xl rounded-full px-3 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 shadow-2xl border border-stone-800/80 bg-[#161311]/95 backdrop-blur-md">
                {/* Bahagian Kiri: Status Meja & Bungkus */}
                <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-black min-w-0">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)] animate-pulse" />
                    <span className="text-emerald-400 font-mono">
                      {RESTAURANT_TABLES.filter(t => !liveOrders.some(o => o.type === 'dine_in' && o.tableNumber === t.id && !o.isPaid && o.status !== 'cancelled')).length}
                    </span>
                    <span className="text-stone-300 font-bold hidden xs:inline sm:inline text-[11px] sm:text-xs">Kosong</span>
                  </div>

                  <span className="w-0.5 h-3.5 rounded-full bg-stone-700/60 shrink-0" />

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse" />
                    <span className="text-amber-400 font-mono">
                      {liveOrders.filter(o => o.type === 'dine_in' && !o.isPaid && o.status !== 'cancelled').length}
                    </span>
                    <span className="text-stone-300 font-bold hidden xs:inline sm:inline text-[11px] sm:text-xs">Makan</span>
                  </div>

                  {liveOrders.filter(o => o.type === 'takeaway' && (!o.isPaid || (o.status !== 'completed' && o.status !== 'cancelled'))).length > 0 && (
                    <>
                      <span className="w-0.5 h-3.5 rounded-full bg-stone-700/60 shrink-0" />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs sm:text-sm">🛍️</span>
                        <span className="text-orange-400 font-mono">
                          {liveOrders.filter(o => o.type === 'takeaway' && (!o.isPaid || (o.status !== 'completed' && o.status !== 'cancelled'))).length}
                        </span>
                        <span className="text-stone-300 font-bold hidden sm:inline text-[11px] sm:text-xs">Bungkus</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Bahagian Kanan: Syif Kaunter (Disatukan ke Dalam Top Island) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {!activeShift ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShiftCashierInput('Kak Siti');
                        setShiftFloatInput(200);
                        setShiftStartNotes('');
                        setStartShiftModalOpen(true);
                      }}
                      className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-black bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 hover:brightness-110 text-white shadow-neu-orange flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer border border-orange-400/50"
                      title="Buka Syif & Modal Laci"
                    >
                      <KeyRound className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>Mula Syif</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenEndShiftModal}
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#1d1916] hover:bg-stone-850 text-stone-200 border border-orange-500/40 hover:border-orange-500/70 flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-sm group"
                      title={`Syif: ${activeShift.cashierName} (Float: RM ${activeShift.startingFloat.toFixed(2)}) • Ketik untuk Tutup Syif`}
                    >
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] animate-pulse shrink-0" />
                      <span className="text-white font-black truncate max-w-[65px] sm:max-w-[100px]">
                        {activeShift.cashierName}
                      </span>
                      <span className="w-0.5 h-2.5 rounded-full bg-stone-700 shrink-0" />
                      <span className="text-orange-400 font-mono font-black text-[10px] sm:text-xs">
                        RM {getShiftMetrics(activeShift, liveOrders).totalSales.toFixed(0)}
                      </span>
                      <Receipt className="w-3 h-3 text-stone-400 group-hover:text-orange-400 shrink-0" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShiftHistoryModalOpen(true)}
                    className="p-1 sm:p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs transition-all active:scale-95 cursor-pointer"
                    title="Sejarah Syif Kaunter"
                  >
                    <History className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Grid Meja 4 Sebaris (Square, Soft Neumorphic) */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {RESTAURANT_TABLES.map((tbl) => {
              const activeOrd = liveOrders.find(
                (o) => o.type === 'dine_in' && o.tableNumber === tbl.id && !o.isPaid && o.status !== 'cancelled'
              );
              const itemCount = activeOrd
                ? activeOrd.items.reduce((a, b) => a + b.quantity, 0)
                : 0;

              const isSelectedDetail =
                selectedDetailOrder?.type === 'dine_in' &&
                selectedDetailOrder.tableNumber === tbl.id;

              return (
                <button
                  key={tbl.id}
                  type="button"
                  onClick={() => {
                    if (activeOrd) {
                      // Buka kotak terapung untuk meja aktif (Master–Detail)
                      setSelectedDetailOrder(activeOrd);
                    } else {
                      // Meja kosong: Masuk terus ke menu untuk mula order
                      setSelectedDetailOrder(null);
                      handleSelectTableAndNavigate(tbl.id);
                    }
                  }}
                  className={`aspect-square rounded-2xl p-2.5 sm:p-3 text-left transition-all duration-200 flex flex-col justify-between select-none cursor-pointer active:scale-95 active:shadow-neu-pressed ${
                    isSelectedDetail
                      ? 'bg-gradient-to-br from-[#2a1d13] to-[#1e1510] border-2 border-orange-500 ring-4 ring-orange-500/40 shadow-[0_0_20px_rgba(249,115,22,0.5)] scale-[1.03] z-10'
                      : activeOrd
                      ? 'bg-gradient-to-br from-[#221a15] to-[#181411] border border-amber-500/50 shadow-neu-amber hover:border-amber-400'
                      : 'bg-[#181614] border border-stone-800/40 shadow-neu-flat hover:shadow-neu-flat-lg hover:border-orange-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm sm:text-base font-black text-white tracking-tight">{tbl.short}</span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        activeOrd
                          ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse'
                          : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                      }`}
                    />
                  </div>

                  <div className="w-full">
                    {activeOrd ? (
                      <div>
                        <div className="font-mono text-xs sm:text-sm font-black text-orange-400 leading-tight">
                          RM {activeOrd.total.toFixed(activeOrd.total % 1 === 0 ? 0 : 2)}
                        </div>
                        <div className="text-xs text-stone-300 font-bold leading-tight mt-0.5">
                          {itemCount} item
                        </div>
                      </div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Senarai Pesanan Bungkus Aktif di Bawah Meja (Sesuai Rujukan Gambar) */}
          {(() => {
            const activeTakeaways = liveOrders.filter(
              (o) => o.type === 'takeaway' && (!o.isPaid || (o.status !== 'completed' && o.status !== 'cancelled'))
            );

            if (activeTakeaways.length === 0) return null;

            return (
              <div className="neu-card p-2.5 space-y-2 border border-orange-950/40 mt-3">
                <div className="flex items-center justify-between text-xs font-black text-stone-300 px-1 uppercase tracking-wider">
                  <span>🛍️ Pesanan Bungkus Aktif ({activeTakeaways.length})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {activeTakeaways.map((ord) => {
                    const isSelectedTakeaway = selectedDetailOrder?.id === ord.id;

                    return (
                      <div
                        key={ord.id}
                        onClick={() => {
                          setSelectedDetailOrder(ord);
                        }}
                        className={`neu-inset-sm p-2.5 flex items-center justify-between gap-2 text-xs cursor-pointer transition-all active:scale-[0.99] ${
                          isSelectedTakeaway
                            ? 'border-2 border-orange-500 ring-4 ring-orange-500/40 shadow-[0_0_15px_rgba(249,115,22,0.4)]'
                            : 'hover:border-orange-500/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-mono text-xs">
                            <span className="text-orange-400 font-black">{ord.orderNumber}</span>
                            <span className="text-stone-300 truncate font-sans font-bold">{ord.customerName}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs mt-0.5">
                            <span className="font-mono font-bold text-white">RM {ord.total.toFixed(2)}</span>
                            <span className={`text-xs font-bold ${ord.isPaid ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {ord.isPaid ? 'Lunas' : 'Belum Bayar'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!ord.isPaid ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenSettleModal(ord);
                              }}
                              className="px-2.5 py-1.5 rounded-xl neu-btn-emerald font-black text-xs flex items-center gap-1 shadow-neu-green active:scale-95"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              <span>Bayar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCompleteTakeawayHandover(ord);
                              }}
                              className="px-2.5 py-1.5 rounded-xl neu-btn text-stone-300 text-xs font-bold active:scale-95"
                            >
                              Selesai
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectExistingTakeawayAndNavigate(ord);
                            }}
                            className="p-1.5 rounded-xl neu-btn text-orange-400 active:scale-95"
                            title="Tambah item"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Butang Akses Semula Bil Selesai (Untuk Ubah / Void Selepas Settle) */}
          {(() => {
            const settledCount = liveOrders.filter(
              (o) => o.isPaid && o.status !== 'cancelled'
            ).length;
            if (settledCount === 0) return null;
            return (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setCompletedOrdersModalOpen(true)}
                  className="px-4 py-2 rounded-full neu-btn text-xs font-bold text-stone-300 hover:text-white flex items-center gap-2 active:scale-95 transition-all cursor-pointer border border-stone-800"
                >
                  <Receipt className="w-3.5 h-3.5 text-orange-400" />
                  <span>Semak / Ubah Bil Selesai ({settledCount})</span>
                </button>
              </div>
            );
          })()}

          {/* FLOATING ACTION BUTTON DI BUCU BAWAH KANAN (Morph Jadi +Bungkus) */}
          {/* Sembunyikan bila kotak perincian meja/bungkus terbuka supaya tidak bertindih */}
          {!selectedDetailOrder && (
            <div className="fixed right-4 sm:right-6 bottom-6 sm:bottom-8 z-40 select-none animate-fadeIn">
              <button
                type="button"
                onClick={handleSelectTakeawayAndNavigate}
                className="group relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 cursor-pointer shadow-2xl z-40 bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 text-white shadow-[0_0_25px_rgba(249,115,22,0.7)] ring-4 ring-orange-500/30 hover:scale-105"
                title="Buat Pesanan Bungkus Baharu (+Bungkus)"
              >
                {/* Ikon Beg Bungkus */}
                <ShoppingBag className="w-6 h-6 text-white filter drop-shadow transition-transform group-hover:scale-110" />

                {/* Tanda Plus Mini di Atas */}
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-[#161311] text-xs font-black flex items-center justify-center border-2 border-[#161311] shadow-md">
                  +
                </span>

                {/* Lingkaran Berkilau (Ambient Glow Ring) */}
                <span className="absolute inset-0 rounded-full border border-white/20 pointer-events-none" />
              </button>
            </div>
          )}

          {/* ======================================================== */}
          {/* MASTER–DETAIL SPLIT PANE (KOTAK PERINCIAN DOCK BAWAH)    */}
          {/* Master di atas boleh discroll bebas sampai ke bawah      */}
          {/* Latar kaca fros separas tepat dengan kad perincian        */}
          {/* ======================================================== */}
          {selectedDetailOrder && (
            <div className="fixed bottom-0 inset-x-0 z-40 select-none animate-fadeIn pointer-events-none">
              {/* Latar Belakang Kaca Fros Penuh (Separas Tepat dengan Kad) */}
              <div className="absolute inset-0 bg-[#0c0a09]/85 backdrop-blur-md border-t-2 border-orange-500/40 shadow-[0_-16px_40px_rgba(0,0,0,0.85)]" />

              {/* Kontena Kad Perincian Terapung Di Atas Kaca */}
              <div className="relative z-10 max-w-xl mx-auto px-2 sm:px-6 pt-1.5 pb-3 pointer-events-auto">
                {/* Kotak Terapung: Gaya Persis Rujukan Gambar (rounded-3xl, border-orange-500/80, bg-[#161311]) */}
                <div className="rounded-3xl p-4 sm:p-5 max-h-[48vh] sm:max-h-[52vh] flex flex-col space-y-3 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100">
                {/* Header Kotak */}
                <div className="flex items-center justify-between pb-2 border-b border-stone-800/80">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange">
                      <span className="text-sm">{selectedDetailOrder.type === 'dine_in' ? '🍽️' : '🛍️'}</span>
                    </div>
                    <div>
                      <h3 className="font-black text-sm text-white flex items-center gap-2">
                        <span>
                          {selectedDetailOrder.type === 'dine_in'
                            ? (selectedDetailOrder.tableNumber === 'VIP' ? 'Bilik VIP' : `Meja ${selectedDetailOrder.tableNumber}`)
                            : (selectedDetailOrder.customerName || 'Pesanan Bungkus')}
                        </span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          selectedDetailOrder.isPaid
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {selectedDetailOrder.isPaid ? 'Lunas' : 'Belum Bayar'}
                        </span>
                      </h3>
                      <span className="text-xs text-stone-400 font-mono">
                        #{selectedDetailOrder.orderNumber} • Masa: {selectedDetailOrder.createdAt}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isEditingDetailOrder && (
                      <>
                        <button
                          type="button"
                          onClick={() => requestManagerAction('edit_items', selectedDetailOrder)}
                          className="px-2.5 py-1.5 rounded-full neu-btn text-amber-400 hover:text-white text-[11px] font-bold flex items-center gap-1 active:scale-95 cursor-pointer"
                          title="Ubahsuai item (Perlukan PIN Pengurus)"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Ubah</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => requestManagerAction('void_order', selectedDetailOrder)}
                          className="px-2.5 py-1.5 rounded-full neu-btn text-rose-400 hover:text-rose-300 text-[11px] font-bold flex items-center gap-1 active:scale-95 cursor-pointer"
                          title="Batalkan pesanan / Void (Perlukan PIN Pengurus)"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Void</span>
                        </button>
                      </>
                    )}
                    <button 
                      type="button"
                      onClick={() => {
                        setIsEditingDetailOrder(false);
                        setSelectedDetailOrder(null);
                      }} 
                      className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white flex items-center gap-1 active:scale-90"
                      title="Tutup Perincian"
                    >
                      <ChevronDown className="w-4 h-4 text-orange-400" />
                    </button>
                  </div>
                </div>

                {/* Senarai Makanan yang Dipesan */}
                <div className="text-xs font-bold text-stone-400 flex items-center justify-between px-1">
                  <span>
                    {isEditingDetailOrder
                      ? 'Mod Ubahsuai (PIN Pengurus Disahkan):'
                      : `Item Dipesan (${selectedDetailOrder.items.reduce((a, b) => a + b.quantity, 0)} item):`}
                  </span>
                </div>

                <div className="max-h-36 sm:max-h-44 overflow-y-auto space-y-2 pr-0.5 flex-1 min-h-0">
                  {(isEditingDetailOrder ? editingDetailItems : selectedDetailOrder.items).map((item, idx) => (
                    <div key={idx} className="neu-inset-sm p-2.5 rounded-2xl flex items-center justify-between text-xs gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-orange-400">{item.quantity}x</span>
                          <span className="font-bold text-white truncate">{item.name}</span>
                        </div>
                        {item.notes && (
                          <span className="block text-xs text-amber-300 font-medium truncate mt-0.5">
                            Nota: {item.notes}
                          </span>
                        )}
                        <span className="text-xs text-stone-400 font-mono">
                          RM {item.price.toFixed(2)} seunit {item.station ? `• ${getStationLabel(item.station)}` : ''}
                        </span>
                      </div>

                      {isEditingDetailOrder ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDetailItems((prev) =>
                                prev
                                  .map((it, i) =>
                                    i === idx ? { ...it, quantity: it.quantity - 1 } : it
                                  )
                                  .filter((it) => it.quantity > 0)
                              );
                            }}
                            className="w-7 h-7 rounded-lg neu-btn flex items-center justify-center text-stone-200 active:scale-90"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono font-black text-xs w-6 text-center text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDetailItems((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, quantity: it.quantity + 1 } : it
                                )
                              );
                            }}
                            className="w-7 h-7 rounded-lg neu-btn-primary flex items-center justify-center text-white active:scale-90"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDetailItems((prev) => prev.filter((_, i) => i !== idx));
                            }}
                            className="w-7 h-7 rounded-lg neu-btn text-rose-400 flex items-center justify-center ml-0.5 active:scale-90"
                            title="Padam item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="font-mono font-black text-xs text-white shrink-0">
                          RM {(item.price * item.quantity).toFixed(2)}
                        </div>
                      )}
                    </div>
                  ))}
                  {isEditingDetailOrder && editingDetailItems.length === 0 && (
                    <div className="text-center py-4 text-xs text-rose-400 font-bold">
                      Semua item dipadam. Tekan Simpan untuk batalkan (Void) pesanan ini.
                    </div>
                  )}
                </div>

                {/* Jumlah Keseluruhan Pesanan */}
                <div className="pt-2 border-t border-stone-800/80 flex justify-between items-center text-xs font-black">
                  <span className="text-stone-300">Jumlah Keseluruhan Bil:</span>
                  <span className="font-mono text-base sm:text-lg text-emerald-400">
                    RM{' '}
                    {(isEditingDetailOrder
                      ? editingDetailItems.reduce((acc, it) => acc + it.price * it.quantity, 0)
                      : selectedDetailOrder.total
                    ).toFixed(2)}
                  </span>
                </div>

                {/* Tindakan: Simpan Ubahsuai ATAU Bayar / Tambah Order */}
                {isEditingDetailOrder ? (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsEditingDetailOrder(false)}
                      disabled={isSavingOrderEdit}
                      className="py-3 rounded-2xl neu-btn font-black text-xs sm:text-sm text-stone-300 active:scale-95"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEditedOrderItems}
                      disabled={isSavingOrderEdit}
                      className="py-3 rounded-2xl neu-btn-emerald font-black text-xs sm:text-sm text-white shadow-neu-green active:scale-95 border border-emerald-400/40"
                    >
                      {isSavingOrderEdit
                        ? 'Menyimpan...'
                        : editingDetailItems.length === 0
                        ? 'Sahkan Void Order'
                        : 'Simpan & Hantar Dapur'}
                    </button>
                  </div>
                ) : (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {/* Butang 1: Bayar (atau Selesai jika dah bayar) */}
                  {!selectedDetailOrder.isPaid ? (
                    <button
                      type="button"
                      onClick={() => {
                        const ord = selectedDetailOrder;
                        setSelectedDetailOrder(null);
                        handleOpenSettleModal(ord);
                      }}
                      className="py-3 rounded-2xl neu-btn-emerald font-black text-xs sm:text-sm text-white shadow-neu-green active:scale-95 flex items-center justify-center gap-1.5 border border-emerald-400/40"
                    >
                      <Banknote className="w-4 h-4" />
                      <span>Bayar RM {selectedDetailOrder.total.toFixed(2)}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const ord = selectedDetailOrder;
                        setSelectedDetailOrder(null);
                        handleCompleteTakeawayHandover(ord);
                      }}
                      className="py-3 rounded-2xl neu-btn font-black text-xs sm:text-sm text-stone-200 active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Selesai & Serah</span>
                    </button>
                  )}

                  {/* Butang 2: Tambah Order (Morph ke Tetingkap Menu) */}
                  <button
                    type="button"
                    onClick={() => {
                      const ord = selectedDetailOrder;
                      setSelectedDetailOrder(null);
                      if (ord.type === 'dine_in') {
                        setTableNumber(ord.tableNumber || 'M-01');
                        setOrderType('dine_in');
                        setSelectedTakeawayOrder(null);
                      } else {
                        setSelectedTakeawayOrder(ord);
                        setOrderType('takeaway');
                        setCustomerName(ord.customerName || '');
                      }
                      setCart([]);
                      setPosView('menu');
                      showIslandNotification(`➕ Tambah order: ${ord.type === 'dine_in' ? `Meja ${ord.tableNumber}` : 'Bungkus'}`);
                    }}
                    className="py-3 rounded-2xl neu-btn-primary font-black text-xs sm:text-sm text-white shadow-neu-orange active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Order</span>
                  </button>
                </div>
                )}
              </div>
            </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SKRIN 2: PILIH MENU DENGAN MASTER–DETAIL MODIFIER PANE    */}
      {/* ======================================================== */}
      {posView === 'menu' && (
        <div className={`space-y-3 transition-[padding] duration-300 ${activeExpandedItem ? 'pb-[54vh] sm:pb-[58vh]' : 'pb-24'}`}>
          {/* ======================================================== */}
          {/* TOP BAR / DYNAMIC ISLAND: MEJA, NO MEJA & NOTIFIKASI MORPH*/}
          {/* ======================================================== */}
          <div className="sticky top-16 z-30 max-w-xl mx-auto w-full px-2 select-none flex justify-center transition-all duration-300">
            {islandNotification ? (
              /* Kapsul Berubah Jadi Pill Oren (Persis Gambar Rujukan) Bila Ada Notifikasi */
              <div
                onClick={() => {
                  setIslandNotification(null);
                  setThumbArcOpen(false);
                }}
                className="cursor-pointer rounded-full px-5 py-2 sm:py-2.5 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 border border-orange-400 shadow-[0_4px_22px_rgba(234,88,12,0.6)] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-300 transform scale-100 animate-fadeIn hover:brightness-110 active:scale-95 max-w-md mx-auto"
                title="Ketik untuk tutup notifikasi"
              >
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span className="truncate">{islandNotification}</span>
              </div>
            ) : (
              /* Island Asal: [ ← ] [ 🍽️ Meja M-04 / 🛍️ Bungkus ] */
              <div className="dynamic-island-top w-full rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 shadow-2xl transition-all duration-300">
                {/* Kiri: Butang Kembali ke Meja (Arrow Sahaja) */}
                <button
                  type="button"
                  onClick={() => setPosView('tables')}
                  className="p-2 rounded-full neu-btn text-stone-200 text-xs font-bold flex items-center justify-center active:scale-95 shrink-0 cursor-pointer hover:text-white transition-all"
                  title="Kembali ke Senarai Meja"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {/* Tengah: Lencana Nombor Meja / Bungkus */}
                <div
                  className="px-4 py-1.5 rounded-full neu-inset-sm text-xs sm:text-sm font-black text-white flex items-center justify-center gap-2 min-w-0"
                >
                  <span className="text-orange-500 text-sm">
                    {orderType === 'dine_in' ? '🍽️' : '🛍️'}
                  </span>
                  <span className="truncate">
                    {orderType === 'dine_in' ? (tableNumber === 'VIP' ? 'VIP' : `Meja ${tableNumber}`) : 'Bungkus'}
                  </span>
                  {currentActiveOrder && (
                    <span
                      className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)] animate-pulse shrink-0"
                      title={orderType === 'dine_in' ? 'Ada pesanan sedang makan' : 'Pesanan bungkus sedia ada'}
                    />
                  )}
                </div>

                {/* Pengimbang Kanan: Butang Syif Pantas */}
                <button
                  type="button"
                  onClick={() => {
                    if (activeShift) {
                      handleOpenEndShiftModal();
                    } else {
                      setShiftCashierInput('Kak Siti');
                      setShiftFloatInput(200);
                      setShiftStartNotes('');
                      setStartShiftModalOpen(true);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shrink-0 transition-all active:scale-95 cursor-pointer ${
                    activeShift
                      ? 'neu-inset-sm text-emerald-400 hover:text-white'
                      : 'neu-btn text-amber-400 border border-amber-500/40 hover:text-white'
                  }`}
                  title={activeShift ? `Syif: ${activeShift.cashierName} (Ketik untuk tutup syif)` : 'Syif belum dibuka'}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${activeShift ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' : 'bg-amber-400 animate-pulse'}`} />
                  <span className="truncate max-w-[65px]">{activeShift ? activeShift.cashierName : 'Buka Syif'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Senarai Menu dengan Master–Detail Split Pane (Baris Padat) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 sm:gap-2.5">
            {filteredMenu.map((item) => {
              const isSelected = expandedItemId === item.id;
              const displayIcon = getItemDisplayIcon(item);
              const itemsInCart = cart.filter((c) => c.itemId === item.id);
              const totalInCart = itemsInCart.reduce((sum, c) => sum + c.quantity, 0);

              return (
                <div
                  key={item.id}
                  onClick={() => toggleItemAccordion(item)}
                  className={`neu-card p-2 sm:p-2.5 rounded-xl transition-all duration-200 select-none cursor-pointer flex items-center justify-between gap-2.5 active:scale-[0.98] ${
                    isSelected
                      ? 'border-2 border-orange-500 ring-2 ring-orange-500/40 shadow-[0_0_16px_rgba(249,115,22,0.45)] bg-gradient-to-br from-[#2a1d13] to-[#1e1510]'
                      : totalInCart > 0
                      ? 'border border-orange-500/50 shadow-neu-flat hover:shadow-neu-flat-lg'
                      : 'border border-stone-800/40 shadow-neu-flat hover:shadow-neu-flat-lg hover:border-orange-500/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {/* Kotak Ikon Sunken Neumorphic Padat */}
                    <div className="w-10 h-10 rounded-xl neu-inset flex items-center justify-center text-xl shrink-0">
                      <span className="filter drop-shadow">{displayIcon.emoji}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`font-bold text-sm sm:text-base tracking-tight truncate ${isSelected ? 'text-orange-400' : 'text-white'}`}>
                          {item.name}
                        </h3>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-mono text-stone-400">
                            RM {item.price.toFixed(2)}
                          </span>
                          {totalInCart > 0 && (
                            <span className="text-[11px] font-black px-2 py-0.5 rounded-full neu-btn-primary text-white shadow-neu-orange">
                              {totalInCart}x
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ======================================================== */}
          {/* DETAIL PANE: MODIFIER & ATTRIBUTE CUSTOMIZER SHEET        */}
          {/* (Reka bentuk MINIMALIS, kemas & elegan persis Troli)     */}
          {/* ======================================================== */}
          {activeExpandedItem && (() => {
            const isSatay = activeExpandedItem.category === 'sate' && !activeExpandedItem.name.toLowerCase().includes('ketupat');
            const displayIcon = getItemDisplayIcon(activeExpandedItem);
            const itemVariations = Array.isArray(activeExpandedItem.variations) ? activeExpandedItem.variations : [];
            const selectedVar = itemVariations.find((v) => v.label === matrixTemp) || null;
            const extraPrice = selectedVar ? Number(selectedVar.price || 0) : 0;
            const unitPrice = Number(activeExpandedItem.price) + extraPrice;
            const quickNotes = getItemQuickNotes(activeExpandedItem);
            const qtyPresets = isSatay ? [1, 5, 10, 20, 30, 50] : [1, 2, 3, 4, 5, 10];
            const itemsInCart = cart.filter((c) => c.itemId === activeExpandedItem.id);
            const totalInCart = itemsInCart.reduce((sum, c) => sum + c.quantity, 0);

            return (
              <div className="fixed bottom-3 left-2 right-2 sm:left-6 sm:right-6 z-40 max-w-xl mx-auto select-none animate-fadeIn pointer-events-auto">
                {/* Latar Belakang Gelap Semasa Panel Ubahsuai Terbuka (Seragam Macam Troli) */}
                <div 
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm -z-10 animate-fadeIn"
                  onClick={() => setExpandedItemId(null)}
                />

                {/* Kontena Kad Ubahsuai Seragam Persis Troli (border-orange-500/80, bg-[#161311], rounded-3xl) */}
                <div className="rounded-3xl p-4 sm:p-5 max-h-[82vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100">
                  {/* HEADER SERAGAM: Ikon Bulat Oren, Nama Besar, Tag & Butang Kuncup */}
                  <div className="flex items-center justify-between pb-2 border-b border-stone-800/80 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                        <span className="text-xs">{displayIcon.emoji}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-black text-sm sm:text-base text-white truncate tracking-tight">
                            {activeExpandedItem.name}
                          </h3>
                          {totalInCart > 0 && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full neu-btn-primary text-white shadow-neu-orange shrink-0">
                              {totalInCart}x dlm troli
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-black text-xs text-orange-400">
                            RM {unitPrice.toFixed(2)} seunit
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.2 rounded neu-inset-sm text-stone-400 uppercase">
                            {getStationLabel(activeExpandedItem.station)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedItemId(null)}
                      className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1 shrink-0"
                      title="Tutup"
                    >
                      <ChevronDown className="w-4 h-4 text-orange-400" />
                    </button>
                  </div>

                  {/* KANDUNGAN UBAHSUAI BOLEH DISKROL DALAMAN */}
                  <div className="overflow-y-auto space-y-3 pr-1 flex-1 min-h-0 text-xs">
                    {/* SEKSYEN 1: KUANTITI MINIMALIS (Hanya Nombor Kuantiti & Stepper) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between neu-inset-sm p-1.5 rounded-2xl">
                        <button
                          type="button"
                          onClick={() => setMatrixQty((prev) => Math.max(1, prev - 1))}
                          className="w-11 h-11 rounded-xl neu-btn flex items-center justify-center text-stone-300 hover:text-white active:scale-90"
                        >
                          <Minus className="w-5 h-5" />
                        </button>
                        
                        <div className="text-center px-2 flex-1 flex justify-center">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={matrixQty === 0 ? '' : matrixQty}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === '') {
                                setMatrixQty(0);
                              } else {
                                const parsed = parseInt(raw, 10);
                                if (!isNaN(parsed) && parsed >= 0) {
                                  setMatrixQty(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              if (!matrixQty || matrixQty < 1) {
                                setMatrixQty(1);
                              }
                            }}
                            aria-label="Kuantiti Manual"
                            title="Ketik untuk isi kuantiti secara manual"
                            className="w-24 text-center font-mono text-3xl font-black text-white bg-transparent leading-none focus:outline-none focus:text-orange-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setMatrixQty((prev) => prev + 1)}
                          className="w-11 h-11 rounded-xl neu-btn-primary text-white flex items-center justify-center active:scale-90 shadow-neu-orange"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Baris Butang Preset Pantas */}
                      <div className="flex items-center justify-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                        {qtyPresets.map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => setMatrixQty(qty)}
                            className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold transition-all active:scale-95 shrink-0 ${
                              matrixQty === qty
                                ? 'neu-btn-primary shadow-neu-orange text-white ring-1 ring-orange-400'
                                : 'neu-btn text-stone-400 hover:text-white'
                            }`}
                          >
                            {qty}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* SEKSYEN 2: PILIHAN VARIASI & HARGA (Hanya dipaparkan jika ada variasi di Urus Menu) */}
                    {itemVariations.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-stone-400 flex items-center gap-1.5 uppercase tracking-wider">
                          <Layers className="w-3.5 h-3.5 text-orange-400" />
                          <span>Pilihan Variasi</span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {itemVariations.map((v) => {
                            const isSelected = matrixTemp === v.label;
                            return (
                              <button
                                key={v.id || v.label}
                                type="button"
                                onClick={() => setMatrixTemp(v.label)}
                                className={`py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
                                  isSelected
                                    ? 'neu-btn-primary shadow-neu-orange text-white font-black ring-1 ring-orange-400'
                                    : 'neu-btn text-stone-300 hover:text-white'
                                }`}
                              >
                                <span className="whitespace-nowrap">{v.label}</span>
                                <span className={`font-mono text-[11px] ${isSelected ? 'text-amber-100' : 'text-orange-400'}`}>
                                  +RM {Number(v.price || 0).toFixed(2)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* SEKSYEN 3: NOTA KHAS (Cip Pantas + Input Teks Bersih) */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-stone-400 flex items-center gap-1.5 uppercase tracking-wider">
                        <span>✍️</span>
                        <span>Permintaan Khas (Pilihan)</span>
                      </div>

                      {/* Quick Chips */}
                      <div className="flex flex-wrap gap-1.5">
                        {quickNotes.map((chip) => {
                          const isIncluded = matrixNotes.includes(chip);
                          return (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => {
                                if (isIncluded) {
                                  setMatrixNotes((prev) => prev.replace(chip, '').replace(/^,\s*|,\s*$/g, '').trim());
                                } else {
                                  setMatrixNotes((prev) => (prev ? `${prev}, ${chip}` : chip));
                                }
                              }}
                              className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all active:scale-95 ${
                                isIncluded
                                  ? 'neu-btn-primary text-white shadow-neu-orange ring-1 ring-orange-400'
                                  : 'neu-inset-sm text-stone-300 hover:text-white'
                              }`}
                            >
                              {chip}
                            </button>
                          );
                        })}
                      </div>

                      {/* Input Teks Terbuka */}
                      <div className="relative pt-1">
                        <input
                          type="text"
                          value={matrixNotes}
                          onChange={(e) => setMatrixNotes(e.target.value)}
                          placeholder="Tulis nota lain jika ada..."
                          className="neu-input w-full px-3.5 py-2.5 text-xs text-white placeholder-stone-500 rounded-xl focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                        {matrixNotes && (
                          <button
                            type="button"
                            onClick={() => setMatrixNotes('')}
                            className="absolute right-3 top-1/2 translate-y-[-20%] text-stone-400 hover:text-white text-xs"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Senarai Variasi Item Ini Yang Sedang Berada Dalam Troli */}
                    {itemsInCart.length > 0 && (
                      <div className="neu-inset-sm p-3 rounded-2xl space-y-2">
                        <div className="text-xs font-bold text-stone-400 flex items-center justify-between">
                          <span>Sedang Dalam Troli:</span>
                          <span className="font-mono text-orange-400 font-black">{totalInCart}x</span>
                        </div>
                        {itemsInCart.map((cItem, cIdx) => (
                          <div key={cIdx} className="flex items-center justify-between text-xs py-0.5">
                            <span className="text-stone-200 truncate pr-2">
                              <span className="font-black text-orange-400">{cItem.quantity}x</span>{' '}
                              {cItem.notes ? <span className="text-amber-300 font-semibold">({cItem.notes})</span> : ''}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateCartItemQuantity(activeExpandedItem.id, cItem.notes, -1)}
                                className="w-6 h-6 rounded-lg neu-btn flex items-center justify-center text-stone-300 active:scale-90"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-mono font-bold text-xs px-1 text-white">{cItem.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartItemQuantity(activeExpandedItem.id, cItem.notes, 1)}
                                className="w-6 h-6 rounded-lg neu-btn-primary flex items-center justify-center text-white active:scale-90"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCartItem(activeExpandedItem.id, cItem.notes)}
                                className="w-6 h-6 rounded-lg neu-btn text-rose-400 flex items-center justify-center ml-1 active:scale-90"
                                title="Buang"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* FOOTER MINIMALIS DENGAN BUTANG LEBAR TUNGGAL (Tiada Line Break) */}
                  <div className="pt-2 border-t border-stone-800 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleApplyMatrixToCart(activeExpandedItem)}
                      className="w-full py-3.5 px-4 rounded-2xl neu-btn-primary font-black text-sm text-white shadow-neu-orange active:scale-95 flex items-center justify-center gap-2 tracking-wide"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Masukkan ke Troli • RM {(unitPrice * Math.max(1, matrixQty || 1)).toFixed(2)}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Butang Akses Semula Bil Selesai (Untuk Ubah / Void Selepas Settle) */}
          {(() => {
            const settledCount = liveOrders.filter(
              (o) => o.isPaid && o.status !== 'cancelled'
            ).length;
            if (settledCount === 0) return null;
            return (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setCompletedOrdersModalOpen(true)}
                  className="px-4 py-2 rounded-full neu-btn text-xs font-bold text-stone-300 hover:text-white flex items-center gap-2 active:scale-95 transition-all cursor-pointer border border-stone-800"
                >
                  <Receipt className="w-3.5 h-3.5 text-orange-400" />
                  <span>Semak / Ubah Bil Selesai ({settledCount})</span>
                </button>
              </div>
            );
          })()}

          {/* ======================================================== */}
          {/* RADIAL THUMB ARC ROTARY MOTION (Pemilihan Kategori Jemari) */}
          {/* Dinyahlekap semasa Troli atau Modifier terbuka             */}
          {/* ======================================================== */}
          {!cartModalOpen && !activeExpandedItem && (
            <RadialThumbArc
              categories={categories.map((cat) => ({
                id: cat.id,
                label: cat.label,
                icon: cat.icon,
                count: cat.id === 'all' ? menu.length : menu.filter((m) => m.category === cat.id).length,
              }))}
              selectedCategory={selectedCategory}
              isOpen={thumbArcOpen}
              onOpenChange={setThumbArcOpen}
              onSelectCategory={(id) => {
                setSelectedCategory(id);
                setExpandedItemId(null);
                const catObj = categories.find((c) => c.id === id);
                if (catObj) {
                  // Island atas berubah jadi pill oren seketika kemudian kembali ke asal (tanpa toast terapung)
                  showIslandNotification(`${catObj.icon} Kategori: ${catObj.label}`);
                }
              }}
            />
          )}

          {/* ======================================================== */}
          {/* BOTTOM DYNAMIC ISLAND MORPH (Kapsul Bawah Boleh Berubah) */}
          {/* Disembunyikan bila panel ubahsuai (Modifier Pane) dibuka  */}
          {/* ======================================================== */}
          {!activeExpandedItem && (
            <div className="fixed bottom-3 left-2 right-2 sm:left-6 sm:right-6 z-40 max-w-xl mx-auto">
            {/* Latar Belakang Gelap Semasa Island Mengembang */}
            {cartModalOpen && (
              <div 
                className="fixed inset-0 bg-black/60 backdrop-blur-sm -z-10 animate-fadeIn"
                onClick={() => setCartModalOpen(false)}
              />
            )}

            {/* Kontena Island Morfisme Bendalir (Fluid Island Morphing) */}
            {/* Persis Kotak Rujukan Gambar (rounded-3xl, border-orange-500/80, bg-[#161311]) */}
            <div 
              className={`dynamic-island-bottom transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                cartModalOpen
                  ? 'rounded-3xl p-4 sm:p-5 max-h-[82vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311]'
                  : 'rounded-full px-3.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 shadow-2xl border border-orange-500/80 bg-[#161311]'
              }`}
            >
              {!cartModalOpen ? (
                /* 1. COMPACT BOTTOM ISLAND CAPSULE (SELURUH PULAU JADI BUTANG BUKA TROLI) */
                <button
                  type="button"
                  onClick={() => setCartModalOpen(true)}
                  className="w-full flex items-center justify-between gap-3 text-stone-100 active:scale-[0.98] group cursor-pointer select-none"
                  title="Ketik untuk buka troli pesanan"
                >
                  {/* Bahagian Kiri: Ikon Beg/Bil & Ringkasan Meja / Troli */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white shadow-neu-flat relative transition-all shrink-0 ${
                      currentActiveOrder && cart.length === 0 ? 'neu-btn-emerald' : 'neu-btn-primary'
                    }`}>
                      {currentActiveOrder && cart.length === 0 ? <Banknote className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                      {cart.length > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#181614] shadow animate-bounce">
                          {cart.reduce((a, b) => a + b.quantity, 0)}
                        </span>
                      )}
                    </div>

                    <div className="text-left min-w-0">
                      <div className="text-xs font-black text-stone-300 flex items-center gap-1 uppercase tracking-tight truncate">
                        <span>{orderType === 'dine_in' ? (tableNumber === 'VIP' ? 'VIP' : `Meja ${tableNumber}`) : 'Bungkus'}</span>
                        <span>•</span>
                        <span className="text-orange-400 font-bold">TROLI</span>
                      </div>
                      <div className={`font-mono text-xs sm:text-sm font-black truncate ${currentActiveOrder && cart.length === 0 ? 'text-emerald-400' : 'text-white'}`}>
                        RM {(cart.length > 0 ? subtotal : currentActiveOrder ? currentActiveOrder.total : 0).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Bahagian Kanan: Indikator Buka Troli Bersih (Bahagian Bertanda Telah Dibuang) */}
                  <div className="flex items-center gap-1.5 text-orange-400 group-hover:text-orange-300 transition-colors pr-1 shrink-0">
                    <span className="text-xs font-black tracking-wide">
                      {cart.length > 0 ? `${cart.reduce((a, b) => a + b.quantity, 0)} item` : 'Buka'}
                    </span>
                    <ChevronUp className="w-4 h-4 transition-transform group-hover:-translate-y-0.5 animate-pulse" />
                  </div>
                </button>
              ) : (
                /* 2. EXPANDED BOTTOM ISLAND TROLI SHEET */
                <div className="space-y-3 animate-fadeIn flex flex-col flex-1 min-h-0 text-stone-100">
                  {/* Header Expanded Island */}
                  <div className="flex items-center justify-between pb-2 border-b border-stone-800/80">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange">
                        <ShoppingBag className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <h3 className="font-black text-sm text-white">
                          Troli: {orderType === 'dine_in' ? (tableNumber === 'VIP' ? 'VIP' : `Meja ${tableNumber}`) : 'Bungkus'}
                        </h3>
                        <span className="text-xs text-stone-400 font-mono">
                          {cart.reduce((a, b) => a + b.quantity, 0)} item dipilih
                        </span>
                      </div>
                    </div>

                    <button 
                      type="button"
                      onClick={() => setCartModalOpen(false)} 
                      className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1"
                      title="Kuncupkan Island"
                    >
                      <ChevronDown className="w-4 h-4 text-orange-400" />
                    </button>
                  </div>

                  {/* Senarai Item dalam Troli */}
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-0.5 flex-1 min-h-0">
                    {cart.length === 0 ? (
                      <div className="text-center py-6 text-stone-500 text-xs font-bold">
                        Troli masih kosong. Pilih menu di atas.
                      </div>
                    ) : (
                      cart.map((item, idx) => (
                        <div key={`${item.itemId}-${item.notes || ''}-${idx}`} className="neu-inset-sm p-3 rounded-2xl flex items-center justify-between text-xs">
                          <div className="min-w-0 pr-2">
                            <span className="font-black text-base sm:text-lg text-white truncate block">{item.name}</span>
                            {item.notes && (
                              <span className="block text-xs text-amber-300 font-medium truncate mt-0.5">
                                {item.notes}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 neu-card rounded-xl p-1 shrink-0 border border-stone-850">
                            <button onClick={() => updateCartItemQuantity(item.itemId, item.notes, -1)} className="w-7 h-7 flex items-center justify-center text-stone-400 hover:text-white neu-btn rounded-lg active:scale-90">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-black font-mono text-sm px-2 text-white">{item.quantity}</span>
                            <button onClick={() => updateCartItemQuantity(item.itemId, item.notes, 1)} className="w-7 h-7 flex items-center justify-center text-white neu-btn-primary rounded-lg active:scale-90 shadow-neu-orange">
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Input Nota */}
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nota Pelanggan / Nama (pilihan)"
                    className="neu-input w-full px-3 py-2 rounded-xl text-xs text-white placeholder-stone-500 focus:outline-none"
                  />

                  {/* Butang Tindakan dalam Detail Pane: Pilihan Hantar ATAU Hantar & Bayar */}
                  {cart.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-800/80">
                      <button
                        type="button"
                        disabled={isSubmittingOrder}
                        onClick={currentActiveOrder ? handleAppendOrder : handleSendToKitchen}
                        className="py-3 rounded-2xl font-black text-xs sm:text-sm neu-btn text-stone-200 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-4 h-4 text-orange-400" />
                        <span>
                          {isSubmittingOrder
                            ? 'Menghantar...'
                            : currentActiveOrder
                            ? 'Hantar Tambahan'
                            : 'Hantar ke Dapur'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={isSubmittingOrder}
                        onClick={handlePayNowDirectly}
                        className="py-3 rounded-2xl font-black text-xs sm:text-sm neu-btn-emerald text-white shadow-neu-green active:scale-95 flex items-center justify-center gap-1.5 border border-emerald-400/40 cursor-pointer disabled:opacity-50"
                      >
                        <Banknote className="w-4 h-4" />
                        <span>{orderType === 'takeaway' ? 'Bayar Terus' : 'Hantar & Bayar'}</span>
                      </button>
                    </div>
                  ) : currentActiveOrder ? (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenSettleModal(currentActiveOrder)}
                        className="w-full py-3 rounded-2xl font-black text-xs sm:text-sm neu-btn-emerald text-white shadow-neu-green active:scale-95 flex items-center justify-center gap-1.5 border border-emerald-400/40 cursor-pointer"
                      >
                        <Banknote className="w-4 h-4" />
                        <span>Kira Bil RM {currentActiveOrder.total.toFixed(2)}</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL KIRA BIL & BAYARAN (Seragam Persis Troli)          */}
      {/* ======================================================== */}
      {paymentModalOpen && settlingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
          {/* Backdrop dismiss */}
          <div className="fixed inset-0 -z-10" onClick={() => setPaymentModalOpen(false)} />

          {/* Kontena Kira Bil Seragam Persis Troli (border-orange-500/80, bg-[#161311], rounded-3xl) */}
          <div className="w-full max-w-xl rounded-3xl p-4 sm:p-5 max-h-[85vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100 animate-fadeIn relative">
            {/* HEADER SERAGAM */}
            <div className="flex items-center justify-between pb-2 border-b border-stone-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                  <Banknote className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">
                    Kira Bil: {settlingOrder.tableNumber ? (settlingOrder.tableNumber === 'VIP' ? 'VIP' : `Meja ${settlingOrder.tableNumber}`) : (settlingOrder.customerName || 'Bungkus')}
                  </h3>
                  <span className="text-xs text-stone-400 font-mono">
                    #{settlingOrder.orderNumber}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1 shrink-0"
                title="Tutup"
              >
                <ChevronDown className="w-4 h-4 text-orange-400" />
              </button>
            </div>

            {/* Senarai Makanan */}
            <div className="max-h-40 overflow-y-auto neu-inset-sm p-3 rounded-2xl space-y-1.5 text-xs">
              {settlingOrder.items.map((it, i) => (
                <div key={i} className="flex justify-between text-stone-300 text-xs">
                  <div className="truncate pr-2">
                    <span className="font-semibold">{it.name} × {it.quantity}</span>
                    {it.notes && <span className="text-xs text-amber-300 italic block font-medium">{it.notes}</span>}
                  </div>
                  <span className="font-mono font-bold shrink-0">RM {(it.price * it.quantity).toFixed(2)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-stone-800/80 flex justify-between items-center font-black text-xs text-orange-400">
                <span>Perlu Dibayar:</span>
                <span className="font-mono text-base text-orange-400">RM {settlingOrder.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Kaedah Bayaran */}
            <div className="grid grid-cols-3 gap-2 shrink-0">
              {[
                { id: 'cash', label: 'Tunai', icon: Banknote },
                { id: 'duitnow_qr', label: 'QR Pay', icon: QrCode },
                { id: 'card', label: 'Kad', icon: CreditCard },
              ].map((m) => {
                const Icon = m.icon;
                const isSelected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`py-2.5 rounded-2xl flex flex-col items-center gap-1 text-xs font-bold transition-all active:scale-95 ${
                      isSelected
                        ? 'neu-btn-primary shadow-neu-orange text-white'
                        : 'neu-btn text-stone-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Input Tunai & Baki */}
            {paymentMethod === 'cash' && (
              <div className="space-y-2 neu-inset-sm rounded-2xl p-3 text-xs shrink-0">
                <div className="grid grid-cols-4 gap-1.5">
                  {[settlingOrder.total, Math.ceil(settlingOrder.total / 10) * 10, 50, 100].map((amt, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCashTendered(amt)}
                      className={`py-2 rounded-xl font-mono font-bold text-xs transition-all active:scale-95 ${
                        cashTendered === amt ? 'neu-btn-primary shadow-neu-orange text-white' : 'neu-btn text-stone-300'
                      }`}
                    >
                      RM {amt.toFixed(0)}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-stone-800/80 text-xs">
                  <span className="text-stone-400">Baki:</span>
                  <span className="font-mono text-sm font-black text-emerald-400">
                    RM {Math.max(0, cashTendered - settlingOrder.total).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {paymentMethod === 'duitnow_qr' && (
              <div className="neu-inset-sm rounded-2xl p-3 text-center shrink-0">
                <div className="w-20 h-20 mx-auto bg-white p-1 rounded-xl shadow-neu-flat flex items-center justify-center">
                  <span className="text-xs font-black text-rose-600 font-mono">DuitNow QR</span>
                </div>
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="neu-inset-sm rounded-2xl p-3.5 text-center text-xs text-stone-300 shrink-0">
                Tap kad pada terminal POS.
              </div>
            )}

            {/* Butang Sahkan Bayaran & Selesai */}
            <button
              onClick={handleConfirmSettlement}
              disabled={paymentSuccess}
              className={`w-full py-3.5 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-neu-green border border-emerald-400/40 active:scale-95 shrink-0 ${
                paymentSuccess
                  ? 'neu-btn-emerald text-white'
                  : 'neu-btn-emerald text-white hover:brightness-110 cursor-pointer'
              }`}
            >
              {paymentSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 animate-bounce" />
                  <span>Selesai & Lunas!</span>
                </>
              ) : (
                <>
                  <Printer className="w-4 h-4" />
                  <span>Sahkan Bayaran</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL MULA SYIF (START SHIFT)                            */}
      {/* ======================================================== */}
      {startShiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
          <div className="fixed inset-0 -z-10" onClick={() => setStartShiftModalOpen(false)} />
          <div className="w-full max-w-xl rounded-3xl p-4 sm:p-5 max-h-[88vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100 animate-fadeIn relative">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-stone-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                  <KeyRound className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">
                    Mula Syif Kaunter (Start Shift)
                  </h3>
                  <span className="text-xs text-stone-400">
                    Buka laci tunai & tetapkan juruwang bertugas
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStartShiftModalOpen(false)}
                className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1 shrink-0"
                title="Tutup"
              >
                <ChevronDown className="w-4 h-4 text-orange-400" />
              </button>
            </div>

            <div className="space-y-3.5 overflow-y-auto pr-1 text-xs">
              {/* 1. Nama Juruwang */}
              <div className="space-y-1.5">
                <label className="text-stone-300 font-bold block text-xs">
                  Nama Juruwang / Staf Bertugas:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['Kak Siti', 'Ahmad', 'Pak Mat', 'Kasir 1', 'Kasir 2'].map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setShiftCashierInput(name)}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all active:scale-95 ${
                        shiftCashierInput === name
                          ? 'neu-btn-primary shadow-neu-orange text-white'
                          : 'neu-btn text-stone-300'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={shiftCashierInput}
                  onChange={(e) => setShiftCashierInput(e.target.value)}
                  placeholder="Atau taip nama juruwang..."
                  className="w-full mt-1 px-3 py-2.5 rounded-xl neu-inset-sm bg-transparent text-white placeholder-stone-500 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs font-semibold"
                />
              </div>

              {/* 2. Modal Permulaan (Starting Float) */}
              <div className="space-y-1.5">
                <label className="text-stone-300 font-bold block text-xs">
                  Modal Permulaan Laci Tunai (Float / Wang Tukar):
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[50, 100, 150, 200, 300].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setShiftFloatInput(amt)}
                      className={`py-2 rounded-xl font-mono font-bold text-xs transition-all active:scale-95 ${
                        shiftFloatInput === amt
                          ? 'neu-btn-primary shadow-neu-orange text-white'
                          : 'neu-btn text-stone-300'
                      }`}
                    >
                      RM {amt}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-1 px-3 py-2 rounded-xl neu-inset-sm">
                  <span className="font-mono font-bold text-orange-400 text-xs">RM</span>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={shiftFloatInput || ''}
                    onChange={(e) => setShiftFloatInput(Number(e.target.value) || 0)}
                    placeholder="200.00"
                    className="w-full bg-transparent text-white font-mono font-black text-sm focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-stone-400 italic">
                  *Wang fizikal permulaan yang dimasukkan ke dalam laci sebelum transaksi bermula.
                </p>
              </div>

              {/* 3. Catatan Pembukaan (Pilihan) */}
              <div className="space-y-1">
                <label className="text-stone-400 font-bold block text-xs">
                  Catatan Pembukaan (Pilihan):
                </label>
                <input
                  type="text"
                  value={shiftStartNotes}
                  onChange={(e) => setShiftStartNotes(e.target.value)}
                  placeholder="Cth: Duit syiling mencukupi, mesin kad & scanner siap..."
                  className="w-full px-3 py-2.5 rounded-xl neu-inset-sm bg-transparent text-white placeholder-stone-500 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs"
                />
              </div>
            </div>

            {/* Butang Buka Syif */}
            <button
              type="button"
              onClick={handleStartShift}
              disabled={isSubmittingShift || !shiftCashierInput.trim()}
              className="w-full py-3.5 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-neu-green border border-emerald-400/40 active:scale-95 neu-btn-emerald text-white hover:brightness-110 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isSubmittingShift ? 'Membuka Syif...' : 'Buka Syif Sekarang'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL TUTUP SYIF & IMBANG TUNAI (END SHIFT)              */}
      {/* ======================================================== */}
      {endShiftModalOpen && activeShift && (() => {
        const metrics = getShiftMetrics(activeShift, liveOrders);
        const actual = Number(shiftActualCashInput) || 0;
        const diff = Number((actual - metrics.expectedCash).toFixed(2));
        const startTimeStr = new Date(activeShift.startTime).toLocaleTimeString('ms-MY', {
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
            <div className="fixed inset-0 -z-10" onClick={() => setEndShiftModalOpen(false)} />
            <div className="w-full max-w-xl rounded-3xl p-4 sm:p-5 max-h-[90vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100 animate-fadeIn relative">
              {/* Header */}
              <div className="flex items-center justify-between pb-2 border-b border-stone-800/80 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                    <Receipt className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-white">
                      Tutup Syif & Imbang Tunai (End Shift)
                    </h3>
                    <span className="text-xs text-stone-400">
                      Juruwang: <strong className="text-white">{activeShift.cashierName}</strong> • Bermula: {startTimeStr}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEndShiftModalOpen(false)}
                  className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1 shrink-0"
                  title="Tutup"
                >
                  <ChevronDown className="w-4 h-4 text-orange-400" />
                </button>
              </div>

              {/* Scrollable content */}
              <div className="space-y-3 overflow-y-auto pr-1 text-xs">
                {/* 1. Ringkasan Jualan Syif Ini */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
                    1. Ringkasan Jualan Syif Ini
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="neu-inset-sm p-2.5 rounded-xl text-center">
                      <span className="text-[10px] text-stone-400 block">Modal Float</span>
                      <span className="font-mono font-bold text-xs text-stone-200">
                        RM {activeShift.startingFloat.toFixed(2)}
                      </span>
                    </div>
                    <div className="neu-inset-sm p-2.5 rounded-xl text-center">
                      <span className="text-[10px] text-stone-400 block">Jualan Tunai</span>
                      <span className="font-mono font-bold text-xs text-emerald-400">
                        RM {metrics.cashSales.toFixed(2)}
                      </span>
                    </div>
                    <div className="neu-inset-sm p-2.5 rounded-xl text-center">
                      <span className="text-[10px] text-stone-400 block">DuitNow QR</span>
                      <span className="font-mono font-bold text-xs text-rose-400">
                        RM {metrics.qrSales.toFixed(2)}
                      </span>
                    </div>
                    <div className="neu-inset-sm p-2.5 rounded-xl text-center">
                      <span className="text-[10px] text-stone-400 block">Terminal Kad</span>
                      <span className="font-mono font-bold text-xs text-sky-400">
                        RM {metrics.cardSales.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="neu-inset-sm p-2.5 rounded-xl flex items-center justify-between text-xs font-black">
                    <span className="text-orange-400">Jumlah Jualan Kasar:</span>
                    <div className="text-right">
                      <span className="font-mono text-sm text-orange-400">
                        RM {metrics.totalSales.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-stone-400 block font-normal">
                        ({metrics.totalOrders} pesanan selesai)
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Audit Tunai Laci (Expected vs Actual) */}
                <div className="space-y-2 pt-1 border-t border-stone-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
                      2. Audit Tunai Fizikal Laci
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDenomCalc(!showDenomCalc)}
                      className="text-[10px] font-bold text-orange-400 hover:text-orange-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Calculator className="w-3 h-3" />
                      <span>{showDenomCalc ? 'Tutup Kalkulator Wang' : 'Kalkulator Pecahan Wang'}</span>
                    </button>
                  </div>

                  {/* Kalkulator Pecahan Wang Kertas (Optional Accordion) */}
                  {showDenomCalc && (
                    <div className="neu-inset-sm p-3 rounded-2xl space-y-2 animate-fadeIn">
                      <div className="text-[11px] font-bold text-stone-300 flex items-center justify-between">
                        <span>Kira Keping Wang Kertas:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setDenoms({ '100': 0, '50': 0, '20': 0, '10': 0, '5': 0, '1': 0, coin: 0 });
                            setShiftActualCashInput(0);
                          }}
                          className="text-[10px] text-stone-400 hover:text-rose-400"
                        >
                          Reset
                        </button>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {[
                          { key: '100', label: 'RM 100' },
                          { key: '50', label: 'RM 50' },
                          { key: '20', label: 'RM 20' },
                          { key: '10', label: 'RM 10' },
                          { key: '5', label: 'RM 5' },
                          { key: '1', label: 'RM 1' },
                        ].map((d) => (
                          <div key={d.key} className="flex items-center gap-1.5 bg-[#141210] p-1.5 rounded-xl border border-stone-800">
                            <span className="font-mono text-[10px] text-orange-400 w-12 font-bold">{d.label}</span>
                            <input
                              type="number"
                              min="0"
                              value={denoms[d.key] || ''}
                              onChange={(e) => updateDenom(d.key, parseInt(e.target.value) || 0)}
                              placeholder="0"
                              className="w-full bg-transparent text-white font-mono text-xs text-center focus:outline-none"
                            />
                          </div>
                        ))}
                        <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5 bg-[#141210] p-1.5 rounded-xl border border-stone-800">
                          <span className="font-mono text-[10px] text-amber-400 w-14 font-bold">Syiling RM</span>
                          <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={denoms['coin'] || ''}
                            onChange={(e) => updateDenom('coin', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="w-full bg-transparent text-white font-mono text-xs text-center focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Input Tunai Sebenar */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="neu-inset-sm p-3 rounded-2xl">
                      <span className="text-[10px] text-stone-400 block">Jangkaan Tunai Laci</span>
                      <span className="text-[10px] text-stone-500 block italic">(Float + Jualan Tunai)</span>
                      <span className="font-mono font-black text-sm sm:text-base text-white mt-1 block">
                        RM {metrics.expectedCash.toFixed(2)}
                      </span>
                    </div>

                    <div className="neu-inset-sm p-3 rounded-2xl">
                      <span className="text-[10px] text-stone-400 block">Tunai Sebenar Dikira</span>
                      <span className="text-[10px] text-stone-500 block italic">(Kira wang fizikal)</span>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="font-mono font-bold text-orange-400 text-xs">RM</span>
                        <input
                          type="number"
                          step="0.1"
                          value={shiftActualCashInput || ''}
                          onChange={(e) => setShiftActualCashInput(Number(e.target.value) || 0)}
                          className="w-full bg-transparent font-mono font-black text-sm sm:text-base text-emerald-400 focus:outline-none"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Penunjuk Varians / Beza */}
                  <div
                    className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between ${
                      diff === 0
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-400'
                        : diff < 0
                        ? 'bg-rose-950/40 border-rose-500/50 text-rose-400'
                        : 'bg-amber-950/40 border-amber-500/50 text-amber-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {diff === 0 ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : diff < 0 ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      ) : (
                        <Coins className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {diff === 0
                          ? 'Seimbang (Tally): Tunai fizikal tepat!'
                          : diff < 0
                          ? `Kurang Tunai: Fizikal kurang RM ${Math.abs(diff).toFixed(2)}`
                          : `Lebih Tunai: Fizikal lebih RM ${diff.toFixed(2)}`}
                      </span>
                    </div>
                    <span className="font-mono font-black text-sm">
                      {diff >= 0 ? '+' : ''}{diff.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* 3. Catatan Penutup */}
                <div className="space-y-1 pt-1 border-t border-stone-800/80">
                  <label className="text-stone-400 font-bold block text-xs">
                    Catatan Penutup (Pilihan):
                  </label>
                  <input
                    type="text"
                    value={shiftEndNotes}
                    onChange={(e) => setShiftEndNotes(e.target.value)}
                    placeholder="Cth: Tunai RM685 diserah ke peti keselamatan..."
                    className="w-full px-3 py-2.5 rounded-xl neu-inset-sm bg-transparent text-white placeholder-stone-500 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs"
                  />
                </div>
              </div>

              {/* Butang Tindakan Bawah */}
              <div className="grid grid-cols-2 gap-2 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={handlePrintOrCopyZReport}
                  className="py-3 rounded-2xl neu-btn font-bold text-xs text-stone-200 hover:text-white flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                  title="Salin ringkasan ke papan klip"
                >
                  <Copy className="w-3.5 h-3.5 text-orange-400" />
                  <span>Salin Slip Z</span>
                </button>

                <button
                  type="button"
                  onClick={handleEndShift}
                  disabled={isSubmittingShift}
                  className="py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-neu-orange border border-orange-400/40 active:scale-95 neu-btn-primary text-white hover:brightness-110 cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isSubmittingShift ? 'Menutup Syif...' : 'Sahkan Tutup Syif'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* MODAL SEJARAH SYIF (SHIFT HISTORY)                       */}
      {/* ======================================================== */}
      {shiftHistoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
          <div className="fixed inset-0 -z-10" onClick={() => setShiftHistoryModalOpen(false)} />
          <div className="w-full max-w-xl rounded-3xl p-4 sm:p-5 max-h-[85vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100 animate-fadeIn relative">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-stone-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                  <History className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">
                    Sejarah Syif Kaunter
                  </h3>
                  <span className="text-xs text-stone-400">
                    Rekod buka / tutup syif lepas
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShiftHistoryModalOpen(false)}
                className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1 shrink-0"
                title="Tutup"
              >
                <ChevronDown className="w-4 h-4 text-orange-400" />
              </button>
            </div>

            {/* List */}
            <div className="space-y-2.5 overflow-y-auto pr-1 max-h-[60vh] text-xs">
              {allShifts.length === 0 ? (
                <div className="text-center py-8 text-stone-500 text-xs">
                  Tiada rekod syif ditemui.
                </div>
              ) : (
                allShifts.map((s) => {
                  const sDate = new Date(s.startTime).toLocaleDateString('ms-MY', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  const sStart = new Date(s.startTime).toLocaleTimeString('ms-MY', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const sEnd = s.endTime
                    ? new Date(s.endTime).toLocaleTimeString('ms-MY', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Masih Aktif';

                  return (
                    <div
                      key={s.id}
                      className="p-3 rounded-2xl neu-inset-sm space-y-2 border border-stone-800/60"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-white text-xs">
                            {s.cashierName}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                              s.status === 'open'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-stone-800 text-stone-400'
                            }`}
                          >
                            {s.status === 'open' ? 'Aktif' : 'Tutup'}
                          </span>
                        </div>
                        <span className="text-stone-400 text-[11px] font-mono">
                          {sDate} • {sStart} - {sEnd}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1 text-[11px] pt-1 border-t border-stone-800/80">
                        <div>
                          <span className="text-stone-500 block text-[10px]">Float:</span>
                          <span className="font-mono font-bold text-stone-300">
                            RM {(s.startingFloat || 0).toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block text-[10px]">Tunai:</span>
                          <span className="font-mono font-bold text-emerald-400">
                            RM {(s.cashSales || 0).toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block text-[10px]">Jualan Kasar:</span>
                          <span className="font-mono font-bold text-orange-400">
                            RM {(s.totalSales || 0).toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block text-[10px]">Varians:</span>
                          <span
                            className={`font-mono font-bold ${
                              (s.cashDifference || 0) === 0
                                ? 'text-emerald-400'
                                : (s.cashDifference || 0) < 0
                                ? 'text-rose-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {(s.cashDifference || 0) >= 0 ? '+' : ''}
                            {(s.cashDifference || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {s.notes && (
                        <p className="text-[10px] text-stone-400 italic pt-0.5">
                          Nota: {s.notes}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL BIL SELESAI (UNTUK SEMAK / UBAH / VOID SELEPAS BAYAR) */}
      {/* ======================================================== */}
      {completedOrdersModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
          <div className="fixed inset-0 -z-10" onClick={() => setCompletedOrdersModalOpen(false)} />
          <div className="w-full max-w-xl rounded-3xl p-4 sm:p-5 max-h-[85vh] flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100 animate-fadeIn relative">
            <div className="flex items-center justify-between pb-2 border-b border-stone-800/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                  <Receipt className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">
                    Bil Selesai / Lunas
                  </h3>
                  <span className="text-xs text-stone-400">
                    Ketik bil untuk ubah item atau batalkan (PIN Pengurus)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompletedOrdersModalOpen(false)}
                className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white text-xs flex items-center gap-1 shrink-0"
                title="Tutup"
              >
                <ChevronDown className="w-4 h-4 text-orange-400" />
              </button>
            </div>

            <div className="space-y-2 overflow-y-auto pr-1 max-h-[60vh] text-xs">
              {liveOrders
                .filter((o) => o.isPaid && o.status !== 'cancelled')
                .map((ord) => (
                  <div
                    key={ord.id}
                    onClick={() => {
                      setCompletedOrdersModalOpen(false);
                      setIsEditingDetailOrder(false);
                      setSelectedDetailOrder(ord);
                    }}
                    className="p-3 rounded-2xl neu-inset-sm flex items-center justify-between gap-2 cursor-pointer hover:border-orange-500/50 border border-stone-800/60 active:scale-[0.99] transition-all"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-orange-400">
                          {ord.orderNumber}
                        </span>
                        <span className="font-bold text-white truncate">
                          {ord.type === 'dine_in'
                            ? `Meja ${ord.tableNumber}`
                            : ord.customerName || 'Bungkus'}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-400 mt-0.5 font-mono">
                        {ord.items.reduce((a, b) => a + b.quantity, 0)} item • {ord.paymentMethod.toUpperCase()} • {ord.createdAt}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-emerald-400 text-sm">
                        RM {ord.total.toFixed(2)}
                      </div>
                      <span className="text-[10px] text-amber-300 font-bold">
                        Ketik untuk Ubah / Void
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL PIN PENGURUS (UNTUK UBAH / VOID PESANAN)           */}
      {/* ======================================================== */}
      {managerPinModalOpen && pendingPinAction && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 animate-fadeIn">
          <div className="fixed inset-0 -z-10" onClick={() => setManagerPinModalOpen(false)} />
          <form
            onSubmit={handleVerifyManagerPin}
            className="w-full max-w-sm rounded-3xl p-4 sm:p-5 flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] text-stone-100 animate-fadeIn relative"
          >
            <div className="flex items-center justify-between pb-2 border-b border-stone-800/80">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-neu-orange shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">
                    {pendingPinAction.type === 'void_order'
                      ? 'Pengesahan Void Pesanan'
                      : 'Pengesahan Ubah Pesanan'}
                  </h3>
                  <span className="text-[11px] text-stone-400 font-mono">
                    {pendingPinAction.order.orderNumber}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setManagerPinModalOpen(false)}
                className="p-1.5 rounded-full neu-btn text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="text-stone-300 font-bold block">
                Masukkan PIN Pengurus (4-Digit):
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={managerPinInput}
                onChange={(e) => {
                  setManagerPinInput(e.target.value);
                  setManagerPinError('');
                }}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-2xl neu-inset-sm bg-transparent text-center font-mono text-2xl tracking-[0.5em] text-white focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
              {managerPinError && (
                <p className="text-rose-400 text-xs font-bold text-center">
                  {managerPinError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setManagerPinModalOpen(false)}
                className="py-3 rounded-2xl neu-btn font-bold text-xs text-stone-300 active:scale-95"
              >
                Batal
              </button>
              <button
                type="submit"
                className={`py-3 rounded-2xl font-black text-xs text-white active:scale-95 shadow-md ${
                  pendingPinAction.type === 'void_order'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'neu-btn-primary shadow-neu-orange'
                }`}
              >
                {pendingPinAction.type === 'void_order' ? 'Sahkan Void' : 'Sahkan PIN'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
