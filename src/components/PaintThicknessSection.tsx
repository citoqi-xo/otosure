/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Layers, MinusCircle } from 'lucide-react';
import { PaintThicknessData, PaintComponent, PaintThicknessSubPart } from '../types';
import { PAINT_COMPONENTS_STATIC } from '../data/componentsData';
import { evaluatePaintComponent } from '../utils';

interface PaintThicknessSectionProps {
  data: PaintThicknessData;
  onChange: (updated: PaintThicknessData) => void;
  visibleIndices?: number[];
}

function buildInputState(data: PaintThicknessData): Record<number, Record<string, string>> {
  const state: Record<number, Record<string, string>> = {};
  PAINT_COMPONENTS_STATIC.forEach((compStatic, idx) => {
    const saved = data.components[idx];
    const map: Record<string, string> = {};
    compStatic.subParts.forEach(spName => {
      const sp = saved?.sub_parts.find(s => s.nama === spName);
      map[spName] = sp ? sp.nilai.toString() : '';
    });
    state[idx] = map;
  });
  return state;
}

function buildTidakDinilaiState(data: PaintThicknessData): Record<number, boolean> {
  const map: Record<number, boolean> = {};
  data.components.forEach((c, idx) => {
    if (c?.tidak_dinilai) map[idx] = true;
  });
  return map;
}

function recalculate(
  allVals: Record<number, Record<string, string>>,
  tidakDinilai: Record<number, boolean>
): PaintThicknessData {
  const components: PaintComponent[] = PAINT_COMPONENTS_STATIC.map((compStatic, idx) => {
    if (tidakDinilai[idx]) {
      return {
        id: `paint_${idx}`,
        nama_komponen: compStatic.nama,
        sub_parts: [],
        rata2_nilai: 0,
        kondisi: 'Normal' as const,
        tidak_dinilai: true
      };
    }

    const vals = allVals[idx] || {};
    const subParts: PaintThicknessSubPart[] = compStatic.subParts.map(spName => ({
      nama: spName,
      nilai: parseFloat(vals[spName] || '0') || 0
    }));
    const filled = subParts.filter(s => s.nilai > 0);
    const avg = filled.length > 0
      ? filled.reduce((a, b) => a + b.nilai, 0) / filled.length
      : 0;
    return {
      id: `paint_${idx}`,
      nama_komponen: compStatic.nama,
      sub_parts: subParts,
      rata2_nilai: Math.round(avg * 10) / 10,
      kondisi: 'Normal' as const
    };
  });

  // Global average: hanya komponen yang tidak_dinilai=false dan memiliki nilai
  const activeFilled = components.filter(c => !c.tidak_dinilai && c.rata2_nilai > 0);
  const globalAvg = activeFilled.length > 0
    ? activeFilled.reduce((a, b) => a + b.rata2_nilai, 0) / activeFilled.length
    : 0;
  const globalAvgRounded = Math.round(globalAvg * 10) / 10;

  const evaluated = components.map(c => ({
    ...c,
    kondisi: (c.tidak_dinilai || c.rata2_nilai === 0)
      ? ('Normal' as const)
      : evaluatePaintComponent(c.rata2_nilai, globalAvgRounded)
  }));

  return { rata_rata_keseluruhan: globalAvgRounded, components: evaluated };
}

