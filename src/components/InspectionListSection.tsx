/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Ban, Camera, LoaderCircle, MinusCircle, Search } from 'lucide-react';
import {
  KODE_KONDISI_EKSTERIOR,
  KODE_KONDISI_INTERIOR,
  KODE_KONDISI_MEKANIKAL
} from '../data/componentsData';

interface InspectionListItem {
  id: string;
  komponen: string;
  kondisi?: string;
  level_kerusakan?: number | null;
  catatan?: string;
  scan_status?: 'unchecked' | 'normal' | 'needs_detail' | 'completed';
  status_periksa?: string;
  tidak_dinilai?: boolean;
}

interface InspectionListSectionProps {
  sectionType: 'exterior' | 'interior' | 'mechanical' | 'chassis' | 'testDrive';
  items: InspectionListItem[];
  catatanGeneral: string;
  title?: string;
  description?: string;
  processingPhotoLabel?: string | null;
  getPhotoCount?: (item: InspectionListItem) => number;
  onRequestPhoto?: (item: InspectionListItem, source: 'camera' | 'gallery') => void;
  onChangeItems: (updatedItems: any[]) => void;
  onChangeCatatanGeneral: (text: string) => void;
}

export default function InspectionListSection({
  sectionType,
  items,
  catatanGeneral,
  title,
  description,
  processingPhotoLabel,
  getPhotoCount,
  onRequestPhoto,
  onChangeItems,
  onChangeCatatanGeneral
}: InspectionListSectionProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterProblematic, setFilterProblematic] = React.useState(false);

  const handleUpdateItem = (index: number, fields: Partial<InspectionListItem>) => {
    const updated = [...items];
    updated[index] = { ...updated[index], ...fields };
    onChangeItems(updated);
  };

  const handleToggleTidakDinilai = (index: number) => {
    const item = items[index];
    const next = !item.tidak_dinilai;
    handleUpdateItem(index, {
      tidak_dinilai: next,
      // Reset kondisi ke Normal saat ditandai tidak dinilai
      ...(next ? { kondisi: 'Normal', level_kerusakan: null, catatan: '', status_periksa: 'Normal' } : {})
    });
  };

  const filteredItems = React.useMemo(() => {
    return items.map((item, index) => ({ item, index })).filter(({ item }) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = item.komponen.toLowerCase().includes(q);
      const isProblematic = item.tidak_dinilai
        ? false
        : sectionType === 'testDrive'
          ? item.status_periksa !== 'Normal'
          : item.kondisi !== 'Normal';
      const matchesProblemOnly = !filterProblematic || isProblematic;
      return matchesSearch && matchesProblemOnly;
    });
  }, [items, searchQuery, filterProblematic, sectionType]);

  const handleAutoFillAllNormal = () => {
    const filled = items.map(item => ({
      ...item,
      kondisi: item.tidak_dinilai ? item.kondisi : 'Normal',
      level_kerusakan: item.tidak_dinilai ? item.level_kerusakan : null,
      scan_status: (sectionType === 'exterior' && !item.tidak_dinilai) ? 'normal' as const : item.scan_status,
      status_periksa: item.tidak_dinilai ? item.status_periksa : 'Normal'
    }));
    onChangeItems(filled);
  };

  const handleAutoFillWithIssues = () => {
    const filled = items.map((item, idx) => {
      if (item.tidak_dinilai) return item;
      if (idx === 2) {
        return {
          ...item,
          kondisi: sectionType === 'exterior' ? 'A' : sectionType === 'interior' ? 'a' : 'Rusak',
          level_kerusakan: 2,
          scan_status: sectionType === 'exterior' ? 'completed' as const : item.scan_status,
          status_periksa: 'Tidak Normal',
          catatan: 'Terdeteksi baret agak dalam'
        };
      }
      if (idx === 7 && (sectionType === 'exterior' || sectionType === 'interior')) {
        return {
          ...item,
          kondisi: sectionType === 'exterior' ? 'U' : 'd',
          level_kerusakan: 3,
          scan_status: sectionType === 'exterior' ? 'completed' as const : item.scan_status,
          status_periksa: 'Tidak Normal',
          catatan: 'Penyok minor'
        };
      }
      return {
        ...item,
        kondisi: 'Normal',
        level_kerusakan: null,
        scan_status: sectionType === 'exterior' ? 'normal' as const : item.scan_status,
        status_periksa: 'Normal'
      };
    });
    onChangeItems(filled);
  };

  const tidakDinilaiCount = items.filter(i => i.tidak_dinilai).length;

  return (
    <div className="space-y-6">
      {title && (
        <div className="border-b border-slate-100 pb-4">
          <h4 className="text-base font-bold text-slate-800">{title}</h4>
          {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
        </div>
      )}

      {/* Toolbar */}
      <div className="p-4 bg-slate-50 border border-gray-150 rounded-xl flex flex-col md:flex-row md:items-center md:justify-between space-y-3.5 md:space-y-0">
        <div className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4">
          <div className="relative min-w-[240px]">
            <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-gray-400" />
            <input
              id={`section-search-${sectionType}`}
              type="text"
              placeholder={`Cari dari ${items.length} komponen...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs font-sans border border-gray-250 bg-white text-gray-800 rounded-lg pl-9 pr-3 py-2 focus:outline-none"
            />
          </div>
          <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              id={`filter-prob-checkbox-${sectionType}`}
              type="checkbox"
              checked={filterProblematic}
              onChange={(e) => setFilterProblematic(e.target.checked)}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-300 w-4 h-4"
            />
            <span>Hanya yang Bermasalah</span>
          </label>
          {tidakDinilaiCount > 0 && (
            <span className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
              <MinusCircle className="w-3.5 h-3.5" />
              {tidakDinilaiCount} tidak dinilai
            </span>
          )}
        </div>
        <div className="flex space-x-2">
          <button id={`autofill-normal-${sectionType}`} type="button" onClick={handleAutoFillAllNormal}
            className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[10px] font-bold py-1 px-2.5 rounded-lg cursor-pointer">
            Auto-Normal
          </button>
          <button id={`autofill-issues-${sectionType}`} type="button" onClick={handleAutoFillWithIssues}
            className="bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 text-[10px] font-bold py-1 px-2.5 rounded-lg cursor-pointer">
            Auto-Masalah
          </button>
        </div>
      </div>

      {/* Grid item list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[460px] overflow-y-auto pr-1">
        {filteredItems.length === 0 ? (
          <div className="col-span-1 md:col-span-2 p-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-gray-200">
            <Ban className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-gray-700">Tidak ada komponen ditemukan</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Ubah kriteria pencarian atau filter</p>
          </div>
        ) : (
          filteredItems.map(({ item, index }) => {
            const isTD = !!item.tidak_dinilai;
            const isNormal = sectionType === 'testDrive'
              ? item.status_periksa === 'Normal'
              : item.kondisi === 'Normal';
            const damagePhotoLabel = `${item.komponen} > ${sectionType === 'testDrive' ? item.status_periksa : item.kondisi}`;
            const isProcessingPhoto = processingPhotoLabel === damagePhotoLabel;
            const photoCount = getPhotoCount?.(item) || 0;

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all flex flex-col space-y-3 shadow-sm ${
                  isTD
                    ? 'bg-slate-50 border-slate-200'
                    : isNormal
                      ? 'bg-white border-gray-100'
                      : 'bg-red-50/30 border-red-200 ring-1 ring-red-100/50'
                }`}
              >
                {/* Header baris */}
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <h5 className={`text-xs font-bold leading-tight ${isTD ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                      {item.komponen}
                    </h5>
                    <p className="text-[9px] font-mono text-gray-400 mt-0.5">ID: {item.id}</p>
                  </div>

                  {/* Kondisi select atau badge tidak dinilai */}
                  {isTD ? (
                    <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-full border bg-slate-100 text-slate-500 border-slate-200 shrink-0">
                      <MinusCircle className="w-3 h-3" /> Tidak dinilai
                    </span>
                  ) : (
                    <>
                      {sectionType === 'exterior' && (
                        <select id={`cond-select-${item.id}`} value={item.kondisi}
                          onChange={(e) => handleUpdateItem(index, {
                            kondisi: e.target.value,
                            level_kerusakan: e.target.value === 'Normal' ? null : (item.level_kerusakan || 2),
                            scan_status: e.target.value === 'Normal' ? 'normal' : 'completed'
                          })}
                          className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800 max-w-[160px] shrink-0">
                          <option value="Normal">✓ Normal</option>
                          {KODE_KONDISI_EKSTERIOR.filter(x => x.kode !== 'Normal').map(x => (
                            <option key={x.kode} value={x.kode}>{x.kode} - {x.keterangan}</option>
                          ))}
                        </select>
                      )}
                      {sectionType === 'interior' && (
                        <select id={`cond-select-${item.id}`} value={item.kondisi}
                          onChange={(e) => handleUpdateItem(index, {
                            kondisi: e.target.value,
                            level_kerusakan: e.target.value === 'Normal' ? null : (item.level_kerusakan || 2)
                          })}
                          className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800 max-w-[160px] shrink-0">
                          <option value="Normal">✓ Normal</option>
                          <optgroup label="Kondisi Interior">
                            {KODE_KONDISI_INTERIOR.filter(x => x.kode !== 'Normal').map(x => (
                              <option key={x.kode} value={x.kode}>{x.kode} - {x.keterangan}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Kerusakan Fisik">
                            {KODE_KONDISI_EKSTERIOR.filter(x => ['S','SC','U','X','Y'].includes(x.kode)).map(x => (
                              <option key={x.kode} value={x.kode}>{x.kode} - {x.keterangan}</option>
                            ))}
                          </optgroup>
                        </select>
                      )}
                      {(sectionType === 'mechanical' || sectionType === 'chassis') && (
                        <select id={`cond-select-${item.id}`} value={item.kondisi}
                          onChange={(e) => handleUpdateItem(index, { kondisi: e.target.value })}
                          className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800 max-w-[160px] shrink-0">
                          <option value="Normal">✓ Normal</option>
                          {KODE_KONDISI_MEKANIKAL.filter(x => x !== 'Normal').map(x => (
                            <option key={x} value={x}>{x}</option>
                          ))}
                        </select>
                      )}
                      {sectionType === 'testDrive' && (
                        <select id={`cond-select-${item.id}`} value={item.status_periksa}
                          onChange={(e) => handleUpdateItem(index, { status_periksa: e.target.value })}
                          className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800 max-w-[160px] shrink-0">
                          <option value="Normal">✓ Normal</option>
                          <option value="Tidak Normal">⚠️ Tidak Normal</option>
                          <option value="Bocor">💧 Bocor / Merembes</option>
                        </select>
                      )}
                    </>
                  )}
                </div>

                {/* Detail kerusakan — hanya saat bermasalah dan bukan tidak_dinilai */}
                {!isNormal && !isTD && (
                  <div className="bg-white p-3 rounded-lg border border-red-150 space-y-3.5">
                    {(sectionType === 'exterior' || sectionType === 'interior') && (
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest">
                          Tingkat Kerusakan
                        </label>
                        <div className="flex space-x-1">
                          {[0, 1, 2, 3, 4].map(lvl => (
                            <button id={`lvl-btn-${item.id}-${lvl}`} key={lvl} type="button"
                              onClick={() => handleUpdateItem(index, { level_kerusakan: lvl })}
                              className={`w-7 h-7 font-mono font-bold text-xs rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                                item.level_kerusakan === lvl
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}>
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <input id={`note-input-${item.id}`} type="text"
                        placeholder="Deskripsi kerusakan..."
                        value={item.catatan || ''}
                        onChange={(e) => handleUpdateItem(index, { catatan: e.target.value })}
                        className="w-full text-xs font-sans border border-gray-250 bg-white text-gray-800 rounded px-2.5 py-1.5" />
                    </div>
                  </div>
                )}

                {/* Foto dokumentasi — selalu tampil (kecuali tidak_dinilai) */}
                {onRequestPhoto && !isTD && (
                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className={`flex items-center gap-1 text-[10px] font-bold ${photoCount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                      <Camera className="h-3.5 w-3.5" />
                      {photoCount} foto dokumentasi
                    </p>
                    <button type="button" onClick={() => onRequestPhoto(item, 'camera')}
                      disabled={processingPhotoLabel !== null}
                      className="flex h-8 items-center justify-center gap-1 rounded-md bg-indigo-600 px-2 text-[10px] font-bold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">
                      {isProcessingPhoto ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                      Kamera
                    </button>
                  </div>
                )}

                {/* Toggle tidak dinilai */}
                <label className="flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer select-none text-slate-400 hover:text-slate-600 pt-1 border-t border-slate-100">
                  <input
                    type="checkbox"
                    checked={isTD}
                    onChange={() => handleToggleTidakDinilai(index)}
                    className="rounded border-gray-300 text-slate-500 focus:ring-slate-300 w-3.5 h-3.5 cursor-pointer"
                  />
                  Tidak dinilai (tidak mempengaruhi skor)
                </label>
              </div>
            );
          })
        )}
      </div>

      {/* Catatan general */}
      <div className="pt-4 border-t border-gray-150">
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider font-mono mb-2">
          Catatan Inspector ({
            sectionType === 'exterior' ? 'Eksterior' :
            sectionType === 'interior' ? 'Interior' :
            sectionType === 'mechanical' ? 'Mekanikal & Mesin' :
            sectionType === 'chassis' ? 'Rangka / Chassis' : 'Test Drive'
          })
        </label>
        <textarea
          id={`textarea-general-${sectionType}`}
          rows={3}
          value={catatanGeneral}
          onChange={(e) => onChangeCatatanGeneral(e.target.value)}
          placeholder="Catatan tambahan untuk kategori ini..."
          className="w-full text-sm font-sans border border-gray-250 bg-white text-gray-800 rounded-xl p-3.5 focus:outline-none"
        />
      </div>
    </div>
  );
}
