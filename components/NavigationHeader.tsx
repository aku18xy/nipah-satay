'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Flame,
  Store,
  CookingPot,
  Factory,
  Package,
  BarChart3,
  Menu as MenuIcon,
  X,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { useAuthRole } from './AuthRoleContext';

export default function NavigationHeader() {
  const pathname = usePathname();
  const [isOnline, setIsOnline] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { roleConfig, canAccess, setShowAuthModal } = useAuthRole();

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const allNavLinks = [
    { href: '/pos', label: 'POS', icon: Store },
    { href: '/pos/backoffice', label: 'Urus Menu', icon: Layers },
    { href: '/kitchen', label: 'Dapur', icon: CookingPot },
    { href: '/production', label: 'Kilang', icon: Factory },
    { href: '/wholesale', label: 'Borong', icon: Package },
    { href: '/reports', label: 'Laporan', icon: BarChart3 },
    { href: '/', label: 'Utama', icon: Flame },
    { href: '/menu', label: 'Menu QR', icon: ExternalLink },
  ];

  const navLinks = allNavLinks.filter((link) => canAccess(link.href));
  const homeHref =
    roleConfig?.id === 'executive'
      ? '/'
      : roleConfig?.id === 'kitchen'
      ? '/kitchen'
      : roleConfig?.id === 'production'
      ? '/production'
      : '/pos';

  const isLinkActive = (href: string) =>
    pathname === href ||
    (href === '/pos' && pathname.startsWith('/pos') && !pathname.startsWith('/pos/backoffice'));

  return (
    <header className="sticky top-0 z-50 bg-[#161311]/95 backdrop-blur-md border-b border-stone-800/80 text-stone-100 select-none">
      <div className="max-w-7xl mx-auto px-3 sm:px-5">
        <div className="flex items-center justify-between h-14 gap-2">
          {/* Kiri: Logo + Status Ringkas */}
          <Link href={homeHref} className="flex items-center gap-2 shrink-0 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-neu-orange group-hover:scale-105 transition-transform">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <span className="font-black text-sm tracking-tight text-white">
              NIPAH SATAY
            </span>
            <span
              className={`w-2 h-2 rounded-full ${
                isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
              }`}
              title={isOnline ? 'Online' : 'Offline'}
            />
          </Link>

          {/* Tengah: Navigasi Terus (Desktop) */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto no-scrollbar">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    active
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-stone-400 hover:text-white hover:bg-stone-800/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Kanan: Peranan & Menu Mobile */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              title="Tukar Peranan"
            >
              <span>{roleConfig ? roleConfig.icon : '👤'}</span>
              <span className="text-amber-300 font-bold">
                {roleConfig ? roleConfig.shortLabel : 'Log Masuk'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-stone-200 transition-all active:scale-95 cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <MenuIcon className="w-4 h-4 text-orange-400" />}
            </button>
          </div>
        </div>

        {/* Dropdown Ringkas Mobile */}
        {mobileMenuOpen && (
          <nav className="md:hidden pb-3 pt-1 border-t border-stone-800/80 grid grid-cols-2 gap-1.5 animate-fadeIn">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isLinkActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                    active
                      ? 'bg-orange-600 text-white'
                      : 'bg-stone-900/80 text-stone-300 hover:text-white border border-stone-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{link.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
