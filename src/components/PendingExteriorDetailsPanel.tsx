/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  PaintBucket
} from 'lucide-react';
import { KODE_KONDISI_EKSTERIOR } from '../data/componentsData';
import { getExteriorZoneDefinition } from '../data/exteriorZones';
import type {
  ExteriorItem,
  ExteriorZoneId,
  PaintComponent
} from '../types';

interface PendingExteriorDetailsPanelProps {
  exteriorItems: ExteriorItem[];
  paintComponents: PaintComponent[];
  onCompleteItem: (itemId: string, fields: Partial<ExteriorItem>) => void;
  onRequestPhoto: (item: ExteriorItem, source: 'camera' | 'gallery') => void;
  onOpenPaintThickness: () => void;
}

interface DetailDraft {
  kondisi: string;
  level_kerusakan: number;
  catatan: string;
}

const ZONE_ORDER: Array<ExteriorZoneId | 'shared'> = ['front', 'right', 'rear', 'left', 'shared'];

function getZoneLabel(zoneId: ExteriorZoneId | 'shared') {
  return zoneId === 'shared' ? 'Item Bersama' : getExteriorZoneDefinition(zoneId).label;
}

function getItemZone(item: ExteriorItem): ExteriorZoneId | 'shared' {
  return item.zone_id || 'shared';
}

function createDraft(item: ExteriorItem): DetailDraft {
  return {
    kondisi: item.kondisi === 'Normal' ? 'A' : item.kondisi,
    level_kerusakan: item.level_kerusakan ?? 2,
    catatan: item.catatan || ''
  };
}

export default function PendingExteriorDetailsPanel({
  exteriorItems,
  paintComponents,
  onCompleteItem,
  onRequestPhoto,
  onOpenPaintThickness
}: PendingExteriorDetailsPanelProps) {
  const [drafts, setDrafts] = React.useState<Record<string, DetailDraft>>({});
  const totalPending = exteriorItems.length + paintComponents.length;

  React.useEffect(() => {
    setDrafts(currentDrafts => {
      const nextDrafts = { ...currentDrafts };
      let hasNewDraft = false;
      exteriorItems.forEach(item => {
        if (!nextDrafts[item.id]) {
          nextDrafts[item.id] = createDraft(item);
          hasNewDraft = true;
        }
      });
      return hasNewDraft ? nextDrafts : currentDrafts;
    });
  }, [exteriorItems]);

  if (totalPending === 0) {
    return null;
  }

  const exteriorGroups = ZONE_ORDER
    .map(zoneId => ({
      zoneId,
      items: exteriorItems.filter(item => getItemZone(item) === zoneId)
    }))
    .filter(group => group.items.length > 0);

  const updateDraft = (item: ExteriorItem, fields: Partial<DetailDraft>) => {
    setDrafts(currentDrafts => ({
      ...currentDrafts,
      [item.id]: {
        ...(currentDrafts[item.id] || createDraft(item)),
        ...fields
      }
    }));
  };

  return (
    <section className="mb-6 overflow-hidden rounded-lg border border-amber-200 bg-amber-50/50">
      <div className="flex flex-col gap-2 border-b border-amber-200 bg-amber-100/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <h4 className="text-sm font-bold text-amber-950">Perlu Dilengkapi</h4>
          </div>
          <p className="mt-1 text-[11px] text-amber-800">
            Selesaikan detail temuan dari scan cepat sebelum submit.
          </p>
        </div>
        <span className="w-fit rounded-md bg-amber-700 px-2 py-1 text-[10px] font-bold text-white">
          {totalPending} item belum lengkap
        </span>
      </div>

      {exteriorGroups.map(group => (
        <div key={group.zoneId} className="border-b border-amber-100 px-4 py-4 last:border-b-0">
          <h5 className="mb-3 text-[10px] font-bold uppercase text-amber-800">
            {getZoneLabel(group.zoneId)}
          </h5>
          <div className="space-y-3">
            {group.items.map(item => {
              const draft = drafts[item.id] || createDraft(item);
              const photoCount = (item.photo_ids || []).length;

              return (
                <div key={item.id} className="rounded-lg border border-amber-200 bg-white p-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h6 className="text-xs font-bold text-slate-800">{item.komponen}</h6>
                      <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-slate-500">
                        <Camera className="h-3 w-3" />
                        {photoCount} foto inline
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRequestPhoto(item, 'camera')}
                      className="flex h-8 items-center justify-center gap-1 rounded-md bg-indigo-600 px-2 text-[10px] font-bold text-white hover:bg-indigo-700"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Kamera
                    </button>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-[160px_1fr]">
                    <select
                      value={draft.kondisi}
                      onChange={event => updateDraft(item, { kondisi: event.target.value })}
                      className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700"
                    >
                      {KODE_KONDISI_EKSTERIOR.map(condition => (
                        <option key={condition.kode} value={condition.kode}>
                          {condition.kode} - {condition.keterangan}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={draft.catatan}
                      onChange={event => updateDraft(item, { catatan: event.target.value })}
                      placeholder="Catatan detail kerusakan"
                      className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700"
                    />
                  </div>

                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-1">
                      <span className="mr-1 text-[10px] font-bold uppercase text-slate-400">Level</span>
                      {[0, 1, 2, 3, 4].map(level => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => updateDraft(item, { level_kerusakan: level })}
                          className={`h-7 w-7 rounded-md border text-[10px] font-bold ${
                            draft.level_kerusakan === level
                              ? 'border-amber-600 bg-amber-600 text-white'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onCompleteItem(item.id, {
                          kondisi: draft.kondisi,
                          level_kerusakan: draft.kondisi === 'Normal' ? null : draft.level_kerusakan,
                          catatan: draft.catatan,
                          scan_status: draft.kondisi === 'Normal' ? 'normal' : 'completed'
                        })
                      }
                      className="flex h-8 items-center justify-center gap-1 rounded-md bg-emerald-600 px-3 text-[10px] font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Simpan Detail
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {paintComponents.length > 0 && (
        <div className="px-4 py-4">
          <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <PaintBucket className="h-4 w-4 text-amber-700" />
                <h5 className="text-xs font-bold text-slate-800">Ketebalan Cat</h5>
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                {paintComponents.length} titik pengukuran masih perlu dilengkapi.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPaintThickness}
              className="flex h-8 items-center justify-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-3 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
            >
              Lengkapi Pengukuran
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
