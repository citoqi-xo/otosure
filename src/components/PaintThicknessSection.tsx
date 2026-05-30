/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HelpCircle, Check, Info, Save, Layers } from 'lucide-react';
import { PaintThicknessData, PaintComponent, PaintThicknessSubPart } from '../types';
import { PAINT_COMPONENTS_STATIC } from '../data/componentsData';
import { evaluatePaintComponent } from '../utils';

interface PaintThicknessSectionProps {
  data: PaintThicknessData;
  onChange: (updated: PaintThicknessData) => void;
}

export default function PaintThicknessSection({
  data,
  onChange
}: PaintThicknessSectionProps) {
  const [activeComp, setActiveComp] = React.useState<number | null>(null);
  const [inputVal, setInputVal] = React.useState<Record<string, string>>({});

  // When clicking on a component, populate draft inputs
  const handleSelectComponent = (index: number) => {
    setActiveComp(index);
    const compStatic = PAINT_COMPONENTS_STATIC[index];
    const compData = data.components[index] || {
      id: `paint_${index}`,
      nama_komponen: compStatic.nama,
      sub_parts: compStatic.subParts.map(s => ({ nama: s, nilai: 110 })),
      rata2_nilai: 110,
      kondisi: 'Normal'
    };

    const draftValues: Record<string, string> = {};
    compData.sub_parts.forEach((sp) => {
      draftValues[sp.nama] = sp.nilai.toString();
    });
    setInputVal(draftValues);
  };

  // Save specific component's microns values and recalculate overall values
  const handleSaveSubParts = () => {
    if (activeComp === null) return;
    const compStatic = PAINT_COMPONENTS_STATIC[activeComp];
    
    // Step 1: Create sub parts from inputs
    const subParts: PaintThicknessSubPart[] = compStatic.subParts.map((spName) => {
      const valStr = inputVal[spName] || '110';
      const numVal = parseFloat(valStr) || 100;
      return { nama: spName, nilai: Math.abs(numVal) };
    });

    // Component average
    const compAvg = subParts.reduce((a, b) => a + b.nilai, 0) / subParts.length;

    // Build the updated component list
    const updatedComponents = [...data.components];
    
    updatedComponents[activeComp] = {
      id: `paint_${activeComp}`,
      nama_komponen: compStatic.nama,
      sub_parts: subParts,
      rata2_nilai: Math.round(compAvg * 10) / 10,
      kondisi: 'Normal' // Temporary, will evaluate strictly under overall calculations
    };

    // Step 2: Now recalculate overall average of all set components
    const filledComponents = updatedComponents.filter(c => c && c.rata2_nilai > 0);
    const sumTotal = filledComponents.reduce((acc, curr) => acc + curr.rata2_nilai, 0);
    const globalAvg = filledComponents.length > 0 ? (sumTotal / filledComponents.length) : 110;

    // Step 3: Now strictly evaluate every component with otosure rules against the newly generated global average
    const evaluatedComponents = updatedComponents.map((c) => {
      if (!c || c.rata2_nilai === 0) return c;
      const condition = evaluatePaintComponent(c.rata2_nilai, globalAvg);
      return {
        ...c,
        kondisi: condition
      };
    });

    // Save
    onChange({
      rata_rata_keseluruhan: Math.round(globalAvg * 10) / 10,
      components: evaluatedComponents
    });

    setActiveComp(null); // Close drawer
  };

  return (
    <div className="space-y-6">
      {/* Overview stats info */}
      <div className="bg-slate-100/50 p-4 rounded-xl border border-gray-150 flex flex-col md:flex-row md:items-center md:justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#1A2B4A]/10 text-[#1A2B4A] rounded-lg">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-800">Ringkasan Ketebalan Cat</h4>
            <p className="text-[11px] text-gray-400 font-mono">Standar cat orisinal pabrik: 80 - 140 mikron</p>
          </div>
        </div>
        <div className="bg-white border text-center border-gray-200 px-5 py-2.5 rounded-lg mt-3 md:mt-0 shadow-sm">
          <p className="text-[10px] uppercase font-mono font-bold text-gray-400">Rata-rata Keseluruhan</p>
          <p className="text-xl font-extrabold text-[#1A2B4A] font-mono leading-none mt-1">
            {data.rata_rata_keseluruhan || '0.0'} <span className="text-xs font-normal">µm</span>
          </p>
        </div>
      </div>

      {/* Main layout Map + Component inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Visual Car Top View Plotter Points (5 cols) */}
        <div className="lg:col-span-5 bg-white p-4 rounded-xl border border-gray-150 shadow-sm flex flex-col items-center justify-center">
          <p className="text-[10px] font-mono font-bold text-gray-400 uppercase mb-4 text-center">
            Peta Sensor Titik Ketebalan Cat (Klik Item)
          </p>

          {/* Interactive Car outlines with absolute overlay sensor points */}
          <div className="relative w-full max-w-[240px] aspect-[1/2] border-2 border-slate-100 rounded-2xl bg-slate-50 flex items-center justify-center p-4">
            
            {/* Styled SVG car chassis representation */}
            <svg viewBox="0 0 100 200" className="w-[180px] h-[360px] text-gray-150" fill="currentColor">
              {/* Outer Body */}
              <path d="M25,25 Q50,0 75,25 L80,50 L85,90 L85,150 L80,185 Q50,205 20,185 L15,150 L15,90 L20,50 Z" stroke="#CBD5E1" strokeWidth="2" fill="white" />
              {/* Cabin Glass outline */}
              <rect x="25" y="65" width="50" height="75" rx="8" fill="#F1F5F9" stroke="#E2E8F0" />
              {/* Front windshield */}
              <path d="M25,65 Q50,55 75,65" stroke="#CBD5E1" strokeWidth="2" fill="none" />
              {/* Back windshield */}
              <path d="M25,140 Q50,150 75,140" stroke="#CBD5E1" strokeWidth="2" fill="none" />
              {/* Bonnet Lines */}
              <path d="M25,25 L35,55 L65,55 L75,25" stroke="#CBD5E1" strokeWidth="1.5" fill="none" />
            </svg>

            {/* Tap Sensor Dots overlaid with absolute coordinates */}
            {PAINT_COMPONENTS_STATIC.map((c, idx) => {
              const compState = data.components[idx];
              const isFilled = compState && compState.rata2_nilai > 0;
              const isNormal = !isFilled || compState?.kondisi === 'Normal';

              // Assign unique overlay position based on standard car blueprint parts
              let positionClass = '';
              switch (idx) {
                case 0: positionClass = 'top-[15%] left-[50%] -translate-x-[50%]'; break; // Kap Mesin
                case 1: positionClass = 'bottom-[12%] left-[50%] -translate-x-[50%]'; break; // Bagasi
                case 2: positionClass = 'top-[48%] left-[50%] -translate-x-[50%]'; break; // Atap
                case 3: positionClass = 'top-[22%] left-[10%]'; break; // Fender Kiri Depan
                case 4: positionClass = 'top-[42%] left-[10%]'; break; // Pintu Kiri Depan
                case 5: positionClass = 'top-[58%] left-[10%]'; break; // Pintu Kiri Belakang
                case 6: positionClass = 'bottom-[22%] left-[10%]'; break; // Fender Kiri Belakang
                case 7: positionClass = 'top-[22%] right-[10%]'; break; // Fender Kanan Depan
                case 8: positionClass = 'top-[42%] right-[10%]'; break; // Pintu Kanan Depan
                case 9: positionClass = 'top-[58%] right-[10%]'; break; // Pintu Kanan Belakang
                case 10: positionClass = 'bottom-[22%] right-[10%]'; break; // Fender Kanan Belakang
              }

              return (
                <button
                  id={`sensor-point-${idx}`}
                  key={idx}
                  onClick={() => handleSelectComponent(idx)}
                  className={`absolute w-7 h-7 rounded-full text-[10px] font-mono font-bold flex items-center justify-center shadow-md border-2 cursor-pointer hover:scale-110 active:scale-95 transition-all ${positionClass} ${
                    activeComp === idx
                      ? 'bg-indigo-600 text-white border-white ring-2 ring-indigo-300'
                      : isFilled
                        ? isNormal 
                          ? 'bg-emerald-500 text-white border-white hover:bg-emerald-600'
                          : 'bg-red-500 text-white border-white hover:bg-red-600 animate-pulse'
                        : 'bg-white text-gray-500 border-gray-300 hover:bg-slate-50'
                  }`}
                  title={`${c.nama} (Klik untuk edit)`}
                >
                  {isFilled ? compState.rata2_nilai.toString().split('.')[0] : (idx + 1)}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex space-x-4 text-[10px] font-mono text-gray-400">
            <div className="flex items-center"><span className="w-2.5 h-2.5 bg-emerald-500 rounded-full mr-1"></span> Normal (≤145µm)</div>
            <div className="flex items-center"><span className="w-2.5 h-2.5 bg-red-500 rounded-full mr-1"></span> Tidak Normal</div>
          </div>
        </div>

        {/* Detailed inputs & Status List (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          
          {/* Active editing drawer/panel */}
          {activeComp !== null ? (
            <div className="bg-slate-50/50 p-5 rounded-xl border border-indigo-250 shadow-inner flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-indigo-600 uppercase tracking-wider">
                  Pengisian Ketebalan Cat #{activeComp + 1}
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {PAINT_COMPONENTS_STATIC[activeComp].nama}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {PAINT_COMPONENTS_STATIC[activeComp].subParts.map((spName) => (
                  <div key={spName}>
                    <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                      Bagian: {spName} (Microns)
                    </label>
                    <input
                      id={`micron-input-${spName}`}
                      type="number"
                      step="0.1"
                      min="0"
                      max="1000"
                      value={inputVal[spName] || ''}
                      onChange={(e) => setInputVal({...inputVal, [spName]: e.target.value})}
                      className="w-full text-sm font-mono border border-gray-250 bg-white text-gray-800 rounded-lg px-2.5 py-2"
                      placeholder="110.0"
                    />
                  </div>
                ))}
              </div>

              <div className="flex space-x-2.5">
                <button
                  id="save-paint-vals-btn"
                  onClick={handleSaveSubParts}
                  className="flex-grow flex items-center justify-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-3.5 py-2.5 rounded-lg cursor-pointer shadow-sm transition-all shadow-indigo-100"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Nilai Micron</span>
                </button>
                <button
                  onClick={() => setActiveComp(null)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-650 font-semibold text-xs px-4 py-2.5 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 bg-[#1A2B4A]/5 border border-[#1A2B4A]/10 rounded-xl text-center flex flex-col items-center justify-center py-8">
              <Info className="w-6 h-6 text-[#1A2B4A] mb-1.5 opacity-70" />
              <h5 className="text-xs font-bold text-[#1A2B4A] uppercase tracking-wide">Pilih Titik Sensor</h5>
              <p className="text-[11px] text-gray-500 max-w-[240px] mt-1 mb-3">
                Silakan ketuk titik bernomor pada diagram mobil untuk mengisi nilai mikron cat pada komponen tersebut.
              </p>
              <div className="flex space-x-2">
                <button
                  id="prefill-all-paint-normal-btn"
                  onClick={() => {
                    const presetComponents = PAINT_COMPONENTS_STATIC.map((c, i) => {
                      const base = 100 + Math.random() * 25;
                      const subParts = c.subParts.map(s => ({
                        nama: s,
                        nilai: Math.round((base + (Math.random() - 0.5) * 8) * 10) / 10
                      }));
                      const avg = subParts.reduce((a,b) => a+b.nilai,0) / subParts.length;
                      return {
                        id: `paint_${i}`,
                        nama_komponen: c.nama,
                        sub_parts: subParts,
                        rata2_nilai: Math.round(avg * 10) / 10,
                        kondisi: 'Normal' as const
                      };
                    });
                    const totalSum = presetComponents.reduce((a, b) => a + b.rata2_nilai, 0);
                    onChange({
                      rata_rata_keseluruhan: Math.round((totalSum / presetComponents.length) * 10) / 10,
                      components: presetComponents
                    });
                  }}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg flex items-center space-x-1 border border-white"
                >
                  <span>Auto-Fill: Mulus</span>
                </button>
                <button
                  id="prefill-all-paint-abnormal-btn"
                  onClick={() => {
                    // Pre-fill with a repainted door, which creates an abnormal condition
                    const presetComponents = PAINT_COMPONENTS_STATIC.map((c, i) => {
                      const isRepainted = i === 4; // Door repainted
                      const base = isRepainted ? 280 : (100 + Math.random() * 25);
                      const subParts = c.subParts.map(s => ({
                        nama: s,
                        nilai: Math.round((base + (Math.random() - 0.5) * 6) * 10) / 10
                      }));
                      const avg = subParts.reduce((a,b) => a+b.nilai,0) / subParts.length;
                      return {
                        id: `paint_${i}`,
                        nama_komponen: c.nama,
                        sub_parts: subParts,
                        rata2_nilai: Math.round(avg * 10) / 10,
                        kondisi: 'Normal' as const // Recalculated below
                      };
                    });
                    
                    const totalSum = presetComponents.reduce((a, b) => a + b.rata2_nilai, 0);
                    const globalAvg = Math.round((totalSum / presetComponents.length) * 10) / 10;
                    
                    const evaluated = presetComponents.map(c => ({
                      ...c,
                      kondisi: evaluatePaintComponent(c.rata2_nilai, globalAvg)
                    }));

                    onChange({
                      rata_rata_keseluruhan: globalAvg,
                      components: evaluated
                    });
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg flex items-center space-x-1"
                >
                  <span>Auto-Fill: Siram Dempul</span>
                </button>
              </div>
            </div>
          )}

          {/* Table of components evaluated */}
          <div className="bg-white rounded-xl border border-gray-150 overflow-hidden shadow-sm">
            <div className="p-3 bg-slate-50 border-b border-gray-150 text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest">
              Daftar Komponen & Status
            </div>
            <div className="divide-y divide-gray-100 max-h-[220px] overflow-y-auto">
              {data.components.length === 0 ? (
                <div className="p-5 text-center text-xs text-gray-400">Belum ada sensor terukur</div>
              ) : (
                data.components.map((c, i) => {
                  if (!c || c.rata2_nilai === 0) return null;
                  const isNormal = c.kondisi === 'Normal';
                  return (
                    <div key={i} className="p-2.5 px-4 flex items-center justify-between text-xs font-sans">
                      <span className="font-semibold text-slate-800">{c.nama_komponen}</span>
                      <div className="flex items-center space-x-4">
                        <span className="font-mono text-gray-500 bg-slate-100/60 px-1.5 py-0.5 rounded">
                          {c.rata2_nilai} µm
                        </span>
                        <span className={`inline-block border px-2 py-0.5 rounded text-[10px] font-bold leading-none font-sans ${
                          isNormal 
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                            : 'bg-red-50 border-red-200 text-red-700'
                        }`}>
                          {isNormal ? 'Normal' : 'Tidak Normal'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