export default function PaintThicknessSection({ data, onChange, visibleIndices }: PaintThicknessSectionProps) {
  const visibleSet = visibleIndices ? new Set(visibleIndices) : null;
  const [vals, setVals] = React.useState<Record<number, Record<string, string>>>(
    () => buildInputState(data)
  );
  const [tidakDinilai, setTidakDinilai] = React.useState<Record<number, boolean>>(
    () => buildTidakDinilaiState(data)
  );
  const [highlightIdx, setHighlightIdx] = React.useState<number | null>(null);

  React.useEffect(() => {
    setVals(buildInputState(data));
    setTidakDinilai(buildTidakDinilaiState(data));
  }, [data.components.length]);

  const handleChange = (compIdx: number, spName: string, raw: string) => {
    const nextVals = { ...vals, [compIdx]: { ...vals[compIdx], [spName]: raw } };
    setVals(nextVals);
    onChange(recalculate(nextVals, tidakDinilai));
  };

  const handleToggleTidakDinilai = (compIdx: number) => {
    const nextTd = { ...tidakDinilai, [compIdx]: !tidakDinilai[compIdx] };
    setTidakDinilai(nextTd);
    onChange(recalculate(vals, nextTd));
  };

  const handleAutoFill = (mode: 'normal' | 'abnormal') => {
    const nextVals: Record<number, Record<string, string>> = {};
    PAINT_COMPONENTS_STATIC.forEach((compStatic, idx) => {
      if (tidakDinilai[idx]) { nextVals[idx] = vals[idx] || {}; return; }
      const isRepainted = mode === 'abnormal' && idx === 4;
      const base = isRepainted ? 280 : 100 + Math.random() * 25;
      const map: Record<string, string> = {};
      compStatic.subParts.forEach(spName => {
        map[spName] = (Math.round((base + (Math.random() - 0.5) * 8) * 10) / 10).toString();
      });
      nextVals[idx] = map;
    });
    setVals(nextVals);
    onChange(recalculate(nextVals, tidakDinilai));
  };

  const visibleComponents = visibleSet
    ? PAINT_COMPONENTS_STATIC.filter((_, i) => visibleSet.has(i))
    : PAINT_COMPONENTS_STATIC;
  const assessedCount = visibleComponents.filter((_, vi) => {
    const realIdx = visibleIndices ? visibleIndices[vi] : vi;
    return !tidakDinilai[realIdx];
  }).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-slate-100/50 p-4 rounded-xl border border-gray-150 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#1A2B4A]/10 rounded-lg">
            <Layers className="w-5 h-5 text-[#1A2B4A]" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-800">Ketebalan Cat (Micron)</h4>
            <p className="text-[11px] text-gray-400 font-mono">
              Standar orisinal: 80–140 µm · {assessedCount} dari {visibleComponents.length} komponen dinilai
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => handleAutoFill('normal')}
            className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg">
            Auto-Fill: Mulus
          </button>
          <button type="button" onClick={() => handleAutoFill('abnormal')}
            className="bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg">
            Auto-Fill: Dempul
          </button>
          <div className="bg-white border border-gray-200 text-center px-4 py-2 rounded-lg shadow-sm ml-2">
            <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Rata-rata</p>
            <p className="text-lg font-extrabold text-[#1A2B4A] font-mono leading-none mt-0.5">
              {data.rata_rata_keseluruhan || '0'}<span className="text-xs font-normal"> µm</span>
            </p>
          </div>
        </div>
      </div>

      {/* Layout: diagram kiri + tabel kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

        {/* Diagram top-view */}
        <div className="lg:col-span-4 bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex flex-col items-center">
          <p className="text-[10px] font-mono font-bold text-gray-400 uppercase mb-3 text-center">
            Titik Pengukuran
          </p>
          <div className="relative w-full max-w-[200px] aspect-[1/2] border-2 border-slate-100 rounded-2xl bg-slate-50 flex items-center justify-center p-3">
            <svg viewBox="0 0 100 200" className="w-[160px] h-[320px]" fill="white">
              <path d="M25,25 Q50,0 75,25 L80,50 L85,90 L85,150 L80,185 Q50,205 20,185 L15,150 L15,90 L20,50 Z"
                stroke="#CBD5E1" strokeWidth="2" />
              <rect x="25" y="65" width="50" height="75" rx="8" fill="#F1F5F9" stroke="#E2E8F0" />
              <path d="M25,65 Q50,55 75,65" stroke="#CBD5E1" strokeWidth="2" fill="none" />
              <path d="M25,140 Q50,150 75,140" stroke="#CBD5E1" strokeWidth="2" fill="none" />
              <path d="M25,25 L35,55 L65,55 L75,25" stroke="#CBD5E1" strokeWidth="1.5" fill="none" />
            </svg>

            {PAINT_COMPONENTS_STATIC.map((c, idx) => {
              if (visibleSet && !visibleSet.has(idx)) return null;
              const compData = data.components[idx];
              const isTD = !!tidakDinilai[idx];
              const isFilled = !isTD && compData && compData.rata2_nilai > 0;
              const isNormal = !isFilled || compData?.kondisi === 'Normal';
              const isHL = highlightIdx === idx;

              const positions: Record<number, string> = {
                0: 'top-[15%] left-[50%] -translate-x-[50%]',
                1: 'bottom-[12%] left-[50%] -translate-x-[50%]',
                2: 'top-[48%] left-[50%] -translate-x-[50%]',
                3: 'top-[22%] left-[8%]', 4: 'top-[42%] left-[8%]',
                5: 'top-[58%] left-[8%]', 6: 'bottom-[22%] left-[8%]',
                7: 'top-[22%] right-[8%]', 8: 'top-[42%] right-[8%]',
                9: 'top-[58%] right-[8%]', 10: 'bottom-[22%] right-[8%]'
              };

              return (
                <button key={idx} type="button"
                  onClick={() => {
                    setHighlightIdx(idx);
                    document.getElementById(`paint-row-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className={`absolute w-6 h-6 rounded-full text-[9px] font-mono font-bold flex items-center justify-center shadow border-2 cursor-pointer hover:scale-110 transition-all ${positions[idx]} ${
                    isTD
                      ? 'bg-slate-300 text-slate-500 border-slate-200'
                      : isHL
                        ? 'bg-indigo-600 text-white border-white ring-2 ring-indigo-300'
                        : isFilled
                          ? isNormal
                            ? 'bg-emerald-500 text-white border-white'
                            : 'bg-red-500 text-white border-white animate-pulse'
                          : 'bg-white text-gray-500 border-gray-300'
                  }`}
                  title={isTD ? `${c.nama} (Tidak dinilai)` : c.nama}
                >
                  {isTD ? '–' : isFilled ? compData.rata2_nilai.toString().split('.')[0] : (idx + 1)}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono text-gray-400 justify-center">
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-500 rounded-full" /> Normal</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-500 rounded-full" /> Tidak Normal</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-slate-300 rounded-full" /> Tidak dinilai</span>
          </div>
        </div>

        {/* Tabel input — selalu tampil */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-xl border border-gray-150 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-gray-150 text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest">
              Isian Nilai Micron per Komponen
            </div>
            <div className="divide-y divide-gray-100 max-h-[480px] overflow-y-auto">
              {PAINT_COMPONENTS_STATIC.map((compStatic, idx) => {
                if (visibleSet && !visibleSet.has(idx)) return null;
                const compData = data.components[idx];
                const isTD = !!tidakDinilai[idx];
                const isFilled = !isTD && compData && compData.rata2_nilai > 0;
                const isNormal = !isFilled || compData?.kondisi === 'Normal';
                const isHL = highlightIdx === idx;

                return (
                  <div
                    id={`paint-row-${idx}`}
                    key={idx}
                    className={`px-4 py-3 transition-colors ${
                      isTD
                        ? 'bg-slate-50/80'
                        : isHL
                          ? 'bg-indigo-50/60'
                          : 'hover:bg-slate-50/50'
                    }`}
                  >
                    {/* Baris header */}
                    <div className="flex items-center justify-between mb-2 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-5 h-5 rounded-full text-[9px] font-mono font-bold flex items-center justify-center shrink-0 ${
                          isTD ? 'bg-slate-300 text-slate-500' : 'bg-[#1A2B4A] text-white'
                        }`}>
                          {idx + 1}
                        </span>
                        <span className={`text-xs font-semibold truncate ${isTD ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                          {compStatic.nama}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Badge status */}
                        {isTD ? (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border bg-slate-100 text-slate-500 border-slate-200 flex items-center gap-1">
                            <MinusCircle className="w-3 h-3" /> Tidak dinilai
                          </span>
                        ) : isFilled ? (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                            isNormal
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}>
                            {compData.rata2_nilai} µm · {isNormal ? 'Normal' : 'Tidak Normal'}
                          </span>
                        ) : null}

                        {/* Toggle tidak dinilai */}
                        <label className="flex items-center gap-1 cursor-pointer select-none text-[10px] font-semibold text-slate-500 hover:text-slate-700">
                          <input
                            type="checkbox"
                            checked={isTD}
                            onChange={() => handleToggleTidakDinilai(idx)}
                            className="rounded border-gray-300 text-slate-500 focus:ring-slate-300 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="hidden sm:inline whitespace-nowrap">Tidak dinilai</span>
                        </label>
                      </div>
                    </div>

                    {/* Input sub-parts — dinonaktifkan saat tidak dinilai */}
                    <div
                      className={`grid gap-2 transition-opacity ${isTD ? 'opacity-30 pointer-events-none' : ''}`}
                      style={{ gridTemplateColumns: `repeat(${compStatic.subParts.length}, 1fr)` }}
                    >
                      {compStatic.subParts.map(spName => (
                        <div key={spName}>
                          <label className="block text-[9px] font-mono font-bold text-gray-400 uppercase mb-1">
                            {spName}
                          </label>
                          <input
                            id={`paint-input-${idx}-${spName}`}
                            type="number"
                            step="0.1"
                            min="0"
                            max="1000"
                            value={vals[idx]?.[spName] ?? ''}
                            onChange={e => handleChange(idx, spName, e.target.value)}
                            onFocus={() => setHighlightIdx(idx)}
                            disabled={isTD}
                            placeholder="µm"
                            className={`w-full text-sm font-mono border rounded-lg px-2.5 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-400 ${
                              isHL ? 'border-indigo-300' : 'border-gray-200'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
