'use client';

// Nipah Satay Kitchen Display System - Versi Asal Stabil (Reverted)
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  Flame, 
  CookingPot, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Volume2, 
  VolumeX,
  Coffee,
  Check,
  Database,
  Bell,
  Utensils,
  Filter,
  History,
  Undo2,
  ChevronDown,
  ChevronUp,
  Sparkles
} from 'lucide-react';
import { INITIAL_ORDERS, INITIAL_STATIONS } from '@/lib/data';
import { Order, KitchenStation, OrderItem } from '@/lib/types';

// Audio Context singleton for reliable cross-browser playback
let sharedAudioCtx: AudioContext | null = null;
const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioContextClass();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
};

// Pure JavaScript Base64 WAV Dual-Engine Audio Chime (22050Hz, 16-bit PCM)
let cachedChimeUri: string | null = null;
function getChimeDataUri(): string {
  if (cachedChimeUri) return cachedChimeUri;
  try {
    const sampleRate = 22050;
    const duration = 0.55;
    const totalSamples = Math.floor(sampleRate * duration);
    const buffer = new ArrayBuffer(44 + totalSamples * 2);
    const view = new DataView(buffer);

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + totalSamples * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // Mono channel
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, totalSamples * 2, true);

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;
      if (t >= 0 && t < 0.22) {
        sample += 0.35 * Math.sin(2 * Math.PI * 587.33 * t) * Math.exp(-t * 12);
      }
      if (t >= 0.1 && t < 0.38) {
        sample += 0.4 * Math.sin(2 * Math.PI * 880 * t) * Math.exp(-(t - 0.1) * 10);
      }
      if (t >= 0.22) {
        sample += 0.45 * Math.sin(2 * Math.PI * 1174.66 * t) * Math.exp(-(t - 0.22) * 7);
      }
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF, true);
    }

    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    cachedChimeUri = 'data:audio/wav;base64,' + btoa(binary);
    return cachedChimeUri;
  } catch {
    return '';
  }
}

// Audio Synthesizers via Web Audio API + HTML5 Audio Dual Engine
const playAudioTone = (type: 'strike' | 'bump' | 'reset' | 'new_order') => {
  // Enjin 1: HTML5 Audio dengan fail WAV terbina
  if (type === 'new_order') {
    try {
      const uri = getChimeDataUri();
      if (uri) {
        const audio = new Audio(uri);
        audio.volume = 0.85;
        audio.play().catch(() => {});
      }
    } catch {}
  }

  // Enjin 2: Web Audio API Oscillator
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (type === 'new_order') {
      // Crisp 3-stage kitchen incoming ticket chime (D5 -> A5 -> D6)
      // Melodic, punchy & highly audible in busy kitchen environments
      const now = ctx.currentTime;
      const notes = [
        { freq: 587.33, start: 0, dur: 0.22, vol: 0.35 },    // D5
        { freq: 880.00, start: 0.12, dur: 0.25, vol: 0.4 },   // A5
        { freq: 1174.66, start: 0.26, dur: 0.65, vol: 0.45 }, // D6 (high bell ring)
      ];

      notes.forEach(({ freq, start, dur, vol }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(vol, now + start);
        gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + start);
        osc.stop(now + start + dur);
      });
    } else if (type === 'strike') {
      // Crisp mechanical check tick (587Hz -> 880Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(659.25, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'bump') {
      // Resonant double kitchen order-up bell (880Hz & 1760Hz chime)
      const now = ctx.currentTime;
      [880, 1318.5, 1760].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.25, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.5);
      });
    } else if (type === 'reset') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch {
    // Audio context suspended or blocked by user gesture policy
  }
};

// Calculate elapsed time from order creation timestamp
function getElapsedSeconds(createdAt: string): number {
  if (!createdAt) return 0;
  try {
    let orderTime: number;
    // Format HH:MM:SS or HH:MM
    if (/^\d{1,2}:\d{2}(:\d{2})?/.test(createdAt.trim())) {
      const parts = createdAt.trim().split(':');
      const now = new Date();
      const orderDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        parseInt(parts[0], 10),
        parseInt(parts[1], 10),
        parseInt(parts[2] || '0', 10)
      );
      if (orderDate.getTime() > now.getTime() + 60000) {
        orderDate.setDate(orderDate.getDate() - 1);
      }
      orderTime = orderDate.getTime();
    } else {
      const parsed = new Date(createdAt).getTime();
      orderTime = isNaN(parsed) ? Date.now() : parsed;
    }
    const diff = Math.max(0, Date.now() - orderTime);
    return Math.floor(diff / 1000);
  } catch {
    return 0;
  }
}

