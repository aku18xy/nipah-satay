'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  useAuthRole,
  ROLES_CONFIG,
  UserRole,
  isPublicRoute,
} from './AuthRoleContext';
import { ShieldCheck, Lock, X, AlertCircle, ArrowRight, LogOut } from 'lucide-react';

export default function RoleAuthModal() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    role,
    isInitialized,
    canAccess,
    showAuthModal,
    setShowAuthModal,
    loginAsRole,
    logout,
  } = useAuthRole();

  const [selectedRole, setSelectedRole] = useState<UserRole>('cashier');
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Sekat akses URL tanpa kebenaran peranan (selain laluan awam /menu)
  useEffect(() => {
    if (!isInitialized || isPublicRoute(pathname)) return;
    if (role && !canAccess(pathname || '/')) {
      if (role === 'kitchen') router.replace('/kitchen');
      else if (role === 'production') router.replace('/production');
      else if (role === 'cashier') router.replace('/pos');
      else router.replace('/');
    }
  }, [isInitialized, role, pathname, canAccess, router]);

  const mustLogin = isInitialized && !role && !isPublicRoute(pathname);
  const isModalVisible = showAuthModal || mustLogin;

  if (!isModalVisible) return null;

  const handleSelectRole = (r: UserRole) => {
    setSelectedRole(r);
    setErrorMsg('');
    setPin('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    const res = loginAsRole(selectedRole, pin);
    if (!res.success) {
      setErrorMsg(res.error || 'Akses ditolak.');
      return;
    }

    setPin('');
    const allowed = ROLES_CONFIG[selectedRole].allowedRoutes;
    const canKeepPath = allowed.some((r) => (r === '/' ? pathname === '/' : pathname?.startsWith(r)));

    if (!canKeepPath || (pathname === '/' && selectedRole !== 'executive')) {
      if (selectedRole === 'kitchen') router.push('/kitchen');
      else if (selectedRole === 'production') router.push('/production');
      else if (selectedRole === 'cashier') router.push('/pos');
      else router.push('/');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 animate-fadeIn ${
        mustLogin
          ? 'bg-[#0b0908]/98 backdrop-blur-xl'
          : 'bg-black/75 backdrop-blur-md'
      }`}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl p-5 sm:p-6 relative text-stone-100 flex flex-col max-h-[92vh] overflow-y-auto shadow-2xl border border-orange-500/80 bg-[#161311]"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-stone-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center shadow-neu-orange border border-orange-400/40 shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                Log Masuk Sistem Nipah Satay™
              </h2>
              <p className="text-[11px] text-stone-400">
                Pilih peranan dan masukkan PIN keselamatan anda
              </p>
            </div>
          </div>

          {role && !mustLogin && (
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              className="p-2 rounded-xl neu-btn text-stone-400 hover:text-white cursor-pointer"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Senarai Peranan */}
        <div className="space-y-2 my-3.5">
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block px-1">
            Pilih Peranan Petugas:
          </span>

          {(Object.keys(ROLES_CONFIG) as UserRole[]).map((rKey) => {
            const cfg = ROLES_CONFIG[rKey];
            const isSelected = selectedRole === rKey;

            return (
              <button
                key={rKey}
                type="button"
                onClick={() => handleSelectRole(rKey)}
                className={`w-full p-2.5 sm:p-3 rounded-2xl border text-left transition-all flex items-center gap-3 relative cursor-pointer active:scale-98 ${
                  isSelected
                    ? 'neu-inset border-orange-500/80 shadow-neu-pressed text-white ring-1 ring-orange-500/40'
                    : 'neu-card hover:shadow-neu-flat-sm text-stone-300 hover:text-white border-stone-800/60'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl border shrink-0 ${
                    isSelected
                      ? 'neu-btn-primary shadow-neu-orange border-orange-400'
                      : 'neu-inset-sm border-stone-800 text-stone-300'
                  }`}
                >
                  {cfg.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-white truncate">
                      {cfg.label}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-lg neu-inset-sm text-amber-300 border border-amber-500/30 flex items-center gap-1 shrink-0">
                      <Lock className="w-2.5 h-2.5" />
                      PIN
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 truncate mt-0.5">
                    {cfg.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Input PIN untuk Semua Peranan */}
        <div className="neu-inset rounded-2xl p-3.5 space-y-2 mb-3 border border-orange-500/30">
          <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Masukkan PIN {ROLES_CONFIG[selectedRole].shortLabel}:</span>
          </label>

          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setErrorMsg('');
            }}
            placeholder="••••"
            autoFocus
            className="neu-input w-full text-center tracking-[0.5em] text-xl font-mono font-black py-2.5 rounded-xl text-white placeholder-stone-600 focus:outline-none focus:ring-1 focus:ring-orange-500"
          />
        </div>

        {/* Mesej Ralat */}
        {errorMsg && (
          <div className="neu-card border border-rose-600/70 text-rose-200 text-xs p-2.5 rounded-xl flex items-center gap-2 mb-3 bg-rose-950/40">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Butang Log Masuk */}
        <button
          type="submit"
          className="neu-btn-primary w-full py-3.5 rounded-2xl font-black text-sm active:scale-95 flex items-center justify-center gap-2 shadow-neu-orange border border-orange-400/50 cursor-pointer"
        >
          <span>Log Masuk Sebagai {ROLES_CONFIG[selectedRole].shortLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {/* Butang Log Keluar jika sudah log masuk */}
        {role && (
          <button
            type="button"
            onClick={() => {
              setPin('');
              setErrorMsg('');
              logout();
            }}
            className="mt-2.5 w-full py-2.5 rounded-2xl bg-stone-900 hover:bg-stone-800 border border-stone-800 text-rose-400 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Keluar Sesi Semasa</span>
          </button>
        )}

        <p className="text-[10px] text-stone-500 text-center mt-3">
          Nipah Satay™ @ Pulau Indah • Akses Terhad Petugas Sahaja
        </p>
      </form>
    </div>
  );
}
