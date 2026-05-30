/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Search, SlidersHorizontal, AlertTriangle, AlertCircle, Ban, HelpCircle } from 'lucide-react';
import { 
  KODE_KONDISI_EKSTERIOR, 
  KODE_KONDISI_INTERIOR, 
  KODE_KONDISI_MEKANIKAL 
} from '../data/componentsData';

interface InspectionListItem {
  id: string;
  komponen: string;
  kondisi: string;
  level_kerusakan?: number | null;
  catatan?: string;
  status_periksa?: string; // used for test drive
}

interface InspectionListSectionProps {
  sectionType: 'exterior' | 'interior' | 'mechanical' | 'chassis' | 'testDrive';
  items: InspectionListItem[];
  catatanGeneral: string;
  onChangeItems: (updatedItems: any[]) => void;
  onChangeCatatanGeneral: (text: string) => void;
}

export default function InspectionListSection({
  sectionType,
  items,
  catatanGeneral,
  onChangeItems,
  onChangeCatatanGeneral
}: InspectionListSectionProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterProblematic, setFilterProblematic] = React.useState(false);

  // Update a single item's state and pass back to parent
  const handleUpdateItem = (index: number, fields: Partial<InspectionListItem>) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      ...fields
    };
    onChangeItems(updated);
  };

  // Filter components
  const filteredItems = React.useMemo(() => {
    return items.map((item, index) => ({ item, index })).filter(({ item }) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = item.komponen.toLowerCase().includes(q);

      const isProblematic = item.kondisi !== 'Normal' && 
                            item.kondisi !== 'Kondisi baik_ext' && // safety mapping
                            item.status_periksa !== 'Normal';

      const matchesProblemOnly = !filterProblematic || isProblematic;

      return matchesSearch && matchesProblemOnly;
    });
  }, [items, searchQuery, filterProblematic]);

  // Mass pre-fill helpers to easily demonstration
  const handleAutoFillAllNormal = () => {
    const filled = items.map(item => ({
      ...item,
      kondisi: 'Normal',
      level_kerusakan: null,
      status_periksa: 'Normal'
    }));
    onChangeItems(filled);
  };

  const handleAutoFillWithIssues = () => {
    // Generate some interesting issues randomly to verify grading and photos details
    const filled = items.map((item, idx) => {
      if (idx === 2) {
        return {
          ...item,
          kondisi: sectionType === 'exterior' ? 'A' : sectionType === 'interior' ? 'a' : 'Rusak',
          level_kerusakan: 2,
          status_periksa: 'Tidak Normal',
          catatan: 'Terdeteksi baret agak dalam'
        };
      }
      if (idx === 7 && (sectionType === 'exterior' || sectionType === 'interior')) {
        return {
          ...item,
          kondisi: sectionType === 'exterior' ? 'U' : 'd',
          level_kerusakan: 3,
          status_periksa: 'Tidak Normal',
          catatan: 'Penyok minor'
        };
      }
      return {
        ...item,
        kondisi: 'Normal',
        level_kerusakan: null,
        status_periksa: 'Normal'
      };
    });
    onChangeItems(filled);
  };

  return (
    <div className="space-y-6">
      
      {/* Search and Filters toolbar */}
      <div className="p-4 bg-slate-50 border border-gray-150 rounded-xl flex flex-col md:flex-row md:items-center md:justify-between space-y-3.5 md:space-y-0">
        <div className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4">
          {/* Internal search field */}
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

          {/* Quick problematic filters */}
          <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              id={`filter-prob-checkbox-${sectionType}`}
              type="checkbox"
              checked={filterProblematic}
              onChange={(e) => setFilterProblematic(e.target.checked)}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-300 w-4 h-4"
            />
            <span>Tampilkan Hanya yang Bermasalah</span>
          </label>
        </div>

        {/* Demo helpers */}
        <div className="flex space-x-2">
          <button
            id={`autofill-normal-${sectionType}`}
            type="button"
            onClick={handleAutoFillAllNormal}
            className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[10px] font-bold py-1 px-2.5 rounded-lg cursor-pointer"
          >
            Auto-Normal
          </button>
          <button
            id={`autofill-issues-${sectionType}`}
            type="button"
            onClick={handleAutoFillWithIssues}
            className="bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 text-[10px] font-bold py-1 px-2.5 rounded-lg cursor-pointer"
          >
            Auto-Masalah
          </button>
        </div>
      </div>

      {/* Main interactive grid list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[460px] overflow-y-auto pr-1">
        {filteredItems.length === 0 ? (
          <div className="col-span-1 md:col-span-2 p-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-gray-200">
            <Ban className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-semibold text-gray-700">Tidak ada komponen ditemukan</p>
            <p className="text-[10px] text-gray-400 mt-0.5">Cobalah mengubah kriteria pencarian atau saringan di atas</p>
          </div>
        ) : (
          filteredItems.map(({ item, index }) => {
            const isNormal = item.kondisi === 'Normal' && item.status_periksa !== 'Tidak Normal';
            
            return (
              <div 
                key={item.id}
                className={`p-4 rounded-xl border transition-all flex flex-col space-y-3 shadow-sm ${
                  isNormal 
                    ? 'bg-white border-gray-100' 
                    : 'bg-red-50/30 border-red-200 ring-1 ring-red-100/50'
                }`}
              >
                {/* Component label and primary condition toggle */}
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="text-xs font-bold text-slate-800 leading-tight">{item.komponen}</h5>
                    <p className="text-[9px] font-mono text-gray-400 mt-0.5">ID: {item.id}</p>
                  </div>

                  {/* Primary Select Condition */}
                  {sectionType === 'exterior' && (
                    <select
                      id={`cond-select-${item.id}`}
                      value={item.kondisi}
                      onChange={(e) => handleUpdateItem(index, { 
                        kondisi: e.target.value,
                        level_kerusakan: e.target.value === 'Normal' ? null : (item.level_kerusakan || 2)
                      })}
                      className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800"
                    >
                      <option value="Normal">✓ Normal</option>
                      {KODE_KONDISI_EKSTERIOR.filter(x => x.kode !== 'Normal').map(x => (
                        <option key={x.kode} value={x.kode}>{x.kode} - {x.keterangan.slice(0, 24)}...</option>
                      ))}
                    </select>
                  )}

                  {sectionType === 'interior' && (
                    <select
                      id={`cond-select-${item.id}`}
                      value={item.kondisi}
                      onChange={(e) => handleUpdateItem(index, { 
                        kondisi: e.target.value,
                        level_kerusakan: e.target.value === 'Normal' ? null : (item.level_kerusakan || 2)
                      })}
                      className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800"
                    >
                      <option value="Normal">✓ Normal</option>
                      {KODE_KONDISI_INTERIOR.filter(x => x.kode !== 'Normal').map(x => (
                        <option key={x.kode} value={x.kode}>{x.kode} - {x.keterangan.slice(0, 24)}...</option>
                      ))}
                    </select>
                  )}

                  {(sectionType === 'mechanical' || sectionType === 'chassis') && (
                    <select
                      id={`cond-select-${item.id}`}
                      value={item.kondisi}
                      onChange={(e) => handleUpdateItem(index, { kondisi: e.target.value })}
                      className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 px-2 text-gray-800"
                    >
                      <option value="Normal">✓ Normal</option>
                      {KODE_KONDISI_MEKANIKAL.filter(x => x !== 'Normal').map(x => (
                        <option key={x} value={x}>{x}</option>
                      ))}
                    </select>
                  )}

                  {sectionType === 'testDrive' && (
                    <select
                      id={`cond-select-${item.id}`}
                      value={item.status_periksa}
                      onChange={(e) => handleUpdateItem(index, { status_periksa: e.target.value })}
                      className="text-xs font-sans font-semibold border border-gray-250 bg-white rounded-lg p-1.5 p-2 text-gray-800"
                    >
                      <option value="Normal">✓ Normal</option>
                      <option value="Tidak Normal">⚠️ Tidak Normal</option>
                      <option value="Bocor">💧 Bocor / Merembes</option>
                    </select>
                  )}
                </div>

                {/* Sub controls depending on condition and type */}
                {!isNormal && (
                  <div className="bg-white p-3 rounded-lg border border-red-150 space-y-3.5">
                    {/* Level details selector */}
                    {(sectionType === 'exterior' || sectionType === 'interior') && (
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest">
                          Tingkat Kerusakan (Level)
                        </label>
                        <div className="flex space-x-1">
                          {[1, 2, 3, 4].map(lvl => (
                            <button
                              id={`lvl-btn-${item.id}-${lvl}`}
                              key={lvl}
                              type="button"
                              onClick={() => handleUpdateItem(index, { level_kerusakan: lvl })}
                              className={`w-7 h-7 font-mono font-bold text-xs rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                                item.level_kerusakan === lvl
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                              title={`Level ${lvl}`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Specific item details notes */}
                    <div>
                      <input
                        id={`note-input-${item.id}`}
                        type="text"
                        placeholder="Deskripsi detail kerusakan (cth: pecah, gores dalam)..."
                        value={item.catatan || ''}
                        onChange={(e) => handleUpdateItem(index, { catatan: e.target.value })}
                        className="w-full text-xs font-sans border border-gray-250 bg-white text-gray-800 rounded px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* General section comments textarea */}
      <div className="pt-4 border-t border-gray-150">
        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider font-mono mb-2">
          Catatan Khusus Inspector Penutup (Kategori {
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
          placeholder={`Harap masukkan catatan tambahan konklusif untuk kategori ini di sini...`}
          className="w-full text-sm font-sans border border-gray-250 bg-white text-gray-800 rounded-xl p-3.5 focus:outline-none"
        ></textarea>
      </div>

    </div>
  );
}
