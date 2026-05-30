/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Printer, Share2, ArrowLeft, Shield, CheckCircle, 
  Car, Calendar, HardDrive, DollarSign, UserCheck, MapPin, AlertCircle 
} from 'lucide-react';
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
          
          {/* Metadata layout list (7 cols) */}
          <div className="md:col-span-8 grid grid-cols-2 gap-y-4 gap-x-2 text-xs">
            <div className="flex items-center space-x-2">
              <Car className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Model Kendaraan</p>
                <p className="font-semibold text-gray-800">{inspection.merek} {inspection.seri} ({inspection.tahun})</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <HardDrive className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Kilometer (KM)</p>
                <p className="font-semibold text-gray-800 font-mono">{formatKM(inspection.km)} km</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Tanggal Pemeriksaan</p>
                <p className="font-semibold text-gray-800 font-mono">{inspection.tanggal_inspeksi}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Lokasi / Sesi Cabang</p>
                <p className="font-semibold text-gray-800">{inspection.lokasi_inspeksi}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Nama Inspector</p>
                <p className="font-semibold text-gray-800">{inspection.inspector_name}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Nomor Polisi</p>
                <p className="font-semibold text-gray-800 font-mono tracking-wider">{inspection.no_polisi}</p>
              </div>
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

        {/* Price Suggestions Card */}
        <div className="mb-8 p-5 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex flex-col md:flex-row md:items-center justify-between">
          <div className="flex items-center space-x-3 mb-3 md:mb-0">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h5 className="text-xs font-bold text-indigo-900 uppercase font-mono">Estimasi Harga Rekomendasi</h5>
              <p className="text-[10px] text-indigo-500 font-mono mt-0.5">Rentang nilai penawaran pasar kendaraan bekas</p>
            </div>
          </div>
          <p className="text-lg font-black text-[#1A2B4A] font-mono leading-none">
            {formatRupiah(inspection.harga_min)} - {formatRupiah(inspection.harga_max)}
          </p>
        </div>

        {/* Tabulasi data problematic items */}
        <div className="mb-8">
          <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest mb-3.5">
            Daftar Kerusakan & Problem Kendaraan ({problematicItems.length} Temuan)
          </h4>

          {problematicItems.length === 0 ? (
            <div className="p-6 text-center border rounded-xl bg-slate-50/30 font-semibold text-xs text-gray-550">
              Sempurna. Tidak ada temuan kerusakan mekanikal, interior, ataupun bodi eksterior.
            </div>
          ) : (
            <div className="border border-gray-200 rounded-xl overflow-hidden shadow-inner">
              <div className="grid grid-cols-12 gap-2 bg-slate-100/70 p-3 text-[10px] font-mono font-bold uppercase text-gray-400">
                <div className="col-span-3">Kategori</div>
                <div className="col-span-4">Komponen</div>
                <div className="col-span-5">Deskripsi Masalah</div>
              </div>
              <div className="divide-y divide-gray-150">
                {problematicItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 p-3 text-xs text-gray-700 hover:bg-slate-50 transition-colors">
                    <div className="col-span-3 font-semibold text-indigo-700">{item.section}</div>
                    <div className="col-span-4 font-bold text-slate-800">{item.item}</div>
                    <div className="col-span-5 font-mono text-gray-500">{item.details}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User uploaded photo galleries */}
        {inspection.photos && inspection.photos.length > 0 && (
          <div className="mb-8">
            <h4 className="text-xs font-bold font-mono text-gray-400 uppercase tracking-widest mb-3.5">
              Lampiran Foto Dokumentasi Resmi ({inspection.photos.length} Foto)
            </h4>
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
                    <p className="text-[8px] text-slate-300">ACV-CAMERA • {new Date(p.uploaded_at).toLocaleDateString('id-ID')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
