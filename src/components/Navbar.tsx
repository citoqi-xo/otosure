/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Shield, Wifi, WifiOff, LogOut, User as UserIcon, RefreshCw } from 'lucide-react';
import { User } from '../types';

interface NavbarProps {
  currentUser: User | null;
  isOffline: boolean;
  setIsOffline: (val: boolean) => void;
  syncPendingCount: number;
  onSync: () => void;
  onLogout: () => void;
}

export default function Navbar({
  currentUser,
  isOffline,
  setIsOffline,
  syncPendingCount,
  onSync,
  onLogout
}: NavbarProps) {
  const [syncing, setSyncing] = React.useState(false);

  const handleSyncClick = () => {
    if (isOffline) return;
    setSyncing(true);
    setTimeout(() => {
      onSync();
      setSyncing(false);
    }, 1000);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#1A2B4A] text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="bg-[#E2E8F0] text-[#1A2B4A] p-1.5 rounded-lg font-bold tracking-tight text-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#1A2B4A] mr-1" />
            <span className="text-sm font-mono tracking-widest uppercase">otosure ACV</span>
          </div>
          <div className="hidden md:block">
            <h1 className="font-sans font-semibold text-sm leading-tight">Aplikasi Inspeksi</h1>
            <p className="text-[10px] font-mono text-slate-300">PWA Inspeksi Kendaraan Bekas v1.0</p>
          </div>
        </div>

        {/* Offline & Auths bar */}
        <div className="flex items-center space-x-4">
          {/* Offline simulator toggle */}
          <button
            id="offline-toggle-btn"
            onClick={() => setIsOffline(!isOffline)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold font-mono transition-all border ${
              isOffline
                ? 'bg-red-950/80 text-red-300 border-red-700/60'
                : 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
            }`}
            title="Klik untuk simulasi mode offline"
          >
            {isOffline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-red-400 animate-pulse" />
                <span>OFFLINE (SIM)</span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span>ONLINE</span>
              </>
            )}
          </button>

          {/* Sync status */}
          {syncPendingCount > 0 && (
            <button
              onClick={handleSyncClick}
              disabled={isOffline || syncing}
              className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-full text-xs font-mono border transition-all ${
                isOffline
                  ? 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                  : 'bg-amber-950/80 text-amber-300 border-amber-700/60 hover:bg-amber-900'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin text-amber-400' : 'text-amber-400'}`} />
              <span className="hidden sm:inline">Sync ({syncPendingCount})</span>
            </button>
          )}

          {/* Profile details */}
          {currentUser && (
            <div className="flex items-center space-x-3 bg-slate-800/40 pl-3 pr-2 py-1 rounded-full border border-slate-700/50">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold leading-none">{currentUser.name}</p>
                <p className="text-[9px] font-mono leading-none text-slate-300 uppercase mt-0.5">
                  {currentUser.role === 'supervisor' ? 'Supervisor' : 'Inspector'}
                </p>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-[#E2E8F0] font-bold text-sm">
                <UserIcon className="w-4 h-4" />
              </div>
              
              <button
                onClick={onLogout}
                className="p-1 px-2 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 text-xs flex items-center space-x-1 border border-transparent hover:border-slate-700"
                title="Keluar"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline text-[11px]">Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
