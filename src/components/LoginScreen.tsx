/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { User, ShieldCheck, Key, RefreshCw } from 'lucide-react';
import { MOCK_USERS_STATIC } from '../data/mockInspections';

interface LoginScreenProps {
  onLoginSuccess: (user: typeof MOCK_USERS_STATIC[0]) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [selectedUser, setSelectedUser] = React.useState<typeof MOCK_USERS_STATIC[0] | null>(null);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  // Pre-fill fields on profile selection
  const handleProfileSelect = (user: typeof MOCK_USERS_STATIC[0]) => {
    setSelectedUser(user);
    setEmail(user.email);
    setPassword('inspeksiotosure2026');
    setErrorMsg('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorMsg('Harap masukkan email terlebih dahulu.');
      return;
    }
    
    setLoading(true);
    
    setTimeout(() => {
      // Find matching user from presets, or authenticate
      const foundUser = MOCK_USERS_STATIC.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (foundUser) {
        onLoginSuccess(foundUser);
      } else {
        // Let them login as custom supervisor or custom inspector anyway! Extremely flexible.
        const matchesSupervisor = email.toLowerCase().includes('admin') || email.toLowerCase().includes('super');
        const customUser = {
          id: `usr_custom_${Date.now()}`,
          name: email.split('@')[0].toUpperCase(),
          email: email,
          role: (matchesSupervisor ? 'supervisor' : 'inspector') as 'inspector' | 'supervisor',
          location: 'Jakarta Selatan'
        };
        onLoginSuccess(customUser);
      }
      setLoading(false);
    }, 1200);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Title and Logo Logo */}
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 bg-[#1A2B4A] rounded-2xl shadow-lg flex items-center justify-center text-white font-black text-2xl tracking-tight mb-4">
            A
          </div>
          <h2 className="text-center text-3xl font-sans font-extrabold tracking-tight text-gray-900">
            otosure ACV Inspeksi
          </h2>
          <p className="mt-2 text-center text-xs text-gray-500 font-mono">
            Platform Digitalisasi Laporan Inspeksi Kendaraan Bekas otosure
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm rounded-2xl border border-gray-100">
          
          {/* Quick select account simulation */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2.5 font-mono">
              Pilih Profil Demo Cepat
            </label>
            <div className="grid grid-cols-1 gap-2.5">
              {MOCK_USERS_STATIC.map(u => (
                <button
                  id={`login-user-${u.id}`}
                  key={u.id}
                  onClick={() => handleProfileSelect(u)}
                  className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                    selectedUser?.id === u.id
                      ? 'bg-slate-50 border-[#1A2B4A] ring-1 ring-[#1A2B4A]'
                      : 'border-gray-200 hover:bg-slate-50/50'
                  }`}
                  type="button"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      u.role === 'supervisor' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {u.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-gray-800">{u.name}</h4>
                      <p className="text-[11px] font-mono text-gray-400 mt-0.5">{u.email}</p>
                    </div>
                  </div>
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider ${
                      u.role === 'supervisor' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {u.role === 'supervisor' ? 'Supervisor' : 'Inspector'}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="relative flex py-3 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-xs font-mono">ATAU MASUK FORMULIR</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <form className="space-y-4" onSubmit={handleFormSubmit}>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase font-mono mb-1">
                Username / Email*
              </label>
              <div className="relative">
                <input
                  id="email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@inspeksi.id"
                  className="w-full text-sm font-sans border border-gray-300 rounded-xl px-4 py-3 bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A2B4A]/40"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase font-mono mb-1">
                Kata Sandi (Password)*
              </label>
              <div className="relative">
                <input
                  id="password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-sm font-sans border border-gray-300 rounded-xl px-4 py-3 bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1A2B4A]/40"
                  required
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-lg font-sans border border-red-200">
                {errorMsg}
              </div>
            )}

            <button
              id="submit-login-btn"
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl text-sm font-semibold text-white bg-[#1A2B4A] hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1A2B4A] shadow-md transition-all active:scale-[0.98] disabled:opacity-75"
            >
              {loading ? (
                <>
                  <RefreshCw className="animate-spin w-4 h-4 mr-2" />
                  <span>Sedang Masuk...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  <span>Validasi Kredensial</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 text-center">
            <span className="text-[10px] font-mono text-gray-400 bg-slate-50 px-2 py-1 rounded">
              Default password: <strong className="text-gray-600">inspeksiotosure2026</strong>
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}
