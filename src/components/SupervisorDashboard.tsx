/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  BarChart, Users, TrendingUp, Download, Eye, 
  Search, SlidersHorizontal, ArrowUpDown, RefreshCw,
  Award, ShieldAlert, CheckCircle2, ChevronRight, HelpCircle
} from 'lucide-react';
import { Inspection, User, Grade } from '../types';
import { formatRupiah } from '../utils';

interface SupervisorDashboardProps {
  inspections: Inspection[];
  onViewReport: (id: string) => void;
}

export default function SupervisorDashboard({
  inspections,
  onViewReport
}: SupervisorDashboardProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedInspector, setSelectedInspector] = React.useState('all');
  const [selectedLocation, setSelectedLocation] = React.useState('all');
  const [selectedGrade, setSelectedGrade] = React.useState('all');
  const [selectedStatus, setSelectedStatus] = React.useState('all');

  // List of unique values for dropdowns
  const uniqueInspectors = React.useMemo(() => {
    return Array.from(new Set(inspections.map(i => i.inspector_name).filter(Boolean)));
  }, [inspections]);

  const uniqueLocations = React.useMemo(() => {
    return Array.from(new Set(inspections.map(i => i.lokasi_inspeksi).filter(Boolean)));
  }, [inspections]);

  // Master stats aggregation
  const analytics = React.useMemo(() => {
    const total = inspections.length;
    const pendingReview = inspections.filter(i => i.status === 'submitted').length;
    const approved = inspections.filter(i => i.status === 'reviewed').length;
    
    // Grade distribution counts
    const grades: Record<Grade, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    // Inspector production count
    const inspectorCounts: Record<string, number> = {};

    inspections.forEach(i => {
      if (i.total_grade) {
        grades[i.total_grade] = (grades[i.total_grade] || 0) + 1;
      }
      if (i.inspector_name) {
        inspectorCounts[i.inspector_name] = (inspectorCounts[i.inspector_name] || 0) + 1;
      }
    });

    return { total, pendingReview, approved, grades, inspectorCounts };
  }, [inspections]);

  // Filter application
  const filtered = React.useMemo(() => {
    return inspections.filter(ins => {
      const q = searchTerm.toLowerCase();
      const matchQuery = 
        ins.no_polisi.toLowerCase().includes(q) ||
        ins.merek.toLowerCase().includes(q) ||
        (ins.seri && ins.seri.toLowerCase().includes(q));

      const matchInspector = selectedInspector === 'all' || ins.inspector_name === selectedInspector;
      const matchLocation = selectedLocation === 'all' || ins.lokasi_inspeksi === selectedLocation;
      const matchGrade = selectedGrade === 'all' || ins.total_grade === selectedGrade;
      const matchStatus = selectedStatus === 'all' || ins.status === selectedStatus;

      return matchQuery && matchInspector && matchLocation && matchGrade && matchStatus;
    });
  }, [inspections, searchTerm, selectedInspector, selectedLocation, selectedGrade, selectedStatus]);

  // Exporter function for CSV
  const handleExportCSV = () => {
    const headers = [
      'ID Sesi', 'No Polisi', 'Merek', 'Seri', 'Tahun', 'Kilometer', 
      'Inspector', 'Lokasi', 'Tanggal', 'Grade Eksterior', 'Grade Interior', 
      'Grade Mekanikal', 'Grade Rangka', 'Total Grade', 'Harga Min Estimasi', 'Harga Max Estimasi', 'Status'
    ];

    const rows = inspections.map(ins => [
      ins.id,
      ins.no_polisi,
      ins.merek,
      ins.seri,
      ins.tahun,
      ins.km,
      ins.inspector_name,
      ins.lokasi_inspeksi,
      ins.tanggal_inspeksi,
      ins.grade_eksterior || '-',
      ins.grade_interior || '-',
      ins.grade_mekanikal || '-',
      ins.grade_rangka || '-',
      ins.total_grade || '-',
      ins.harga_min || 0,
      ins.harga_max || 0,
      ins.status
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_otosure_ACV_Export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-6 border-b border-gray-150">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-sans">
            Dashboard Supervisor & Admin
          </h2>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Analisis Metrik Kualitas, Produktivitas Inspector, dan Persetujuan Sesi Inspeksi
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-lg border border-slate-300 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Ekspor Data (CSV)</span>
          </button>
        </div>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-[#1A2B4A] text-white p-6 rounded-2xl shadow-sm border border-slate-850">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-xs font-bold font-mono tracking-wider text-slate-300 uppercase">
              Total Volume Inspeksi
            </h4>
            <Award className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-3xl font-extrabold tracking-tight">{analytics.total}</p>
          <div className="mt-3 flex items-center space-x-2 text-xs">
            <span className="bg-emerald-900/80 text-emerald-300 px-2 py-0.5 rounded-full font-mono">
              +12% Minggu Ini
            </span>
            <span className="text-slate-400">vs bulan lalu</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-xs font-bold font-mono tracking-wider text-gray-400 uppercase">
              Menunggu Review
            </h4>
            <ShieldAlert className="w-5 h-5 text-amber-500 animate-pulse" />
          </div>
          <p className="text-3xl font-extrabold text-gray-800 tracking-tight">{analytics.pendingReview}</p>
          <div className="mt-3 font-sans text-xs text-amber-600 font-semibold flex items-center space-x-1">
            <span>Butuh otorisasi persetujuan Anda segera</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-xs font-bold font-mono tracking-wider text-gray-400 uppercase">
              Laporan Disetujui (Selesai)
            </h4>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-gray-800 tracking-tight">{analytics.approved}</p>
          <div className="mt-3 font-sans text-xs text-gray-400">
            Telah ditransfer ke sistem database pusat otosure
          </div>
        </div>
      </div>

      {/* Analytics visualization layout (distribusi grade & produktivitas) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        
        {/* SVG Grade Distribution bar chart */}
        <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center space-x-2">
            <BarChart className="w-4 h-4 text-indigo-600" />
            <span>Distribusi Grade Kendaraan Hasil Inspeksi</span>
          </h3>
          
          <div className="flex-grow flex flex-col justify-between h-48 space-y-4">
            {(['A', 'B', 'C', 'D', 'E'] as Grade[]).map((g) => {
              const count = analytics.grades[g] || 0;
              const max = Math.max(...(Object.values(analytics.grades) as number[]), 1);
              const pct = (count / max) * 105;
              
              const colors: Record<Grade, string> = {
                A: 'bg-emerald-500',
                B: 'bg-green-400',
                C: 'bg-amber-400',
                D: 'bg-orange-400',
                E: 'bg-red-500'
              };

              return (
                <div key={g} className="flex items-center space-x-4">
                  <span className="w-4 font-mono font-black text-slate-800 text-sm">{g}</span>
                  <div className="flex-grow bg-slate-100 rounded-full h-4 overflow-hidden relative">
                    <div 
                      className={`${colors[g]} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                  <span className="w-8 text-right font-mono text-xs font-semibold text-slate-500">
                    {count} unit
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inspector Productivity stats list */}
        <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center space-x-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>Produktivitas & Kinerja Inspector</span>
          </h3>
          
          <div className="divide-y divide-gray-100 flex-grow">
            {Object.entries(analytics.inspectorCounts).length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">Belum ada data inspector</div>
            ) : (
              Object.entries(analytics.inspectorCounts)
                .sort((a,b) => (b[1] as number) - (a[1] as number))
                .map(([name, count], idx) => (
                  <div key={name} className="py-3 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-7 h-7 rounded-lg bg-[#1A2B4A]/10 text-[#1A2B4A] flex items-center justify-center font-mono font-bold text-xs">
                        #{idx + 1}
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{name}</span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="text-xs text-gray-400 font-mono">Tepat Waktu</span>
                      <span className="bg-blue-50 text-blue-700 font-mono text-xs font-bold py-1 px-3 rounded-full border border-blue-100">
                        {count} Sesi
                      </span>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Advanced supervisor filter widget */}
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm mb-6">
        <div className="flex items-center space-x-2 text-xs font-bold font-mono text-gray-400 uppercase tracking-widest mb-4">
          <SlidersHorizontal className="w-4 h-4" />
          <span>Alat Penyaringan Presisi</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Search bar */}
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
            <input
              id="sup-search"
              type="text"
              placeholder="Cari No Polisi, Merek, Seri..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl pl-9 pr-4 py-3 focus:outline-none focus:ring-1 focus:ring-[#1A2B4A]"
            />
          </div>

          {/* Clean Inspector filter */}
          <div>
            <select
              id="sup-filter-inspector"
              value={selectedInspector}
              onChange={(e) => setSelectedInspector(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl px-3 py-3 focus:outline-none"
            >
              <option value="all">Semua Inspector</option>
              {uniqueInspectors.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          {/* Location filter */}
          <div>
            <select
              id="sup-filter-location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl px-3 py-3 focus:outline-none"
            >
              <option value="all">Semua Lokasi</option>
              {uniqueLocations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          {/* Filter Grade */}
          <div>
            <select
              id="sup-filter-grade"
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-xl px-3 py-3"
            >
              <option value="all">Semua Grade</option>
              <option value="A">Grade A</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
              <option value="D">Grade D</option>
              <option value="E">Grade E</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main records grid */}
      <div className="bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-semibold text-slate-700">Tidak ada sesi inspeksi terdaftar sesuai filter</p>
            <button 
              onClick={() => {
                setSearchTerm('');
                setSelectedInspector('all');
                setSelectedLocation('all');
                setSelectedGrade('all');
                setSelectedStatus('all');
              }}
              className="mt-2 text-xs font-mono text-blue-600 underline"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-150 text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                  <th className="px-6 py-4">Nomor Polisi</th>
                  <th className="px-6 py-4">Info Kendaraan</th>
                  <th className="px-6 py-4">Nama Inspector</th>
                  <th className="px-6 py-4">Lokasi Sesi</th>
                  <th className="px-6 py-4 text-center">Grade</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map(ins => (
                  <tr key={ins.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-[#1A2B4A] tracking-wider">
                      {ins.no_polisi}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-gray-800">{ins.merek} {ins.seri}</p>
                      <p className="text-[10px] text-gray-400 font-mono mt-0.5">Tahun {ins.tahun} • {ins.km ? ins.km.toLocaleString() : '0'} KM</p>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-gray-700">
                      {ins.inspector_name}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {ins.lokasi_inspeksi}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-block border px-2.5 py-0.5 rounded text-xs font-mono font-extrabold ${
                        ins.total_grade === 'A' ? 'bg-emerald-50 border-emerald-300 text-emerald-700' :
                        ins.total_grade === 'B' ? 'bg-green-50 border-green-200 text-green-700' :
                        ins.total_grade === 'C' ? 'bg-amber-50 border-amber-200 text-amber-700' :
                        ins.total_grade === 'D' ? 'bg-orange-50 border-orange-300 text-orange-700' :
                        'bg-red-50 border-red-300 text-red-700'
                      }`}>
                        {ins.total_grade || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-block border px-3 py-1 rounded-full text-xs font-bold leading-none ${
                        ins.status === 'submitted' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                        ins.status === 'reviewed' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
                        'bg-gray-100 border-gray-200 text-gray-700'
                      }`}>
                        {ins.status === 'submitted' ? 'Menunggu Review' :
                         ins.status === 'reviewed' ? 'Disetujui' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        id={`sup-view-ins-${ins.id}`}
                        onClick={() => onViewReport(ins.id)}
                        className="px-3.5 py-2 hover:bg-[#1A2B4A] hover:text-white border border-[#1A2B4A] text-[#1A2B4A] text-xs font-semibold rounded-lg flex items-center space-x-1.5 ml-auto transition-all"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Kaji Detail</span>
                      </button>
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
