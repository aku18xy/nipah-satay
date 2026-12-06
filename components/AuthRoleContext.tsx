'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

export type UserRole = 'executive' | 'cashier' | 'kitchen' | 'production';

export interface RoleConfig {
  id: UserRole;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  allowedRoutes: string[];
  requiresPin: boolean;
}

export const ROLES_CONFIG: Record<UserRole, RoleConfig> = {
  executive: {
    id: 'executive',
    label: 'Pengurus / Eksekutif',
    shortLabel: 'Eksekutif',
    icon: '👑',
    description: 'Akses penuh semua modul termasuk Halaman Utama, Laporan & Z-Report.',
    allowedRoutes: ['/', '/pos', '/pos/backoffice', '/backoffice', '/kitchen', '/production', '/wholesale', '/reports', '/menu'],
    requiresPin: true,
  },
  cashier: {
    id: 'cashier',
    label: 'Juruwang & Kaunter',
    shortLabel: 'Juruwang',
    icon: '💳',
    description: 'Akses ke POS Kaunter, Pesanan Meja, Status Dapur & Borong.',
    allowedRoutes: ['/pos', '/pos/backoffice', '/backoffice', '/kitchen', '/wholesale', '/menu'],
    requiresPin: true,
  },
  kitchen: {
    id: 'kitchen',
    label: 'Pitmaster & Dapur KDS',
    shortLabel: 'Pitmaster',
    icon: '🔥',
    description: 'Akses terus ke Dapur Pintar KDS untuk giliran bakar sate & pesanan kuali.',
    allowedRoutes: ['/kitchen', '/menu'],
    requiresPin: true,
  },
  production: {
    id: 'production',
    label: 'Kilang & Cucuk Sate',
    shortLabel: 'Kilang',
    icon: '🏭',
    description: 'Akses ke rekod timbangan daging, hasil trimming, dan upah pencucuk sate.',
    allowedRoutes: ['/production', '/wholesale', '/menu'],
    requiresPin: true,
  },
};

// PIN keselamatan mengikut peranan
export const EXECUTIVE_PINS = ['1990', '1234'];

export const ROLE_PINS: Record<UserRole, string[]> = {
  executive: EXECUTIVE_PINS,
  cashier: ['1111'],
  kitchen: ['2222'],
  production: ['3333'],
};

export const PUBLIC_ROUTES = ['/menu'];

export function isPublicRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return PUBLIC_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

interface AuthRoleContextType {
  role: UserRole | null;
  roleConfig: RoleConfig | null;
  isInitialized: boolean;
  canAccess: (route: string) => boolean;
  loginAsRole: (role: UserRole, pin?: string) => { success: boolean; error?: string };
  logout: () => void;
  showAuthModal: boolean;
  setShowAuthModal: (open: boolean) => void;
}

const AuthRoleContext = createContext<AuthRoleContextType>({
  role: null,
  roleConfig: null,
  isInitialized: false,
  canAccess: () => false,
  loginAsRole: () => ({ success: false }),
  logout: () => {},
  showAuthModal: false,
  setShowAuthModal: () => {},
});

export const AUTH_STORAGE_KEY = 'nipah_satay_user_role';

export function AuthRoleProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [role, setRole] = useState<UserRole | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);

  // Semak sesi login daripada localStorage
  useEffect(() => {
    try {
      const savedRole = localStorage.getItem(AUTH_STORAGE_KEY) as UserRole | null;
      if (savedRole && ROLES_CONFIG[savedRole]) {
        setRole(savedRole);
      } else if (!isPublicRoute(pathname)) {
        setShowAuthModal(true);
      }
    } catch {
      if (!isPublicRoute(pathname)) {
        setShowAuthModal(true);
      }
    } finally {
      setIsInitialized(true);
    }
  }, [pathname]);

  const loginAsRole = (selectedRole: UserRole, pin?: string): { success: boolean; error?: string } => {
    const targetConfig = ROLES_CONFIG[selectedRole];
    if (!targetConfig) {
      return { success: false, error: 'Peranan tidak sah.' };
    }

    const validPins = ROLE_PINS[selectedRole] || [];
    if (targetConfig.requiresPin) {
      if (!pin || !validPins.includes(pin.trim())) {
        return { success: false, error: `PIN ${targetConfig.shortLabel} tidak sah. Sila cuba lagi.` };
      }
    }

    setRole(selectedRole);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, selectedRole);
    } catch (e) {
      console.warn('Could not save role to localStorage', e);
    }
    setShowAuthModal(false);
    return { success: true };
  };

  const logout = () => {
    setRole(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (e) {
      console.warn('Could not clear role from localStorage', e);
    }
    setShowAuthModal(true);
  };

  const canAccess = (route: string): boolean => {
    if (isPublicRoute(route)) return true;
    if (!role) return false;
    const config = ROLES_CONFIG[role];
    if (!config) return false;

    if (role === 'executive') return true;

    return config.allowedRoutes.some((allowed) => {
      if (allowed === '/') return route === '/';
      return route.startsWith(allowed);
    });
  };

  const roleConfig = role ? ROLES_CONFIG[role] : null;

  return (
    <AuthRoleContext.Provider
      value={{
        role,
        roleConfig,
        isInitialized,
        canAccess,
        loginAsRole,
        logout,
        showAuthModal,
        setShowAuthModal,
      }}
    >
      {children}
    </AuthRoleContext.Provider>
  );
}

export function useAuthRole() {
  return useContext(AuthRoleContext);
}
