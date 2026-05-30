/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Plus, Search, Calendar, Badge, Shield, 
  Trash2, FileEdit, Eye, AlertTriangle, ArrowRight,
  ClipboardList, CheckCircle, Clock, FileText, Ban
} from 'lucide-react';
import { Inspection, InspectionStatus, Grade } from '../types';
import { formatRupiah, formatKM } from '../utils';

interface InspectorDashboardProps {
  inspections: Inspection[];
  onStartNew: () => void;
  onEditInspection: (id: string) => void;
  onDeleteInspection: (id: string) => void;
  onViewReport: (id: string) => void;
}

export default function InspectorDashboard({
  inspections,
  onStartNew,
  onEditInspection,
  onDeleteInspection,
  onViewReport
}: InspectorDashboardProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedStatus, setSelectedStatus] = React.useState<string>('all');
  const [selectedMerek, setSelectedMerek] = React.useState<string>('all');
  const [dateFilter, setDateFilter] = React.useState('');

  // Extract unique brands present for filtering
  const uniqueBrands = React.useMemo(() => {
    const brands = inspections.map(ins => ins.merek).filter(Boolean);
    return Array.from(new Set(brands));
  }, [inspections]);

  // Calculations for summary boxes
  const stats = React.useMemo(() => {
    const total = inspections.length;
    const drafts = inspections.filter(i => i.status === 'draft').length;
    const inProgress = inspections.filter(i => i.status === 'in_progress').length;
    const submittedAndReviewed = inspections.filter(i => i.status === 'submitted' || i.status === 'reviewed').length;

    return { total, drafts, inProgress, submittedAndReviewed };
  }, [inspections]);

  // Main filter
  const filteredInspections = React.useMemo(() => {
    return inspections.filter(ins => {
      // Search by plat nomor, brand, or inspector
      const query = searchTerm.toLowerCase();
      const matchQuery = 
        ins.no_polisi.toLowerCase().includes(query) ||
        ins.merek.toLowerCase().includes(query) ||
        (ins.seri && ins.seri.toLowerCase().includes(query));

      const matchStatus = selectedStatus === 'all' || ins.status === selectedStatus;
      const matchMerek = selectedMerek === 'all' || ins.merek === selectedMerek;
      const matchDate = !dateFilter || ins.tanggal_inspeksi === dateFilter;

      return matchQuery && matchStatus && matchMerek && matchDate;
    });
  }, [inspections, searchTerm, selectedStatus, selectedMerek, dateFilter]);

  // Color mappings for badges
  const getStatusBadgeStyles = (status: InspectionStatus) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'in_progress':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'submitted':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'reviewed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-gray-50 text-gray-600 border-gray-200';
    }
  };

  const getStatusLabel = (status: InspectionStatus) => {
    switch (status) {
      case 'draft': return 'Draft';
      case 'in_progress': return 'Sedang Diisi';
      case 'submitted': return 'Menunggu Review';
      case 'reviewed': return 'Selesai';
    }
  };

  const getGradeBadgeStyles = (grade: Grade | undefined) => {
    if (!grade) return 'bg-gray-50 text-gray-500 border-gray-200';
    switch (grade) {
      case 'A': return 'bg-emerald-100 text-emerald-900 border-emerald-300 font-extrabold';
      case 'B': return 'bg-green-100 text-green-800 border-green-200 font-bold';
      case 'C': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'D': return 'bg-orange-100 text-orange-900 border-orange-300';
      case 'E': return 'bg-red-100 text-red-900 border-red-300';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Top section Welcome greetings */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-6 border-b border-gray-150">
        <div>
          <h2 className="text-2xl font-bold font-sans text-gray-900 tracking-tight">
            Dashboard Inspector
          </h2>
          <p className="text-xs text-gray-500 font-mono mt-0.5">
            Selamat bekerja. Berikut data aktivitas dan sesi inspeksi terdaftar Anda.
          </p>
        </div>
        <div className="mt-4 md:mt-0">
          <button
            id="start-inspection-btn"
            onClick={onStartNew}
            className="flex items-center space-x-2 bg-[#1A2B4A] hover:bg-slate-900 text-white font-semibold text-sm px-6 py-3.5 rounded-xl transition-all shadow-md active:scale-95 group"
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            <span>Mulai Inspeksi Baru</span>
          </button>
        </div>
      </div>

      {/* Stats Section grids */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-xl border border-gray-100 flex items-center space-x-3.5 shadow-sm">
          <div className="p-2.5 bg-slate-50 text-slate-600 rounded-lg">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-mono text-gray-400 font-bold uppercase">Total Inspeksi</p>
            <p className="text-xl font-extrabold text-gray-800">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 flex items-center space-x-3.5 shadow-sm">
          <div className="p-2.5 bg-gray-50 text-gray-500 rounded-lg">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-mono text-gray-400 font-bold uppercase">Draft</p>
            <p className="text-xl font-extrabold text-gray-800">{stats.drafts}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 flex items-center space-x-3.5 shadow-sm">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-mono text-gray-400 font-bold uppercase">Sedang Diisi</p>
            <p className="text-xl font-extrabold text-gray-850">{stats.inProgress}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-gray-100 flex items-center space-x-3.5 shadow-sm">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-lg">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-mono text-gray-400 font-bold uppercase">Telah Beres</p>
            <p className="text-xl font-extrabold text-gray-800">{stats.submittedAndReviewed}</p>
          </div>
        </div>
      </div>

      {/* Filters bar container */}
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm mb-6 flex flex-col space-y-4">
        <h3 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-wider">
          Penyaringan & Pencarian Sesi
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search query input */}
          <div className="relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
            <input
              id="search-input"
              type="text"
              placeholder="Cari Plat No, Merek, Seri..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-sm font-sans border border-gray-250 bg-white text-gray-800 rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:ring-1 focus:ring-[#1A2B4A]"
            />
          </div>

          {/* Status select filter */}
          <div>
            <select
              id="status-filter-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl px-3 py-3 focus:outline-none focus:ring-1 focus:ring-[#1A2B4A]"
            >
              <option value="all">Semua Status</option>
              <option value="draft">Draft (Belum Selesai)</option>
              <option value="in_progress">Sedang Diisi (Progress)</option>
              <option value="submitted">Menunggu Review (Submitted)</option>
              <option value="reviewed">Laporan Selesai (Reviewed)</option>
            </select>
          </div>

          {/* Merek filter select */}
          <div>
            <select
              id="merek-filter-select"
              value={selectedMerek}
              onChange={(e) => setSelectedMerek(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl px-3 py-3 focus:outline-none focus:ring-1 focus:ring-[#1A2B4A]"
            >
              <option value="all">Semua Merek</option>
              {uniqueBrands.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {/* Date Picker filter */}
          <div className="relative">
            <input
              id="date-filter-picker"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl px-3 py-3 focus:outline-none focus:ring-1 focus:ring-[#1A2B4A]"
            />
          </div>
        </div>
      </div>

      {/* Main List output table */}
      <div className="bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden">
        {filteredInspections.length === 0 ? (
          /* Empty states logic */
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-slate-50 border border-gray-100 rounded-2xl flex items-center justify-center text-gray-400 mb-4 shadow-inner">
              <Ban className="w-8 h-8" />
            </div>
            {inspections.length === 0 ? (
              <>
                <h4 className="text-base font-semibold text-gray-800">Belum ada inspeksi</h4>
                <p className="text-xs text-gray-400 mt-1 max-w-sm">
                  Belum ada sesi laporan inspeksi terdaftar dalam database lokal Anda. Mulai sesi baru sekarang!
                </p>
                <button
                  onClick={onStartNew}
                  className="mt-4 inline-flex items-center space-x-1.5 bg-[#1A2B4A] hover:bg-slate-900 text-white font-semibold text-xs px-4 py-2.5 rounded-lg text-center"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Inspeksi Pertama</span>
                </button>
              </>
            ) : (
              <>
                <h4 className="text-base font-semibold text-gray-800">Tidak ditemukan hasil</h4>
                <p className="text-xs text-gray-400 mt-1 max-w-sm">
                  Tidak ditemukan hasil untuk kriteria pencarian dan saringan ini. Coba bersihkan filter atau kata kunci Anda.
                </p>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedStatus('all');
                    setSelectedMerek('all');
                    setDateFilter('');
                  }}
                  className="mt-4 text-xs font-semibold font-mono text-[#1A2B4A] underline"
                >
                  Bersihkan Semua Filter
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-150 text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                  <th className="px-6 py-4">Nomor Polisi</th>
                  <th className="px-6 py-4">Merek & Seri</th>
                  <th className="px-6 py-4">Tanggal Inspeksi</th>
                  <th className="px-6 py-4">KM Kendaraan</th>
                  <th className="px-6 py-4 text-center">Grade</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Langkah Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredInspections.map((ins) => (
                  <tr key={ins.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Plat No */}
                    <td className="px-6 py-4 font-mono font-bold text-gray-900 tracking-wider">
                      {ins.no_polisi || <span className="font-sans text-gray-350 text-xs font-normal">Belum diisi</span>}
                    </td>
                    {/* Merek */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-800">
                        {ins.merek} {ins.seri}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5 font-mono">
                        {ins.tahun ? `${ins.tahun} • ` : ''} {ins.bahan_bakar} {ins.transmisi ? `• ${ins.transmisi}` : ''}
                      </div>
                    </td>
                    {/* Tanggal */}
                    <td className="px-6 py-4 text-xs text-gray-500 font-mono">
                      {ins.tanggal_inspeksi}
                    </td>
                    {/* KM */}
                    <td className="px-6 py-4 text-xs font-mono text-gray-600">
                      {ins.km ? `${formatKM(ins.km)} km` : '-'}
                    </td>
                    {/* Grade */}
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-block border px-2.5 py-0.5 rounded text-xs leading-none font-mono font-bold ${getGradeBadgeStyles(ins.total_grade)}`}>
                        {ins.total_grade || '-'}
                      </span>
                    </td>
                    {/* Status */}
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-block border px-3 py-1 rounded-full text-xs font-semibold leading-none ${getStatusBadgeStyles(ins.status)}`}>
                        {getStatusLabel(ins.status)}
                      </span>
                    </td>
                    {/* Action buttons */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        {ins.status === 'draft' || ins.status === 'in_progress' ? (
                          <>
                            <button
                              id={`edit-ins-btn-${ins.id}`}
                              onClick={() => onEditInspection(ins.id)}
                              className="p-2 text-blue-600 hover:bg-blue-50 hover:text-blue-900 rounded-lg transition-colors"
                              title="Lanjutkan Isi Form"
                            >
                              <FileEdit className="w-4 h-4" />
                            </button>
                            <button
                              id={`delete-ins-btn-${ins.id}`}
                              onClick={() => onDeleteInspection(ins.id)}
                              className="p-2 text-red-500 hover:bg-red-50 hover:text-red-900 rounded-lg transition-colors"
                              title="Hapus Draft"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              id={`view-ins-btn-${ins.id}`}
                              onClick={() => onViewReport(ins.id)}
                              className="p-2 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-950 rounded-lg transition-colors flex items-center space-x-1 text-xs font-semibold"
                              title="Buka Laporan Hasil"
                            >
                              <Eye className="w-4 h-4" />
                              <span>Buka Hasil</span>
                            </button>
                            {/* Supervisors could edit some values but standard users just view or can edit after supervisor request */}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
