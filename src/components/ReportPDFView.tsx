/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Printer, Share2, ArrowLeft, Shield, CheckCircle,
  Calendar, MapPin
} from 'lucide-react';
import { PAINT_COMPONENTS_STATIC } from '../data/componentsData';
import { Inspection, Grade } from '../types';
import { formatRupiah, formatKM } from '../utils';

interface ReportPDFViewProps {
  inspection: Inspection;
  onBack: () => void;
  onApproveBySupervisor?: () => void; // only supervisor can approve a submitted draft
  isSupervisorUser?: boolean;
}

export default function ReportPDFView({
  inspection,
  onBack,
  onApproveBySupervisor,
  isSupervisorUser
}: ReportPDFViewProps) {
  const [shareToast, setShareToast] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<'ringkasan' | 'cat' | 'isu' | 'foto'>('ringkasan');

  const getGradeText = (grade: Grade | undefined) => {
    if (!grade) return '-';
    switch (grade) {
      case 'A': return 'Sangat Baik';
      case 'B': return 'Baik';
      case 'C': return 'Cukup';
      case 'D': return 'Kurang Baik';
      case 'E': return 'Buruk';
    }
  };

  const getGradeBadgeStyles = (grade: Grade | undefined) => {
    if (!grade) return 'bg-gray-100 text-gray-700 border-gray-300';
    switch (grade) {
      case 'A': return 'bg-emerald-100 text-emerald-950 border-emerald-300';
      case 'B': return 'bg-green-100 text-green-900 border-green-200';
      case 'C': return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'D': return 'bg-orange-100 text-orange-900 border-orange-300';
      case 'E': return 'bg-red-100 text-red-950 border-red-300';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2400);
  };

  // Aggregate all problematic items across lists for high-contrast presentation
  const problematicItems = React.useMemo(() => {
    const list: { section: string; item: string; details: string }[] = [];

    // Paint thickness issues
    if (inspection.paintThickness?.components) {
      inspection.paintThickness.components.forEach(c => {
        if (c.kondisi === 'TidakNormal') {
          list.push({
            section: 'Ketebalan Cat',
            item: c.nama_komponen,
            details: `Ketebalan ${c.rata2_nilai} µm (siraman/tidak rata)`
          });
        }
      });
    }

    // Exterior issues
    if (inspection.exterior) {
      inspection.exterior.forEach(i => {
        if (i.kondisi !== 'Normal') {
          list.push({
            section: 'Eksterior',
            item: i.komponen,
            details: `Kondisi: [${i.kondisi}] (Level ${i.level_kerusakan || '-'})`
          });
        }
      });
    }

    // Interior issues
    if (inspection.interior?.items) {
      inspection.interior.items.forEach(i => {
        if (i.kondisi !== 'Normal') {
          list.push({
            section: 'Interior',
            item: i.komponen,
            details: `Kondisi: [${i.kondisi}]${i.catatan ? ` - ${i.catatan}` : ''}`
          });
        }
      });
    }

    // Mechanical issues
    if (inspection.mechanical?.items) {
      inspection.mechanical.items.forEach(i => {
        if (i.kondisi !== 'Normal') {
          list.push({
            section: 'Mekanikal & Mesin',
            item: i.komponen,
            details: `Kondisi: ${i.kondisi}`
          });
        }
      });
    }

    // Chassis issues
    if (inspection.chassis?.items) {
      inspection.chassis.items.forEach(i => {
        if (i.kondisi !== 'Normal') {
          list.push({
            section: 'Rangka / Sasis',
            item: i.komponen,
            details: `Kondisi: ${i.kondisi}`
          });
        }
      });
    }

    // Test drive issues
    if (inspection.testDrive?.items) {
      inspection.testDrive.items.forEach(i => {
        if (i.status_periksa !== 'Normal') {
          list.push({
            section: 'Test Drive',
            item: i.komponen,
            details: `Status: ${i.status_periksa}`
          });
        }
      });
    }

    return list;
  }, [inspection]);

  const paintIssueCount = (inspection.paintThickness?.components || []).filter(
    c => c.kondisi === 'TidakNormal' && !c.tidak_dinilai
  ).length;

  const getSummaryCards = () => {
    // Kelayakan Mesin
    const mech = inspection.grade_mekanikal;
    const mechLabel = !mech ? '-' : mech === 'A' || mech === 'B' ? 'DIREKOMENDASIKAN' : mech === 'C' ? 'PERLU PERHATIAN' : 'PERLU PERBAIKAN';
    const mechColor = !mech ? 'text-gray-400' : mech === 'A' || mech === 'B' ? 'text-emerald-600' : mech === 'C' ? 'text-amber-600' : 'text-red-600';

    // Cat
    const hasAllPaintData = (inspection.paintThickness?.components || []).filter(c => !c.tidak_dinilai).length > 0;
    const paintLabel = !hasAllPaintData ? 'TIDAK DIPERIKSA' : paintIssueCount === 0 ? 'CAT ORISINIL' : `${paintIssueCount} TITIK TIDAK NORMAL`;
    const paintColor = !hasAllPaintData ? 'text-gray-400' : paintIssueCount === 0 ? 'text-emerald-600' : 'text-red-600';

    // Kondisi Jalan
    const tdIssues = (inspection.testDrive?.items || []).filter(i => i.status_periksa !== 'Normal' && !i.tidak_dinilai).length;
    const tdTotal = (inspection.testDrive?.items || []).filter(i => !i.tidak_dinilai).length;
    const tdLabel = tdTotal === 0 ? '-' : tdIssues === 0 ? 'PRISTINE / SEHAT' : tdIssues <= 2 ? 'ADA KELUHAN' : 'PERLU SERVIS';
    const tdColor = tdTotal === 0 ? 'text-gray-400' : tdIssues === 0 ? 'text-emerald-600' : tdIssues <= 2 ? 'text-amber-600' : 'text-red-600';

    // Sasis Rangka
    const chassisLabel = inspection.bebas_tabrak ? '100% BEBAS TABRAK' : 'BEKAS TABRAK';
    const chassisColor = inspection.bebas_tabrak ? 'text-emerald-600' : 'text-red-600';

    return [
      { label: 'Kelayakan Mesin', value: mechLabel, color: mechColor },
      { label: 'Cat Paint Thickness', value: paintLabel, color: paintColor },
      { label: 'Kondisi Jalan (Test Drive)', value: tdLabel, color: tdColor },
      { label: 'Sasis Rangka', value: chassisLabel, color: chassisColor },
    ];
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Document header action bar */}
      <div className="flex justify-between items-center mb-6 print:hidden">
        <button
          onClick={onBack}
          className="flex items-center space-x-1.5 text-sm font-semibold text-gray-500 hover:text-gray-800"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>

        <div className="flex space-x-2">
          {isSupervisorUser && inspection.status === 'submitted' && onApproveBySupervisor && (
            <button
              onClick={onApproveBySupervisor}
              className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Setujui Sesi (Approve)</span>
            </button>
          )}

          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold text-xs px-4 py-2 rounded-xl"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / PDF</span>
          </button>

          <button
            onClick={handleShare}
            className="flex items-center space-x-1.5 bg-indigo-600 text-white hover:bg-indigo-700 font-semibold text-xs px-4 py-2 rounded-xl"
          >
            <Share2 className="w-4 h-4" />
            <span>Bagikan</span>
          </button>
        </div>
      </div>

      {shareToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-mono font-bold animate-bounce flex items-center">
          <Share2 className="w-4 h-4 text-indigo-400 mr-2" />
          <span>Tautan Laporan Sesi Tersalin ke Clipboard!</span>
        </div>
      )}

      {/* Styled Printable report canvas */}
      <div className="bg-white rounded-3xl border border-gray-250 p-8 shadow-sm print:border-none print:shadow-none print:p-0">
        
        {/* otosure ACV Letterhead */}
        <div className="flex justify-between items-start pb-6 border-b border-gray-200 mb-8">
          <div>
            <div className="flex items-center space-x-2 text-[#1A2B4A] font-black text-xl mb-1.5">
              <Shield className="w-6 h-6 text-[#1A2B4A]" />
              <span className="font-mono tracking-widest uppercase text-base">otosure AUTO CERTIFIED</span>
            </div>
            <p className="text-xs text-gray-500 font-sans tracking-wide">
              Laporan Hasil Pemeriksaan Teknis Kendaraan Bersertifikat
            </p>
          </div>
          <div className="text-right">
            <span className={`inline-block border px-3 py-1 rounded-full text-xs font-semibold uppercase font-mono ${
              inspection.status === 'reviewed' ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}>
              {inspection.status === 'reviewed' ? 'Selesai & Disetujui' : 'Menunggu Review'}
            </span>
            <p className="text-[10px] font-mono text-gray-400 mt-1.5">No Referensi: ACV-{inspection.id.toUpperCase()}</p>
          </div>
        </div>

        {/* Top summary container */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
          
          {/* Identitas kendaraan + detail grid */}
          <div className="md:col-span-8 flex flex-col gap-4">

            {/* Header identitas */}
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[9px] font-mono font-bold uppercase text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full tracking-widest">
                  Laporan Offisial
                </span>
                <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest">Penilaian</span>
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none">
                {inspection.merek} {inspection.seri}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {inspection.cc ? `${inspection.cc} CC` : ''}{inspection.cc && inspection.transmisi ? ' + ' : ''}{inspection.transmisi ? `Transmisi ${inspection.transmisi}` : ''}{(inspection.cc || inspection.transmisi) && inspection.tahun ? ` (${inspection.tahun})` : inspection.tahun ? `(${inspection.tahun})` : ''}
              </p>
              <div className="flex gap-2 mt-2.5">
                <span className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md border ${
                  inspection.bebas_banjir
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-600 border-red-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${inspection.bebas_banjir ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  BEBAS BANJIR
                </span>
                <span className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md border ${
                  inspection.bebas_tabrak
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-600 border-red-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${inspection.bebas_tabrak ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  BEBAS TABRAK
                </span>
              </div>
            </div>

            {/* Grid detail 3 kolom */}
            <div className="grid grid-cols-3 gap-x-4 gap-y-3 text-xs">
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Nomor Polisi</p>
                <p className="font-semibold text-gray-800 font-mono tracking-wider">{inspection.no_polisi}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Bahan Bakar</p>
                <p className="font-semibold text-gray-800">{inspection.bahan_bakar || '-'}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Jarak Tempuh (KM)</p>
                <p className="font-semibold text-gray-800 font-mono">{formatKM(inspection.km)} KM</p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Kapasitas Mesin</p>
                <p className="font-semibold text-gray-800">{inspection.cc ? `${inspection.cc} CC` : '-'}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Warna Unit</p>
                <p className="font-semibold text-gray-800 uppercase">{inspection.warna || '-'}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Model</p>
                <p className="font-semibold text-gray-800">{inspection.model || '-'}</p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Tanggal Inspeksi</p>
                <p className="font-semibold text-gray-800 font-mono">
                  {inspection.tanggal_inspeksi.split('-').reverse().join('/')}
                </p>
              </div>
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Nomor Sasis Rangka</p>
                <p className="font-semibold text-gray-800 font-mono tracking-wider">{inspection.nomor_rangka || '-'}</p>
              </div>
            </div>

            {/* Bottom bar: STNK + Lokasi */}
            <div className="flex flex-wrap items-center gap-4 bg-white rounded-lg border border-gray-200 px-4 py-2.5 text-xs">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-[9px] font-mono font-bold text-gray-400 uppercase">Masa Pajak STNK:</span>
                <span className="font-bold text-gray-800">{inspection.masa_berlaku_pajak || '-'}</span>
              </span>
              <span className="text-gray-300 hidden sm:inline">|</span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                <span className="text-[9px] font-mono font-bold text-gray-400 uppercase">Lokasi:</span>
                <span className="font-bold text-gray-800 uppercase">{inspection.lokasi_inspeksi}</span>
              </span>
            </div>
          </div>

          {/* Large Overall badge (5 cols) */}
          <div className="md:col-span-4 bg-white rounded-xl p-5 border border-slate-200 shadow-sm text-center flex flex-col justify-center items-center">
            <h5 className="text-[9px] uppercase font-mono font-bold text-gray-400">Grade Kelulusan Akhir</h5>
            <div className={`w-16 h-16 border rounded-2xl flex items-center justify-center text-4xl font-extrabold mt-2 font-mono ${getGradeBadgeStyles(inspection.total_grade)}`}>
              {inspection.total_grade || '-'}
            </div>
            <p className="text-xs font-semibold text-gray-700 mt-2">{getGradeText(inspection.total_grade)}</p>
          </div>
        </div>

        {/* Categories Grade Breakdowns */}
        <div className="mb-8">
          <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest mb-3.5">
            Rincian Kategori Kualitas (Breakdown)
          </h4>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
            <div className="bg-slate-50/50 p-4 rounded-xl border border-gray-150">
              <p className="text-[10px] uppercase font-mono font-bold text-gray-400">Eksterior</p>
              <span className={`inline-block w-8 h-8 rounded-lg mt-1.5 leading-8 font-mono font-extrabold text-sm border ${getGradeBadgeStyles(inspection.grade_eksterior)}`}>
                {inspection.grade_eksterior || '-'}
              </span>
              <p className="text-[10px] text-gray-500 mt-1">{getGradeText(inspection.grade_eksterior)}</p>
            </div>

            <div className="bg-slate-50/50 p-4 rounded-xl border border-gray-150">
              <p className="text-[10px] uppercase font-mono font-bold text-gray-400">Interior</p>
              <span className={`inline-block w-8 h-8 rounded-lg mt-1.5 leading-8 font-mono font-extrabold text-sm border ${getGradeBadgeStyles(inspection.grade_interior)}`}>
                {inspection.grade_interior || '-'}
              </span>
              <p className="text-[10px] text-gray-500 mt-1">{getGradeText(inspection.grade_interior)}</p>
            </div>

            <div className="bg-slate-50/50 p-4 rounded-xl border border-gray-150">
              <p className="text-[10px] uppercase font-mono font-bold text-gray-400">Mekanikal & Mesin</p>
              <span className={`inline-block w-8 h-8 rounded-lg mt-1.5 leading-8 font-mono font-extrabold text-sm border ${getGradeBadgeStyles(inspection.grade_mekanikal)}`}>
                {inspection.grade_mekanikal || '-'}
              </span>
              <p className="text-[10px] text-gray-500 mt-1">{getGradeText(inspection.grade_mekanikal)}</p>
            </div>

            <div className="bg-slate-50/50 p-4 rounded-xl border border-gray-150">
              <p className="text-[10px] uppercase font-mono font-bold text-gray-400">Rangka / Chassis</p>
              <span className={`inline-block w-8 h-8 rounded-lg mt-1.5 leading-8 font-mono font-extrabold text-sm border ${getGradeBadgeStyles(inspection.grade_rangka)}`}>
                {inspection.grade_rangka || '-'}
              </span>
              <p className="text-[10px] text-gray-500 mt-1">{getGradeText(inspection.grade_rangka)}</p>
            </div>
          </div>
        </div>

        {/* Price Range Card */}
        <div className="mb-8 px-6 py-5 bg-white border border-gray-150 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between gap-6">
            {/* Harga min */}
            <div className="shrink-0 text-left">
              <p className="text-[9px] font-mono font-bold uppercase text-violet-500 tracking-widest mb-1">Harga Terendah</p>
              <p className="text-xl font-black text-violet-700 font-mono leading-none">
                {formatRupiah(inspection.harga_min)}
              </p>
            </div>

            {/* Gradient bar */}
            <div className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
              <div className="relative w-full h-2 rounded-full overflow-hidden"
                style={{ background: 'linear-gradient(to right, #7C3AED, #06B6D4)' }}>
                <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-400 shadow-sm" />
              </div>
              <p className="text-[9px] font-mono font-bold uppercase text-gray-400 tracking-widest text-center whitespace-nowrap">
                Rentang Rekomendasi Pasar Mobil Bekas
              </p>
            </div>

            {/* Harga max */}
            <div className="shrink-0 text-right">
              <p className="text-[9px] font-mono font-bold uppercase text-teal-500 tracking-widest mb-1">Harga Tertinggi</p>
              <p className="text-xl font-black text-teal-600 font-mono leading-none">
                {formatRupiah(inspection.harga_max)}
              </p>
            </div>
          </div>
        </div>

        {/* Tabbed report sections */}
        <div className="mb-8 print:hidden">
          {/* Tab navigation */}
          <div className="flex overflow-x-auto border-b border-gray-200 mb-6 gap-0">
            {([
              { key: 'ringkasan', label: 'Ringkasan & Catatan' },
              { key: 'cat',       label: `Peta Ketebalan Cat (${paintIssueCount})` },
              { key: 'isu',       label: `Checklist Isu (${problematicItems.length})` },
              { key: 'foto',      label: 'Arsip Foto Unit' },
            ] as const).map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`shrink-0 px-4 py-2.5 text-[10px] font-mono font-bold uppercase tracking-widest transition-colors border-b-2 -mb-px ${
                  activeTab === tab.key
                    ? 'border-[#1A2B4A] bg-[#1A2B4A] text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Ringkasan & Catatan */}
          {activeTab === 'ringkasan' && (
            <div className="space-y-6">
              {/* Inspector notes */}
              <div className="border border-gray-150 rounded-xl p-5 bg-white">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-[10px] font-mono font-bold uppercase text-gray-400 tracking-widest">⊞ Analisis Catatan Inspector Profesional</span>
                </div>
                <blockquote className="border-l-4 border-indigo-300 pl-4 text-xs text-gray-600 italic leading-relaxed">
                  "{inspection.catatan_inspector?.trim()
                    ? inspection.catatan_inspector
                    : 'Tidak ada catatan khusus dari inspector. Unit dalam kondisi standar pemakaian normal.'}"
                </blockquote>
                {inspection.obd_result_url && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-[9px] font-mono font-bold uppercase text-gray-400 mb-2 tracking-widest">
                      Akses Laporan OBD Scan (On-Board Diagnostics) :
                    </p>
                    <a
                      href={inspection.obd_result_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 border border-indigo-200 bg-indigo-50 rounded-lg px-3 py-1.5"
                    >
                      Buka Hasil Scanner OBD OtoInspectra ↗
                    </a>
                  </div>
                )}
              </div>

              {/* 4 summary cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {getSummaryCards().map(card => (
                  <div key={card.label} className="border border-gray-150 rounded-xl p-4 bg-white text-center">
                    <p className="text-[9px] font-mono font-bold uppercase text-gray-400 tracking-widest mb-2 leading-relaxed">{card.label}</p>
                    <p className={`text-sm font-black tracking-tight ${card.color}`}>{card.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Peta Ketebalan Cat */}
          {activeTab === 'cat' && (
            <div>
              {(inspection.paintThickness?.components || []).filter(c => !c.tidak_dinilai && c.rata2_nilai > 0).length === 0 ? (
                <div className="p-8 text-center border rounded-xl bg-slate-50/30 text-xs text-gray-400 font-mono">
                  Data ketebalan cat belum diinput.
                </div>
              ) : (() => {
                const savedById = new Map(
                  (inspection.paintThickness?.components || []).map(c => [c.nama_komponen, c])
                );
                // Gabungkan semua 11 komponen statis dengan data aktual
                const activeComponents = PAINT_COMPONENTS_STATIC.map((cs, idx) => {
                  const saved = savedById.get(cs.nama);
                  return {
                    id: saved?.id || `paint_${idx}`,
                    no: idx + 1,
                    nama_komponen: cs.nama,
                    sub_parts: saved?.tidak_dinilai
                      ? cs.subParts.map(n => ({ nama: n, nilai: 0 }))
                      : saved?.sub_parts?.length
                        ? saved.sub_parts
                        : cs.subParts.map(n => ({ nama: n, nilai: 0 })),
                    rata2_nilai: saved?.rata2_nilai || 0,
                    kondisi: saved?.kondisi || 'Normal' as const,
                    tidak_dinilai: saved?.tidak_dinilai || false,
                    hasData: !!saved && saved.rata2_nilai > 0
                  };
                });
                const half = Math.ceil(activeComponents.length / 2);
                const leftCol = activeComponents.slice(0, half);
                const rightCol = activeComponents.slice(half);

                const renderColumn = (comps: typeof activeComponents) => (
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/80 text-[9px] font-mono font-bold uppercase text-gray-400">
                        <th className="px-2 py-2 text-left w-6">No.</th>
                        <th className="px-2 py-2 text-left">Komponen</th>
                        <th className="px-2 py-2 text-right w-14">Nilai</th>
                        <th className="px-2 py-2 text-center w-20">Rata2 Nilai</th>
                        <th className="px-2 py-2 text-center w-24">Kondisi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comps.map(c => {
                        const rowSpan = c.sub_parts.length || 1;
                        const nameColor = c.tidak_dinilai ? 'text-slate-400 line-through' : c.hasData ? 'text-violet-700' : 'text-slate-400';
                        const avgColor = c.tidak_dinilai ? 'text-slate-400' : c.hasData ? (c.kondisi === 'Normal' ? 'text-emerald-600' : 'text-red-600') : 'text-slate-400';
                        const kondisiLabel = c.tidak_dinilai ? 'Tidak Dinilai' : !c.hasData ? 'Belum Diisi' : c.kondisi === 'Normal' ? 'Normal' : 'Tidak Normal';

                        if (!c.sub_parts.length) {
                          return (
                            <tr key={c.id} className="border-t border-gray-100 bg-slate-50/40">
                              <td className={`px-2 py-2 font-bold text-[10px] ${nameColor}`}>{c.no}.</td>
                              <td className={`px-2 py-2 font-semibold ${nameColor}`}>{c.nama_komponen}</td>
                              <td className="px-2 py-2 text-right text-gray-300 font-mono">–</td>
                              <td className="px-2 py-2 text-center text-gray-300 font-mono">–</td>
                              <td className={`px-2 py-2 text-center text-[10px] font-bold ${avgColor}`}>{kondisiLabel}</td>
                            </tr>
                          );
                        }

                        return c.sub_parts.map((sp, spIdx) => (
                          <tr key={`${c.id}-${spIdx}`} className={`border-t border-gray-100 hover:bg-slate-50/50 ${!c.hasData ? 'bg-slate-50/40' : ''}`}>
                            {spIdx === 0 && (
                              <td rowSpan={rowSpan} className={`px-2 py-1.5 align-top font-bold text-[10px] ${nameColor}`}>
                                {c.no}.
                              </td>
                            )}
                            {spIdx === 0 ? (
                              <td className={`px-2 py-1.5 font-semibold ${nameColor}`}>{c.nama_komponen}</td>
                            ) : (
                              <td className="px-2 py-1 text-gray-400 pl-4 text-[10px]">{sp.nama}</td>
                            )}
                            <td className={`px-2 py-1 text-right font-mono ${c.hasData && sp.nilai > 0 ? 'text-gray-700' : 'text-gray-300'}`}>
                              {c.hasData && sp.nilai > 0 ? sp.nilai : '–'}
                            </td>
                            {spIdx === 0 && (
                              <td rowSpan={rowSpan} className={`px-2 py-1 text-center font-bold font-mono align-middle ${avgColor}`}>
                                {c.hasData ? c.rata2_nilai : '–'}
                              </td>
                            )}
                            {spIdx === 0 && (
                              <td rowSpan={rowSpan} className={`px-2 py-1 text-center font-bold align-middle text-[10px] ${avgColor}`}>
                                {kondisiLabel}
                              </td>
                            )}
                          </tr>
                        ));
                      })}
                    </tbody>
                  </table>
                );

                return (
                  <div className="space-y-5">
                    {/* Info card: diagram + keterangan */}
                    <div className="border border-violet-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Diagram area */}
                      <div className="flex flex-col items-center">
                        <p className="text-xs font-semibold text-gray-600 mb-3">Area Inspeksi</p>
                        <div className="relative w-[200px] h-[200px]">
                          <svg viewBox="0 0 100 200" className="w-full h-full" fill="white">
                            <path d="M25,25 Q50,0 75,25 L80,50 L85,90 L85,150 L80,185 Q50,205 20,185 L15,150 L15,90 L20,50 Z" stroke="#CBD5E1" strokeWidth="2"/>
                            <rect x="25" y="65" width="50" height="75" rx="8" fill="#F1F5F9" stroke="#E2E8F0"/>
                            <path d="M25,65 Q50,55 75,65" stroke="#CBD5E1" strokeWidth="2" fill="none"/>
                            <path d="M25,140 Q50,150 75,140" stroke="#CBD5E1" strokeWidth="2" fill="none"/>
                            <path d="M25,25 L35,55 L65,55 L75,25" stroke="#CBD5E1" strokeWidth="1.5" fill="none"/>
                          </svg>
                          {/* Numbered dots */}
                          {[
                            { n:1, style:{top:'13%',left:'50%',transform:'translateX(-50%)'}},
                            { n:2, style:{bottom:'10%',left:'50%',transform:'translateX(-50%)'}},
                            { n:3, style:{top:'46%',left:'50%',transform:'translateX(-50%)'}},
                            { n:4, style:{top:'20%',left:'8%'}},
                            { n:5, style:{top:'40%',left:'8%'}},
                            { n:6, style:{top:'56%',left:'8%'}},
                            { n:7, style:{bottom:'20%',left:'8%'}},
                            { n:8, style:{top:'20%',right:'8%'}},
                            { n:9, style:{top:'40%',right:'8%'}},
                            { n:10,style:{top:'56%',right:'8%'}},
                            { n:11,style:{bottom:'20%',right:'8%'}},
                          ].map(dot => (
                            <div key={dot.n} className="absolute w-5 h-5 rounded-full bg-violet-600 text-white text-[8px] font-bold flex items-center justify-center shadow" style={dot.style as React.CSSProperties}>
                              {dot.n}
                            </div>
                          ))}
                        </div>
                        <p className="text-[9px] text-gray-400 text-center mt-2 max-w-[200px] leading-relaxed">
                          *Ilustrasi diatas merupakan gambaran area inspeksi, namun tiap mobil memiliki komponen yang berbeda dari ilustrasi yang ada di atas
                        </p>
                      </div>

                      {/* Legend */}
                      <div className="flex flex-col justify-center space-y-4">
                        <div>
                          <p className="text-sm font-bold text-gray-700 mb-2">Keterangan:</p>
                          <p className="text-xs text-gray-500">Satuan ketebalan cat = mikron</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-emerald-600 mb-1">Kondisi Normal</p>
                          <p className="text-xs text-gray-500">Rata-rata nilai &lt; 145 mikron.</p>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-red-600 mb-1">Kondisi Tidak Normal</p>
                          <p className="text-xs text-gray-500 leading-relaxed">
                            Rata-rata nilai &gt; 145 mikron, jika ada nilai absolut dari komponen dikurangi rata-rata nilai total hasilnya &gt; 30.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Summary line */}
                    <p className="text-xs text-center text-gray-600">
                      Berikut hasil pengecekan terhadap ketebalan cat kendaraan anda:<br />
                      <span className="font-bold text-gray-900">
                        Hasil (Rata-rata Keseluruhan): {inspection.paintThickness?.rata_rata_keseluruhan} mikron
                      </span>
                    </p>

                    {/* Two-column detail table */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="border border-gray-200 rounded-xl overflow-hidden">{renderColumn(leftCol)}</div>
                      {rightCol.length > 0 && (
                        <div className="border border-gray-200 rounded-xl overflow-hidden">{renderColumn(rightCol)}</div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Tab 3: Checklist Isu */}
          {activeTab === 'isu' && (
            <div>
              {problematicItems.length === 0 ? (
                <div className="p-8 text-center border rounded-xl bg-emerald-50/30 font-semibold text-xs text-emerald-700">
                  Sempurna. Tidak ada temuan kerusakan mekanikal, interior, ataupun bodi eksterior.
                </div>
              ) : (() => {
                // Group items by section
                const sectionGroups = new Map<string, typeof problematicItems>();
                problematicItems.forEach(item => {
                  if (!sectionGroups.has(item.section)) sectionGroups.set(item.section, []);
                  sectionGroups.get(item.section)!.push(item);
                });

                const getSectionNotes = (section: string) => {
                  switch (section) {
                    case 'Mekanikal & Mesin': return inspection.mechanical?.catatan_general;
                    case 'Eksterior': return inspection.catatan_inspector;
                    case 'Interior': return inspection.interior?.catatan_general;
                    case 'Rangka / Sasis': return inspection.chassis?.catatan_general;
                    case 'Test Drive': return inspection.testDrive?.catatan_general;
                    default: return '';
                  }
                };

                const getSectionPhotos = (items: typeof problematicItems) => {
                  const itemNames = new Set(items.map(i => i.item));
                  return (inspection.photos || []).filter(p =>
                    p.category === 'damage_detail' && (
                      (p.komponen_ref && itemNames.has(p.komponen_ref)) ||
                      items.some(i => p.sub_label?.startsWith(`${i.item} >`))
                    )
                  );
                };

                return (
                  <div className="space-y-8">
                    {Array.from(sectionGroups.entries()).map(([section, items]) => {
                      const notes = getSectionNotes(section)?.trim();
                      const photos = getSectionPhotos(items);
                      const rows = photos.length > 0 ? photos : [null];

                      return (
                        <div key={section} className="space-y-5">
                          {rows.map((photo, rowIdx) => (
                            <div key={rowIdx}>
                              <h3 className="text-sm font-black text-slate-900 mb-3">{section}</h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                {/* Issues card */}
                                <div className="border-l-4 border-red-400 bg-red-50 rounded-r-xl p-4 space-y-3">
                                  <div>
                                    <p className="text-xs font-bold text-slate-800 mb-2">Butuh Perhatian / Ada Kerusakan:</p>
                                    <ul className="space-y-1">
                                      {items.map((item, i) => (
                                        <li key={i} className="text-xs text-slate-600 italic">- {item.item}</li>
                                      ))}
                                    </ul>
                                  </div>
                                  {notes && (
                                    <>
                                      <hr className="border-red-200" />
                                      <div>
                                        <p className="text-xs font-bold text-slate-800 mb-1">Catatan Inspektor:</p>
                                        <p className="text-xs text-slate-600 italic">"{notes}"</p>
                                      </div>
                                    </>
                                  )}
                                </div>

                                {/* Photo */}
                                {photo ? (
                                  <div className="border border-gray-200 rounded-xl overflow-hidden bg-slate-50">
                                    <img
                                      src={photo.file_url || photo.thumbnail_url}
                                      alt={photo.sub_label}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                ) : (
                                  <div className="border border-dashed border-gray-200 rounded-xl flex items-center justify-center text-[10px] text-gray-400 font-mono min-h-[100px]">
                                    Tidak ada foto terlampir
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* Tab 4: Arsip Foto Unit */}
          {activeTab === 'foto' && (
            <div>
              {(!inspection.photos || inspection.photos.length === 0) ? (
                <div className="p-8 text-center border rounded-xl bg-slate-50/30 text-xs text-gray-400 font-mono">
                  Belum ada foto dokumentasi yang dilampirkan.
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {inspection.photos.map((p) => (
                    <div key={p.id} className="relative rounded-xl border border-gray-200 overflow-hidden group shadow-sm">
                      <img
                        src={p.file_url}
                        alt={p.sub_label}
                        referrerPolicy="no-referrer"
                        className="w-full h-32 object-cover object-center group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-slate-900/70 text-white p-2 text-[10px] font-mono">
                        <p className="font-bold truncate">{p.sub_label}</p>
                        <p className="text-[8px] text-slate-300">ACV-CAMERA · {new Date(p.uploaded_at).toLocaleDateString('id-ID')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Print-only: flat sections (no tabs) */}
        <div className="hidden print:block mb-8">
          <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest mb-3">
            Daftar Kerusakan ({problematicItems.length} Temuan)
          </h4>
          {problematicItems.length === 0 ? (
            <div className="p-4 text-center border rounded-xl text-xs text-gray-500">
              Tidak ada temuan kerusakan.
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden text-xs">
              {problematicItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 p-2 border-b last:border-0">
                  <span className="text-indigo-700 font-semibold">{item.section}</span>
                  <span className="font-bold">{item.item}</span>
                  <span className="text-gray-500 font-mono">{item.details}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Final signatures disclaimer footer */}
        <div className="pt-6 border-t border-gray-200 flex flex-col md:flex-row justify-between text-[10px] text-gray-400 font-mono space-y-4 md:space-y-0">
          <div>
            <p>DISCLAIMER:</p>
            <p className="max-w-md mt-0.5 leading-relaxed">
              Harga di atas adalah estimasi pasaran berdasarkan kondisi teknis kendaraan pada tanggal inspeksi, tidak dapat dijadikan sebagai acuan mengikat secara resmi.
            </p>
          </div>
          <div className="text-left md:text-right flex flex-col md:items-end justify-center">
            <p>TEREGISTRASI CABANG otosure</p>
            <p className="text-[#1A2B4A] font-bold font-sans mt-0.5 uppercase tracking-wide">
              {inspection.lokasi_inspeksi}
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
