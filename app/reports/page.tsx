'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Calculator,
  Printer,
  Calendar,
  ShieldAlert,
  Lock,
  RefreshCw,
  Clock,
  CheckCircle2,
  Flame,
  Receipt,
} from 'lucide-react';
import { useAuthRole } from '@/components/AuthRoleContext';
import { Order, PosShift } from '@/lib/types';

function toLocalDateKey(isoOrStr?: string): string | null {
  if (!isoOrStr) return null;
  const d = new Date(isoOrStr);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD in local timezone
}

export default function ReportsPage() {
  const { role, isInitialized, setShowAuthModal } = useAuthRole();
  const [selectedMeat, setSelectedMeat] = useState<'ayam' | 'daging' | 'kambing'>('ayam');

  // Live data state
  const [orders, setOrders] = useState<Order[]>([]);
  const [shifts, setShifts] = useState<PosShift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<'date' | 'all'>('date');
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    new Date().toLocaleDateString('en-CA')
  );

  // Interactive Cost Breakdown state
  const [rawMeatCostPerKg, setRawMeatCostPerKg] = useState<number>(13.5);
  const [yieldPercent, setYieldPercent] = useState<number>(91.5);
  const [marinadeCostPerStick] = useState<number>(0.12);
  const [bambooSkewerCost] = useState<number>(0.02);
  const [pieceRateWage] = useState<number>(0.08);
  const [charcoalCostPerStick] = useState<number>(0.06);

  const fetchReportData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [ordRes, shiftRes] = await Promise.all([
        fetch('/api/orders', { cache: 'no-store' }),
        fetch('/api/shifts', { cache: 'no-store' }),
      ]);
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        if (Array.isArray(ordData.orders)) {
          setOrders(ordData.orders);
        }
      }
      if (shiftRes.ok) {
        const shiftData = await shiftRes.json();
        if (Array.isArray(shiftData.allShifts)) {
          setShifts(shiftData.allShifts);
        }
      }
    } catch (e) {
      console.error('Failed to load report data:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  // Kiraan Metrik Jualan Sebenar (Live Z-Report)
  const reportStats = useMemo(() => {
    const filteredPaidOrders = orders.filter((o) => {
      if (!o.isPaid || o.status === 'cancelled') return false;
      if (filterMode === 'all') return true;
      const dateKey = toLocalDateKey(o.completedAt);
      return dateKey === selectedDate;
    });

    const unpaidOpenOrders = orders.filter(
      (o) => !o.isPaid && o.status !== 'cancelled' && o.status !== 'completed'
    );

    const cashOrders = filteredPaidOrders.filter((o) => o.paymentMethod === 'cash');
    const qrOrders = filteredPaidOrders.filter((o) => o.paymentMethod === 'duitnow_qr');
    const cardOrders = filteredPaidOrders.filter((o) => o.paymentMethod === 'card');

    const cashSales = cashOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const qrSales = qrOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const cardSales = cardOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const totalSales = cashSales + qrSales + cardSales;

    // Kira jumlah cucuk sate terjual & item terlaris
    let sataySticksSold = 0;
    const itemMap = new Map<string, { name: string; qty: number; revenue: number }>();

    for (const ord of filteredPaidOrders) {
      for (const it of ord.items || []) {
        const qty = Number(it.quantity) || 0;
        const rev = (Number(it.price) || 0) * qty;
        const lower = (it.name || '').toLowerCase();

        if (it.station === 'grill' || (lower.includes('sate') && !lower.includes('ketupat'))) {
          sataySticksSold += qty;
        }

        const existing = itemMap.get(it.name);
        if (existing) {
          existing.qty += qty;
          existing.revenue += rev;
        } else {
          itemMap.set(it.name, { name: it.name, qty, revenue: rev });
        }
      }
    }

    const topItems = Array.from(itemMap.values()).sort((a, b) => b.revenue - a.revenue);

    const filteredShifts = shifts.filter((s) => {
      if (filterMode === 'all') return true;
      return toLocalDateKey(s.startTime) === selectedDate;
    });

    const totalStartingFloat = filteredShifts.reduce(
      (sum, s) => sum + (Number(s.startingFloat) || 0),
      0
    );

    const totalUnpaidAmount = unpaidOpenOrders.reduce(
      (sum, o) => sum + (Number(o.total) || 0),
      0
    );

    return {
      filteredPaidOrders,
      cashOrdersCount: cashOrders.length,
      qrOrdersCount: qrOrders.length,
      cardOrdersCount: cardOrders.length,
      cashSales,
      qrSales,
      cardSales,
      totalSales,
      sataySticksSold,
      topItems,
      filteredShifts,
      totalStartingFloat,
      unpaidOpenCount: unpaidOpenOrders.length,
      totalUnpaidAmount,
    };
  }, [orders, shifts, filterMode, selectedDate]);

  // Computations for Cost-Per-Stick Simulator
  const netKgPer1000g = 1000 * (yieldPercent / 100);
  const sticksPerKg = netKgPer1000g / 25;
  const meatCostPerStick = sticksPerKg > 0 ? rawMeatCostPerKg / sticksPerKg : 0;
  const totalCostPerStick =
    meatCostPerStick +
    marinadeCostPerStick +
    bambooSkewerCost +
    pieceRateWage +
    charcoalCostPerStick;

  const sellingPrice =
    selectedMeat === 'ayam' ? 1.3 : selectedMeat === 'daging' ? 1.6 : 2.0;
  const grossProfitPerStick = sellingPrice - totalCostPerStick;
  const marginPercent =
    sellingPrice > 0 ? ((grossProfitPerStick / sellingPrice) * 100).toFixed(1) : '0';

  const formattedSelectedDate = useMemo(() => {
    if (filterMode === 'all') return 'Semua Rekod Tersimpan';
    const d = new Date(`${selectedDate}T00:00:00`);
    if (isNaN(d.getTime())) return selectedDate;
    return d.toLocaleDateString('ms-MY', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [filterMode, selectedDate]);

  // Role Access Guard: Only Executive / Manager can see Executive Reports
  if (isInitialized && role !== 'executive') {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-4">
        <div className="bg-stone-900 border-2 border-rose-600/70 rounded-2xl p-6 sm:p-8 max-w-md w-full text-center space-y-4 shadow-2xl animate-fadeIn">
          <div className="w-16 h-16 rounded-2xl bg-rose-950/90 border border-rose-500/50 flex items-center justify-center text-rose-400 mx-auto shadow-inner">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">Laporan Eksekutif Terhad</h2>
            <p className="text-xs sm:text-sm text-stone-300 mt-1.5 leading-relaxed">
              Hanya <strong>Pengurus / Eksekutif</strong> dengan kebenaran khas yang dibenarkan melihat Laporan Jualan Z-Report, margin keuntungan, dan kos sulit se-cucuk sate.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="w-full py-3 rounded-xl font-black text-xs sm:text-sm bg-gradient-to-r from-orange-600 via-amber-600 to-orange-600 hover:from-orange-500 text-white shadow-lg active:scale-95 flex items-center justify-center gap-2 border border-orange-400 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Log Masuk Eksekutif (PIN: 1990)</span>
            </button>
            <Link
              href="/pos"
              className="w-full py-2.5 rounded-xl font-bold text-xs bg-stone-950 hover:bg-stone-850 text-stone-300 border border-stone-800 text-center block active:scale-95"
            >
              Kembali ke POS Kaunter
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-900 to-orange-950/60 border border-orange-900/40 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-600 text-white uppercase">
              Data Langsung (Live)
            </span>
            <span className="text-xs text-stone-400 font-mono">Penutup Harian &amp; Kos Se-Cucuk</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">
            Laporan Jualan (Z-Report) &amp; Analisis Kos Sate
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 mt-1 max-w-xl">
            Ringkasan jualan harian terus daripada POS &amp; rekod syif, pecahan tunai/QR/kad, serta kalkulator untung bersih se-cucuk sate.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={fetchReportData}
            disabled={isLoading}
            className="px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
          >
            <RefreshCw className={`w-4 h-4 text-orange-400 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Segar Semula</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md cursor-pointer active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Z-Report</span>
          </button>
        </div>
      </div>

      {/* Daily Settlement (Z-Report) Live Snapshot */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-3">
          <div>
            <h2 className="font-extrabold text-base text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-400" />
              Penyata Z-Report Harian
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Tempoh: <strong className="text-stone-200">{formattedSelectedDate}</strong> • Cawangan Pulau Indah
            </p>
          </div>

          {/* Penapis Tarikh (KISS) */}
          <div className="flex items-center gap-2 flex-wrap print:hidden">
            <div className="flex items-center bg-stone-950 p-1 rounded-xl border border-stone-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setFilterMode('date');
                  setSelectedDate(new Date().toLocaleDateString('en-CA'));
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterMode === 'date'
                    ? 'bg-orange-600 text-white'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                Ikut Tarikh
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-orange-600 text-white'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                Semua Rekod
              </button>
            </div>

            {filterMode === 'date' && (
              <div className="flex items-center gap-1.5 bg-stone-950 px-2.5 py-1.5 rounded-xl border border-stone-800 text-xs">
                <Calendar className="w-3.5 h-3.5 text-orange-400" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-stone-200 font-mono text-xs focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* 4 Kad Utama */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="bg-stone-950 p-3.5 rounded-xl border border-stone-800">
            <span className="text-xs text-stone-400 block">Jualan Tunai (Laci):</span>
            <div className="text-xl font-black text-white font-mono mt-1">
              RM {reportStats.cashSales.toFixed(2)}
            </div>
            <span className="text-[10px] text-stone-400">
              {reportStats.cashOrdersCount} transaksi • Float: RM {reportStats.totalStartingFloat.toFixed(2)}
            </span>
          </div>

          <div className="bg-stone-950 p-3.5 rounded-xl border border-stone-800">
            <span className="text-xs text-stone-400 block">DuitNow QR Bank:</span>
            <div className="text-xl font-black text-rose-400 font-mono mt-1">
              RM {reportStats.qrSales.toFixed(2)}
            </div>
            <span className="text-[10px] text-stone-400">
              {reportStats.qrOrdersCount} transaksi QR
            </span>
          </div>

          <div className="bg-stone-950 p-3.5 rounded-xl border border-stone-800">
            <span className="text-xs text-stone-400 block">Terminal Kad / PayWave:</span>
            <div className="text-xl font-black text-sky-400 font-mono mt-1">
              RM {reportStats.cardSales.toFixed(2)}
            </div>
            <span className="text-[10px] text-stone-400">
              {reportStats.cardOrdersCount} transaksi kad
            </span>
          </div>

          <div className="bg-gradient-to-br from-orange-950/60 to-stone-950 p-3.5 rounded-xl border border-orange-900/50">
            <span className="text-xs text-orange-300 block font-semibold">Jumlah Jualan Dibayar:</span>
            <div className="text-2xl font-black text-orange-400 font-mono mt-1">
              RM {reportStats.totalSales.toFixed(2)}
            </div>
            <span className="text-[10px] text-emerald-400 font-bold">
              {reportStats.filteredPaidOrders.length} bil selesai • {reportStats.sataySticksSold} cucuk sate
            </span>
          </div>
        </div>

        {/* Amaran Bil Belum Bayar (Meja Aktif) */}
        {reportStats.unpaidOpenCount > 0 && (
          <div className="bg-amber-950/30 border border-amber-600/40 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-300">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                Terdapat <strong>{reportStats.unpaidOpenCount} pesanan aktif</strong> yang masih belum dibayar di kaunter.
              </span>
            </div>
            <span className="font-mono font-black text-amber-400 shrink-0">
              RM {reportStats.totalUnpaidAmount.toFixed(2)}
            </span>
          </div>
        )}

        {/* Rekod Syif & Item Terlaris */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          {/* Rekod Syif Kaunter */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-orange-400" />
                <span>Rekod Syif Kaunter ({reportStats.filteredShifts.length})</span>
              </h3>
            </div>

            {reportStats.filteredShifts.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                Tiada rekod syif untuk tempoh ini.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {reportStats.filteredShifts.map((sh) => {
                  const diff = Number(sh.cashDifference || 0);
                  return (
                    <div
                      key={sh.id}
                      className="p-2.5 rounded-xl bg-stone-900 border border-stone-800 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{sh.cashierName}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              sh.status === 'open'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-stone-800 text-stone-400'
                            }`}
                          >
                            {sh.status === 'open' ? 'Sedang Aktif' : 'Ditutup'}
                          </span>
                        </div>
                        <span className="text-[11px] text-stone-400 font-mono">
                          {new Date(sh.startTime).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {sh.endTime
                            ? ` - ${new Date(sh.endTime).toLocaleTimeString('en-GB', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-stone-400">
                        <span>
                          Float: <strong className="text-stone-200 font-mono">RM {(sh.startingFloat || 0).toFixed(2)}</strong>
                        </span>
                        <span>
                          Jualan: <strong className="text-orange-400 font-mono">RM {(sh.totalSales || 0).toFixed(2)}</strong>
                        </span>
                        {sh.status === 'closed' && (
                          <span
                            className={`font-mono font-bold ${
                              diff === 0
                                ? 'text-emerald-400'
                                : diff < 0
                                ? 'text-rose-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {diff === 0 ? 'Tally ✓' : `${diff > 0 ? '+' : ''}RM ${diff.toFixed(2)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ringkasan Item Terlaris */}
          <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-400" />
                <span>Ringkasan Item Terjual ({reportStats.topItems.length})</span>
              </h3>
            </div>

            {reportStats.topItems.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                Belum ada jualan dibayar untuk tempoh ini.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {reportStats.topItems.map((it) => (
                  <div
                    key={it.name}
                    className="flex items-center justify-between p-2 rounded-lg bg-stone-900 border border-stone-800/80 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="font-semibold text-stone-200 truncate">{it.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono">
                      <span className="text-stone-400">{it.qty}x</span>
                      <span className="font-bold text-orange-400">RM {it.revenue.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* True Cost-Per-Stick Simulator */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-3">
          <div>
            <h2 className="font-extrabold text-base text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-400" />
              Kalkulator Kos Sebenar Se-Cucuk Sate (Cost Per Stick)
            </h2>
            <p className="text-xs text-stone-400">
              Kira margin keuntungan sebenar selepas mengambil kira susut daging, upah lidi, rempah dan arang.
            </p>
          </div>

          <div className="flex gap-2">
            {[
              { id: 'ayam', label: 'Sate Ayam (RM 1.30)' },
              { id: 'daging', label: 'Sate Lembu (RM 1.60)' },
              { id: 'kambing', label: 'Sate Kambing (RM 2.00)' },
            ].map((meat) => (
              <button
                key={meat.id}
                onClick={() => {
                  setSelectedMeat(meat.id as any);
                  if (meat.id === 'ayam') setRawMeatCostPerKg(13.5);
                  if (meat.id === 'daging') setRawMeatCostPerKg(32.0);
                  if (meat.id === 'kambing') setRawMeatCostPerKg(42.0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedMeat === meat.id
                    ? 'bg-amber-600 text-stone-950 font-black'
                    : 'bg-stone-950 text-stone-400 hover:text-white'
                }`}
              >
                {meat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sliders and Input Controls */}
          <div className="lg:col-span-7 space-y-3.5 text-xs">
            <div>
              <div className="flex justify-between text-stone-300 font-semibold mb-1">
                <span>Harga Belian Daging Mentah per kg:</span>
                <span className="font-mono text-amber-400">RM {rawMeatCostPerKg.toFixed(2)}/kg</span>
              </div>
              <input
                type="range"
                min="10"
                max="50"
                step="0.5"
                value={rawMeatCostPerKg}
                onChange={(e) => setRawMeatCostPerKg(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-stone-300 font-semibold mb-1">
                <span>Kadar Hasil Trimming Daging (Yield %):</span>
                <span className="font-mono text-emerald-400">{yieldPercent}%</span>
              </div>
              <input
                type="range"
                min="70"
                max="98"
                step="0.5"
                value={yieldPercent}
                onChange={(e) => setYieldPercent(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-stone-950 p-2.5 rounded-lg border border-stone-800">
                <span className="text-stone-400 block mb-1">Rempah &amp; Perapan:</span>
                <span className="font-mono font-bold text-stone-200">RM {marinadeCostPerStick.toFixed(2)} / lidi</span>
              </div>
              <div className="bg-stone-950 p-2.5 rounded-lg border border-stone-800">
                <span className="text-stone-400 block mb-1">Lidi Buluh Tebal:</span>
                <span className="font-mono font-bold text-stone-200">RM {bambooSkewerCost.toFixed(2)} / lidi</span>
              </div>
              <div className="bg-stone-950 p-2.5 rounded-lg border border-stone-800">
                <span className="text-stone-400 block mb-1">Upah Mencucuk (Piece-rate):</span>
                <span className="font-mono font-bold text-stone-200">RM {pieceRateWage.toFixed(2)} / lidi</span>
              </div>
              <div className="bg-stone-950 p-2.5 rounded-lg border border-stone-800">
                <span className="text-stone-400 block mb-1">Arang Kayu Bakau:</span>
                <span className="font-mono font-bold text-stone-200">RM {charcoalCostPerStick.toFixed(2)} / lidi</span>
              </div>
            </div>
          </div>

          {/* Visual Profit & Margin Result Card */}
          <div className="lg:col-span-5 bg-stone-950 border border-stone-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-xs text-stone-400 font-bold uppercase tracking-wider block mb-2">
                Rumusan Margin Bersih Se-Cucuk
              </span>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-stone-300">
                  <span>Kos Daging Sebenar (25g):</span>
                  <span className="font-mono font-bold text-stone-100">RM {meatCostPerStick.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-stone-300">
                  <span>Bahan Tambahan (Perap+Lidi+Arang+Upah):</span>
                  <span className="font-mono font-bold text-stone-100">
                    RM {(marinadeCostPerStick + bambooSkewerCost + pieceRateWage + charcoalCostPerStick).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-200 font-bold pt-2 border-t border-stone-800">
                  <span>Jumlah Kos Sebenar Se-Cucuk:</span>
                  <span className="font-mono text-base text-rose-400">RM {totalCostPerStick.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-stone-200 font-bold">
                  <span>Harga Jualan Semasa:</span>
                  <span className="font-mono text-base text-white">RM {sellingPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-950/60 to-stone-900 border border-emerald-900/50 rounded-xl p-3 text-center">
              <span className="text-[11px] text-emerald-300 block font-semibold">Keuntungan Kasar Se-Cucuk</span>
              <div className="text-2xl font-black text-emerald-400 font-mono my-0.5">
                RM {grossProfitPerStick.toFixed(2)}
              </div>
              <span className="text-xs text-stone-300 font-bold">
                Margin: <strong className="text-emerald-400">{marginPercent}%</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