// Format seconds into MM:SS
function formatTimerDisplay(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}:${pad(remMins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

// Parse modifiers and special requests from notes
function parseNotes(notes?: string) {
  if (!notes || !notes.trim()) {
    return { modifiers: [], specialRequest: null };
  }

  const raw = notes.trim();
  const modifiers: string[] = [];

  // Extract bracketed text e.g. [Panas Segar], [Kuah Asing]
  const brackets = raw.match(/\[(.*?)\]/g);
  if (brackets) {
    brackets.forEach((b) => {
      const cleaned = b.replace(/[\[\]]/g, '').trim();
      if (cleaned) modifiers.push(cleaned);
    });
  }

  // Extract non-bracketed parts
  const nonBracket = raw.replace(/\[.*?\]/g, '').trim();
  let specialRequest: string | null = null;

  if (nonBracket) {
    const parts = nonBracket.split(/[,;•]/).map((p) => p.trim()).filter(Boolean);
    parts.forEach((p) => {
      if (!modifiers.includes(p)) {
        modifiers.push(p);
      }
    });
    specialRequest = nonBracket;
  }

  return { modifiers, specialRequest };
}

export default function KitchenKdsPage() {
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [stations, setStations] = useState<KitchenStation[]>(INITIAL_STATIONS);
  const [activeStation, setActiveStation] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'active' | 'completed'>('active');
  const [isDbLive, setIsDbLive] = useState(false);
  const [lastSynced, setLastSynced] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dynamic Island Morph state: collapsed by default on mobile for maximum ticket visibility
  const [islandExpanded, setIslandExpanded] = useState(false);

  // Live timer tick every second for real-time cooking timer
  const [, setTimerTick] = useState(0);
  useEffect(() => {
    const ticker = setInterval(() => {
      setTimerTick((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  // Close island on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIslandExpanded(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Tap-to-strike sub-item state (persisted in localStorage)
  const [struckItems, setStruckItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem('nipah_kds_struck_items');
      if (saved) {
        setStruckItems(JSON.parse(saved));
      }
      // Bunyi KDS sentiasa aktif secara lalai (DEFAULT ON) setiap kali refresh
      setSoundEnabled(true);
      localStorage.setItem('nipah_kds_sound', 'true');
    } catch {}
  }, []);

  const saveStruckItems = useCallback((next: Record<string, boolean>) => {
    setStruckItems(next);
    try {
      localStorage.setItem('nipah_kds_struck_items', JSON.stringify(next));
    } catch {}
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setIslandExpanded(false);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Tracking pesanan untuk notifikasi audio pesanan baru
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Buka kunci (unlock) Web Audio API & HTML5 Audio pada sentuhan/interaksi pertama pengguna
  useEffect(() => {
    const unlockAudio = () => {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      try {
        const uri = getChimeDataUri();
        if (uri) {
          const dummy = new Audio(uri);
          dummy.volume = 0.001;
          dummy.play().then(() => {
            dummy.pause();
            dummy.currentTime = 0;
          }).catch(() => {});
        }
      } catch {}
    };

    const events = ['click', 'touchstart', 'touchend', 'pointerdown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, unlockAudio, { once: true, passive: true }));
    return () => {
      events.forEach((evt) => window.removeEventListener(evt, unlockAudio));
    };
  }, []);

  // Fetch orders and dynamic stations
  const fetchOrdersAndStations = useCallback(async () => {
    try {
      // 1. Fetch Orders
      const res = await fetch('/api/orders', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          const incomingOrders: Order[] = data.orders;

          // Semak sama ada ada pesanan baharu yang baru masuk dapur
          if (!isFirstLoadRef.current) {
            const newOrders = incomingOrders.filter(
              (o) => !knownOrderIdsRef.current.has(o.id) && o.status !== 'completed' && o.status !== 'cancelled'
            );

            if (newOrders.length > 0) {
              if (soundEnabledRef.current) {
                playAudioTone('new_order');
              }
              const firstNum = newOrders[0].orderNumber.startsWith('#')
                ? newOrders[0].orderNumber
                : `#${newOrders[0].orderNumber}`;
              const moreCount = newOrders.length > 1 ? ` (+${newOrders.length - 1})` : '';
              showToast(`🔔 Pesanan Baru ${firstNum}${moreCount} Masuk Dapur!`);
            }
          }

          // Catat set ID pesanan terkini
          const currentIds = new Set<string>();
          incomingOrders.forEach((o) => currentIds.add(o.id));
          knownOrderIdsRef.current = currentIds;
          isFirstLoadRef.current = false;

          setOrders(incomingOrders);
        }
        setIsDbLive(Boolean(data.isDbConnected));
        setLastSynced(new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }

      // 2. Fetch Stations
      const stRes = await fetch('/api/stations', { cache: 'no-store' });
      if (stRes.ok) {
        const stData = await stRes.json();
        if (Array.isArray(stData.stations) && stData.stations.length > 0) {
          setStations(stData.stations);
        }
      }
    } catch {
      // Retain offline state on hiccup
    }
  }, []);

  useEffect(() => {
    fetchOrdersAndStations();
    const interval = setInterval(fetchOrdersAndStations, 4000);
    return () => clearInterval(interval);
  }, [fetchOrdersAndStations]);

  // Pantau saluran pantas antara tab (BroadcastChannel)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      const bc = new BroadcastChannel('nipah_kds_channel');
      bc.onmessage = (event) => {
        if (event.data?.type === 'NEW_ORDER') {
          fetchOrdersAndStations();
        }
      };
      return () => {
        bc.close();
      };
    } catch {}
  }, [fetchOrdersAndStations]);

  // Toggle sub-item triage strike
  const handleToggleStrike = (orderId: string, itemIdx: number) => {
    const key = `${orderId}-${itemIdx}`;
    const nextStruck = !struckItems[key];
    const updated = { ...struckItems, [key]: nextStruck };
    saveStruckItems(updated);

    if (soundEnabled && nextStruck) {
      playAudioTone('strike');
    }
  };

  // Toggle station group strike (tandakan semua item dalam 1 kad stesen sekali gus)
  const handleToggleStationGroup = (orderId: string, itemIndices: number[]) => {
    const allStruck = itemIndices.every((idx) => Boolean(struckItems[`${orderId}-${idx}`]));
    const nextState = !allStruck;
    const updated = { ...struckItems };
    itemIndices.forEach((idx) => {
      updated[`${orderId}-${idx}`] = nextState;
    });
    saveStruckItems(updated);

    if (soundEnabled && nextState) {
      playAudioTone('strike');
    }
  };

  // Bump Order (Order Up!)
  const handleBumpOrder = async (orderId: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    if (soundEnabled) {
      playAudioTone('bump');
    }

    // Optimistic UI update
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'completed' } : o))
    );

    // Clean up struck keys for this order
    const cleaned = { ...struckItems };
    targetOrder.items.forEach((_, idx) => {
      delete cleaned[`${orderId}-${idx}`];
    });
    saveStruckItems(cleaned);

    const cleanNum = targetOrder.orderNumber.startsWith('#')
      ? targetOrder.orderNumber
      : `#${targetOrder.orderNumber}`;
    showToast(`Tiket ${cleanNum} telah di-BUMP (Order Up)!`);

    // Sync to API & DB
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });
    } catch (e) {
      console.error('Failed to bump order:', e);
    }
  };

  // Undo Bump (Return completed ticket back to cooking queue)
  const handleUndoBump = async (orderId: string) => {
    if (soundEnabled) {
      playAudioTone('reset');
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cooking' } : o))
    );
    showToast(`↩️ Tiket dikembalikan ke paparan aktif`);

    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cooking' }),
      });
    } catch (e) {
      console.error('Failed to undo bump:', e);
    }
  };

  // Skewer aggregator for Pitmaster Queue - sentiasa senaraikan Ayam, Daging, Kambing & Perut
  const skewerSummary = useMemo(() => {
    const acc: Record<string, number> = {
      'Sate Ayam': 0,
      'Sate Daging': 0,
      'Sate Kambing': 0,
      'Sate Perut': 0,
    };
    orders.forEach((order) => {
      if (order.status === 'completed' || order.status === 'cancelled') return;
      order.items
        .filter((i) => i.station === 'grill' || i.station === 'arang')
        .forEach((item) => {
          let matched = false;
          for (const key of ['Sate Ayam', 'Sate Daging', 'Sate Kambing', 'Sate Perut']) {
            if (item.name.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(item.name.toLowerCase())) {
              acc[key] = (acc[key] || 0) + item.quantity;
              matched = true;
              break;
            }
          }
          if (!matched) {
            acc[item.name] = (acc[item.name] || 0) + item.quantity;
          }
        });
    });
    return acc;
  }, [orders]);

  const totalGrillSticks = Object.values(skewerSummary).reduce((a, b) => a + b, 0);

  // Semak sama ada stesen Arang atau Semua Stesen sedang dipilih
  const isGrillStationActive = useMemo(() => {
    return activeStation === 'all' || activeStation === 'grill' || activeStation === 'arang';
  }, [activeStation]);

  // Filter orders based on activeStation and viewMode
  const activeOrders = useMemo(() => {
    return orders.filter((o) => {
      if (viewMode === 'active') {
        if (o.status === 'completed' || o.status === 'cancelled') return false;
      } else {
        if (o.status !== 'completed') return false;
      }

      if (activeStation === 'all') return true;

      // Filter by station
      return o.items.some((i) => {
        const itemStation = i.station || 'grill';
        return itemStation === activeStation;
      });
    });
  }, [orders, viewMode, activeStation]);

  // Compute station item counts for pill badges
  const stationCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    orders
      .filter((o) => o.status !== 'completed' && o.status !== 'cancelled')
      .forEach((order) => {
        counts.all += 1;
        const seenStations = new Set<string>();
        order.items.forEach((item) => {
          const st = item.station || 'grill';
          seenStations.add(st);
        });
        seenStations.forEach((st) => {
          counts[st] = (counts[st] || 0) + 1;
        });
      });
    return counts;
  }, [orders]);

  // Active Station Metadata
  const activeStationObj = useMemo(() => {
    if (activeStation === 'all') {
      return { id: 'all', name: 'Semua', label: 'SEMUA', icon: '🍽️' };
    }
    const found = stations.find((s) => s.id === activeStation);
    return found || { id: activeStation, name: activeStation, label: activeStation.toUpperCase(), icon: '🍳' };
  }, [activeStation, stations]);

  // Urgent (> 15m) orders count
  const urgentOrdersCount = useMemo(() => {
    return activeOrders.filter((o) => getElapsedSeconds(o.createdAt) >= 900).length;
  }, [activeOrders]);

  return (
    <div className="space-y-3 pb-16 text-stone-100 max-w-[1600px] mx-auto relative">
      {/* ======================================================== */}
      {/* 1. DYNAMIC ISLAND MORPH (Persis POS Nipah Satay)         */}
      {/* ======================================================== */}
      <div className="sticky top-16 z-30 max-w-xl mx-auto w-full px-2 select-none flex justify-center transition-all duration-300">
        {toastMessage ? (
          /* ---------------------------------------------------- */
          /* DYNAMIC ISLAND TOAST MORPH (Notifikasi Persis POS)   */
          /* ---------------------------------------------------- */
          <div
            onClick={() => {
              setToastMessage(null);
            }}
            className="cursor-pointer rounded-full px-5 py-2 sm:py-2.5 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-600 border border-orange-400 shadow-[0_4px_22px_rgba(234,88,12,0.6)] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-300 transform scale-100 animate-fadeIn hover:brightness-110 active:scale-95 max-w-md mx-auto"
            title="Ketik untuk tutup notifikasi"
          >
            <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        ) : !islandExpanded ? (
          /* ---------------------------------------------------- */
          /* COLLAPSED DYNAMIC ISLAND CAPSULE (Persis POS)        */
          /* ---------------------------------------------------- */
          <div
            className="dynamic-island-top w-full rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 shadow-2xl transition-all duration-300"
          >
            {/* Kiri: Stesen Aktif Pill */}
            <button
              type="button"
              onClick={() => setIslandExpanded(true)}
              className="px-3 py-1.5 rounded-full neu-btn text-orange-400 text-xs font-black flex items-center gap-1.5 active:scale-95 shrink-0 cursor-pointer hover:text-white transition-all"
              title="Tukar stesen dapur"
            >
              <span className="text-sm">{activeStationObj.icon}</span>
              <span className="truncate max-w-[90px] sm:max-w-none">{activeStationObj.name}</span>
              <span className="bg-black/40 text-stone-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                {stationCounts[activeStation] || 0}
              </span>
            </button>

            {/* Tengah: Status Tiket Aktif / Selesai */}
            <div
              onClick={() => setIslandExpanded(true)}
              className="px-3.5 py-1.5 rounded-full neu-inset-sm text-xs sm:text-sm font-black text-white flex items-center gap-2 min-w-0 cursor-pointer"
              title="Tekan untuk buka kawalan penuh"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.9)] animate-pulse shrink-0" />
              <span className="font-mono text-emerald-400">{activeOrders.length}</span>
              <span className="text-stone-300 font-bold truncate">
                {viewMode === 'active' ? 'Aktif' : 'Selesai'}
              </span>
              {urgentOrdersCount > 0 && viewMode === 'active' && (
                <>
                  <span className="w-1 h-3 rounded-full bg-stone-700/60 shrink-0" />
                  <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)] animate-ping shrink-0" />
                  <span className="font-mono text-rose-400">{urgentOrdersCount}</span>
                  <span className="text-rose-300 font-bold hidden sm:inline">Lewat</span>
                </>
              )}
            </div>

            {/* Kanan: Butang Bunyi & Tapis */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) {
                    playAudioTone('new_order');
                  }
                  try {
                    localStorage.setItem('nipah_kds_sound', String(next));
                  } catch {}
                }}
                className={`p-1.5 rounded-full neu-btn text-xs font-bold transition-all active:scale-95 ${
                  soundEnabled
                    ? 'text-orange-400'
                    : 'text-stone-500'
                }`}
                title={soundEnabled ? 'Bunyi Loceng KDS Aktif' : 'Bunyi Dimatikan'}
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setIslandExpanded(true)}
                className="px-2.5 py-1.5 rounded-full neu-btn text-stone-200 text-xs font-bold flex items-center gap-1.5 active:scale-95 shrink-0 cursor-pointer hover:text-white transition-all"
                title="Buka pilihan stesen & kawalan dapur"
              >
                <span>Tapis</span>
                <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
              </button>
            </div>
          </div>
        ) : (
          /* ---------------------------------------------------- */
          /* EXPANDED MORPHED DYNAMIC ISLAND                      */
          /* ---------------------------------------------------- */
          <div className="dynamic-island-top w-full rounded-3xl p-4 sm:p-5 flex flex-col space-y-3.5 shadow-2xl border border-orange-500/80 bg-[#161311] animate-fadeIn transition-all">
            {/* Expanded Header Row */}
            <div className="flex items-center justify-between gap-2 border-b border-stone-800/80 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-2xl bg-orange-600/20 text-orange-400 border border-orange-500/30 shrink-0">
                  <Utensils className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-black text-sm sm:text-base text-white tracking-wide truncate">
                      Pusat Kawalan Dapur (KDS Live)
                    </h2>
                    <span className="flex h-2 w-2 relative shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 truncate">
                    Pemisahan stesen, tap-to-strike &amp; pemasa masa-nyata
                  </p>
                </div>
              </div>

              {/* Utility Tools & Close Handle */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Live DB Indicator */}
                <div className="text-[10px] font-bold px-2 py-1 rounded-xl neu-inset-sm text-emerald-400 hidden xs:flex items-center gap-1 font-mono">
                  <Database className="w-3 h-3 text-emerald-400" />
                  <span>{isDbLive ? 'Live' : 'Sync'}</span>
                  {lastSynced && <span className="opacity-60">• {lastSynced}</span>}
                </div>

                {/* Sound Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    if (next) {
                      playAudioTone('new_order');
                    }
                    try {
                      localStorage.setItem('nipah_kds_sound', String(next));
                    } catch {}
                  }}
                  className={`p-1.5 rounded-xl neu-btn text-xs font-bold transition-all active:scale-95 ${
                    soundEnabled
                      ? 'text-orange-400'
                      : 'text-stone-500'
                  }`}
                  title={soundEnabled ? 'Bunyi Loceng KDS Aktif' : 'Bunyi Dimatikan'}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>

                {/* Collapse Morph Button */}
                <button
                  type="button"
                  onClick={() => setIslandExpanded(false)}
                  className="px-3 py-1.5 rounded-xl neu-btn text-xs font-black text-orange-400 flex items-center gap-1 active:scale-95 transition-all"
                  title="Tutup panel pilihan stesen"
                >
                  <span>Tutup</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Mode Switcher: Aktif vs Selesai */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center neu-inset-sm p-1 rounded-2xl text-xs font-bold w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('active')}
                  className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-xl font-black transition-all ${
                    viewMode === 'active'
                      ? 'neu-btn-primary text-white shadow-md'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  Aktif ({orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length})
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('completed')}
                  className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-xl font-black transition-all flex items-center justify-center gap-1 ${
                    viewMode === 'completed'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <History className="w-3 h-3" />
                  <span>Selesai ({orders.filter((o) => o.status === 'completed').length})</span>
                </button>
              </div>
            </div>

            {/* Station Filter Pills */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-stone-400 uppercase tracking-wider">
                  Pilih Stesen Dapur:
                </span>
                <span className="text-[10px] text-stone-500 font-mono">
                  {stations.length + 1} Stesen Beroperasi
                </span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {/* Semua Button */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveStation('all');
                    setIslandExpanded(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-black transition-all shrink-0 active:scale-95 cursor-pointer ${
                    activeStation === 'all'
                      ? 'neu-btn-primary text-white shadow-neu-orange scale-102'
                      : 'neu-btn text-stone-300 hover:text-white'
                  }`}
                >
                  <span>🍽️</span>
                  <span>Semua</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/40 text-stone-200">
                    {stationCounts.all || 0}
                  </span>
                </button>

                {/* Dynamic Stations */}
                {stations.map((st) => {
                  const count = stationCounts[st.id] || 0;
                  const isActive = activeStation === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setActiveStation(st.id);
                        setIslandExpanded(false);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-black transition-all shrink-0 active:scale-95 cursor-pointer ${
                        isActive
                          ? 'neu-btn-primary text-white shadow-neu-orange scale-102'
                          : 'neu-btn text-stone-300 hover:text-white'
                      }`}
                    >
                      <span className="text-sm">{st.icon}</span>
                      <span>{st.name}</span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/40 text-stone-200">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Grabber / Collapse Bar */}
            <div
              onClick={() => setIslandExpanded(false)}
              className="pt-1 flex justify-center cursor-pointer group"
              title="Tekan untuk tutup panel"
            >
              <div className="w-12 h-1 bg-stone-700 group-hover:bg-orange-500 rounded-full transition-colors" />
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 2. PITMASTER QUEUE AGGREGATE BANNER (SATE BAKAR LIVE)    */}
      {/* ======================================================== */}
      {isGrillStationActive && (
        <div className="bg-[#14110e] border border-orange-700/50 p-4 rounded-3xl shadow-xl space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-orange-600 text-white shadow-lg shadow-orange-950 animate-pulse">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-black text-sm text-white">
                  Ringkasan Bakaran Sate Aktif (Pitmaster Queue)
                </h3>
                <p className="text-[11px] text-stone-400">
                  Jumlah cucuk sate yang perlu dibakar atas bara api sekarang
                </p>
              </div>
            </div>
            <div className="px-3.5 py-1 rounded-xl bg-black/40 border border-orange-500/40 text-orange-400 font-mono text-sm font-black">
              Jumlah: {totalGrillSticks} Cucuk
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            {Object.entries(skewerSummary).map(([name, count]) => (
              <div
                key={name}
                className="bg-stone-900/90 border border-stone-800 p-2.5 rounded-2xl flex items-center justify-between"
              >
                <span className="text-xs font-bold text-stone-200 truncate pr-1">{name}</span>
                <span className={`font-mono text-base font-black px-2 py-0.5 rounded-lg shrink-0 ${
                  count > 0 ? 'text-orange-400 bg-black/40' : 'text-stone-600 bg-black/20'
                }`}>
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. TICKET CARDS GRID (EXACT KDS CONCEPT)                 */}
      {/* ======================================================== */}
      {activeOrders.length === 0 ? (
        <div className="bg-[#12100e] border border-stone-850 p-12 text-center rounded-3xl space-y-3">
          <span className="text-4xl">🍳</span>
          <h3 className="font-black text-base text-white">
            {viewMode === 'active' ? 'Tiada Pesanan Menunggu' : 'Tiada Pesanan Selesai'}
          </h3>
          <p className="text-xs text-stone-400 max-w-sm mx-auto">
            {viewMode === 'active'
              ? 'Dapur santai! Pesanan baharu daripada kaunter POS atau QR Meja akan dipaparkan di sini secara masa-nyata.'
              : 'Belum ada pesanan yang di-bump ke status selesai.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeOrders.map((order) => {
            const elapsedSeconds = getElapsedSeconds(order.createdAt);
            const isUrgent = elapsedSeconds >= 900; // >= 15 mins (urgent red glow)
            const isMedium = elapsedSeconds >= 480; // >= 8 mins (amber glow)

            // Pengelompokan Item Mengikut Stesen: 1 Kad bagi Setiap Stesen dalam Tiket (Persis Mockup)
            const stationGroupsMap = new Map<string, {
              stationId: string;
              stationLabel: string;
              sortOrder: number;
              items: Array<{ item: OrderItem; originalIdx: number }>;
            }>();

            order.items.forEach((item, originalIdx) => {
              // Ketupat mini dikelompokkan bersama Sate di stesen Arang (Grill)
              const isKetupat = item.itemId === 'ketupat-mini' || item.name.toLowerCase().includes('ketupat');
              const rawSt = isKetupat ? 'grill' : (item.station || 'grill').toLowerCase();
              const stId = (rawSt === 'arang' ? 'grill' : rawSt === 'kuali' ? 'wok' : (rawSt === 'air' || rawSt === 'drink') ? 'prep_bar' : rawSt);

              // Filter stesen jika dipilih di top island
              if (activeStation !== 'all' && activeStation !== stId) return;

              if (!stationGroupsMap.has(stId)) {
                const found = stations.find((s) => s.id === stId);
                const label = found ? (found.label || found.name) : (stId === 'grill' ? 'ARANG (GRILL)' : stId === 'wok' ? 'KUALI (WOK)' : 'AIR & KAUNTER');
                const sortOrder = (found && typeof found.sortOrder === 'number') ? found.sortOrder : (stId === 'grill' ? 1 : stId === 'wok' ? 2 : 3);

                stationGroupsMap.set(stId, {
                  stationId: stId,
                  stationLabel: label.toUpperCase(),
                  sortOrder,
                  items: [],
                });
              }

              stationGroupsMap.get(stId)!.items.push({ item, originalIdx });
            });

            const groupedStations = Array.from(stationGroupsMap.values()).sort((a, b) => a.sortOrder - b.sortOrder);

            // Strike state calculation for this ticket
            const struckCount = order.items.filter((_, idx) => struckItems[`${order.id}-${idx}`]).length;
            const totalItems = order.items.length;
            const isAllStruck = totalItems > 0 && struckCount === totalItems;

            // Border & Glow styling based on ticket state (matching screenshot red/amber/green glow)
            const borderGlowClass = isAllStruck
              ? 'border-emerald-500/80 shadow-[0_0_20px_rgba(16,185,129,0.25)] ring-1 ring-emerald-500/40'
              : isUrgent
              ? 'border-rose-600/80 shadow-[0_0_20px_rgba(225,29,72,0.3)] ring-1 ring-rose-500/40 animate-[pulse_3s_ease-in-out_infinite]'
              : isMedium
              ? 'border-amber-600/70 shadow-[0_0_15px_rgba(217,119,6,0.25)]'
              : 'border-stone-800 shadow-xl';

            return (
              <div
                key={order.id}
                className={`bg-[#12100e] rounded-3xl flex flex-col justify-between overflow-hidden transition-all duration-200 border ${borderGlowClass}`}
              >
                {/* ---------------------------------------------------- */}
                {/* TICKET HEADER (#4820 TBL 12, Timer, Server)          */}
                {/* ---------------------------------------------------- */}
                <div className="p-4 border-b border-stone-850/80 bg-[#161311]/90">
                  <div className="flex items-center justify-between gap-2">
                    {/* Order Number & Table/Type */}
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-lg font-black text-white tracking-tight">
                        {order.orderNumber}
                      </span>
                      <span className="font-bold text-xs px-2.5 py-1 rounded-xl bg-stone-900 border border-stone-800 text-stone-200 truncate">
                        {order.type === 'dine_in'
                          ? `TBL ${order.tableNumber || '1'} (Dine-In)`
                          : 'BUNGKUS'}
                      </span>
                    </div>

                    {/* Timer Badge (⏱️ 15:06 Red/Amber/Green Capsule) */}
                    <div
                      className={`px-3 py-1 rounded-full text-xs font-mono font-black flex items-center gap-1.5 shrink-0 border ${
                        isUrgent
                          ? 'bg-rose-950/80 text-rose-300 border-rose-600/60 shadow-lg shadow-rose-950/50'
                          : isMedium
                          ? 'bg-amber-950/80 text-amber-300 border-amber-600/60'
                          : 'bg-stone-900 text-stone-300 border-stone-800'
                      }`}
                      title={`Masa bermula: ${order.createdAt}`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatTimerDisplay(elapsedSeconds)}</span>
                    </div>
                  </div>

                  {/* Sub-header: Fired Category & Server/Customer */}
                  <div className="flex items-center justify-between text-xs text-stone-400 mt-2 font-medium">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-stone-900 text-stone-300 border border-stone-800 text-[10px] font-bold">
                        {order.type === 'dine_in' ? 'Fired: Entrées' : 'Fired: Bungkus'}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                        order.isPaid
                          ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40'
                          : 'bg-amber-950/40 text-amber-400 border border-amber-800/40'
                      }`}>
                        {order.isPaid ? 'Lunas' : 'Makan Dulu'}
                      </span>
                    </div>

                    <div className="text-[11px] text-stone-400 truncate max-w-[150px]">
                      Server: <span className="text-stone-200 font-bold">{order.customerName || 'Kasir Kaunter'}</span>
                    </div>
                  </div>
                </div>

                {/* ---------------------------------------------------- */}
                {/* TICKET ITEMS (1 Kad bagi Setiap Stesen Dapur)        */}
                {/* ---------------------------------------------------- */}
                <div className="p-3.5 space-y-3 flex-1 overflow-y-auto max-h-[480px]">
                  {groupedStations.map((group) => {
                    const groupIndices = group.items.map(({ originalIdx }) => originalIdx);
                    const isGroupAllStruck = groupIndices.length > 0 && groupIndices.every((idx) => struckItems[`${order.id}-${idx}`]);

                    return (
                      <div
                        key={group.stationId}
                        className={`rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border transition-all ${
                          isGroupAllStruck
                            ? 'bg-stone-900/40 border-stone-850 opacity-60'
                            : 'bg-[#181512] hover:bg-[#1d1916] border-stone-800 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          {/* Kiri: Checkbox & Senarai Item Stesen Ini */}
                          <div className="flex items-start gap-3.5 flex-1 min-w-0">
                            {/* Checkbox Stesen (Ketik untuk tanda semua item stesen ini) */}
                            <button
                              type="button"
                              onClick={() => handleToggleStationGroup(order.id, groupIndices)}
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-all cursor-pointer ${
                                isGroupAllStruck
                                  ? 'bg-emerald-600 border-2 border-emerald-500 text-white shadow-sm'
                                  : 'border-2 border-stone-600 bg-stone-900/80 hover:border-orange-500'
                              }`}
                              title={isGroupAllStruck ? 'Tanda belum siap' : 'Tanda stesen ini siap'}
                            >
                              {isGroupAllStruck && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </button>

                            {/* Senarai Item dalam Kad Stesen Ini */}
                            <div className="flex-1 min-w-0 space-y-3">
                              {group.items.map(({ item, originalIdx }) => {
                                const itemKey = `${order.id}-${originalIdx}`;
                                const isItemStruck = Boolean(struckItems[itemKey]);
                                const { modifiers, specialRequest } = parseNotes(item.notes);

                                return (
                                  <div
                                    key={itemKey}
                                    onClick={() => handleToggleStrike(order.id, originalIdx)}
                                    className="cursor-pointer select-none group"
                                  >
                                    {/* Kuantiti & Nama Item */}
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0 font-black text-sm">
                                        <span className="text-orange-400 mr-2">
                                          {item.quantity}x
                                        </span>
                                        <span className={isItemStruck ? 'line-through text-stone-500' : 'text-white'}>
                                          {item.name}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Modifiers (Bullet List) e.g. • Kuah Asing */}
                                    {modifiers.length > 0 && (
                                      <ul className="mt-0.5 ml-6 space-y-0.5 text-xs text-stone-400">
                                        {modifiers.map((mod, mIdx) => (
                                          <li
                                            key={mIdx}
                                            className={`flex items-center gap-1.5 ${
                                              isItemStruck ? 'line-through text-stone-600' : 'text-stone-300'
                                            }`}
                                          >
                                            <span className="text-stone-600">•</span>
                                            <span>{mod}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    )}

                                    {/* Special Request */}
                                    {specialRequest && (
                                      <div className={`mt-1.5 ml-6 p-2 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
                                        isItemStruck
                                          ? 'bg-stone-900/60 border-stone-800 text-stone-600 line-through'
                                          : 'bg-rose-950/40 border-rose-600/60 text-rose-300'
                                      }`}>
                                        <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${
                                          isItemStruck ? 'text-stone-600' : 'text-rose-400'
                                        }`} />
                                        <span>⚠️ PERMINTAAN KHAS: {specialRequest.toUpperCase()}</span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Kanan: Badge Label Stesen (cth: ARANG (GRILL) / KUALI (WOK)) */}
                          <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-md border shrink-0 ${
                            isGroupAllStruck
                              ? 'bg-stone-900 border-stone-800 text-stone-600'
                              : 'bg-amber-950/40 border-amber-800/60 text-amber-300'
                          }`}>
                            {group.stationLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ---------------------------------------------------- */}
                {/* TICKET FOOTER (Progress & BUMP ORDER (ORDER UP))     */}
                {/* ---------------------------------------------------- */}
                <div className="p-3.5 bg-[#161311] border-t border-stone-850/80 space-y-2.5">
                  {/* Progress & Cooking Status Bar */}
                  <div className="flex items-center justify-between text-xs font-bold px-1">
                    <span className="text-stone-400">
                      Progress:{' '}
                      <strong className={isAllStruck ? 'text-emerald-400 font-mono' : 'text-white font-mono'}>
                        {struckCount}/{totalItems} Ready
                      </strong>
                    </span>

                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border font-mono ${
                      isAllStruck
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-600/60'
                        : 'bg-amber-950/60 text-amber-400 border-amber-600/60'
                    }`}>
                      {isAllStruck ? 'READY' : 'COOKING'}
                    </span>
                  </div>

                  {/* BUMP ORDER BUTTON / UNDO BUTTON */}
                  {viewMode === 'active' ? (
                    <button
                      type="button"
                      onClick={() => handleBumpOrder(order.id)}
                      className={`w-full py-3.5 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-lg ${
                        isAllStruck
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/50 animate-pulse border border-emerald-400/40'
                          : 'bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white shadow-orange-950/60 border border-orange-400/40'
                      }`}
                    >
                      <Bell className="w-4 h-4 fill-current" />
                      <span>BUMP ORDER (ORDER UP)</span>
                      <Bell className="w-4 h-4 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUndoBump(order.id)}
                      className="w-full py-3 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 active:scale-95 transition-all"
                    >
                      <Undo2 className="w-4 h-4" />
                      <span>Kembalikan Tiket (Undo Bump)</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
