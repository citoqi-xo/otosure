/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AlertTriangle,
  Camera,
  Check,
  CheckCheck,
  CheckCircle2,
  Circle,
  LoaderCircle,
  ScanLine
} from 'lucide-react';
import { getExteriorZoneDefinition } from '../data/exteriorZones';
import type { ExteriorItem, ExteriorZoneId } from '../types';

interface ExteriorQuickScanPanelProps {
  activeZone: ExteriorZoneId;
  items: ExteriorItem[];
  processingPhotoLabel: string | null;
  onScanResult: (item: ExteriorItem, result: 'normal' | 'problem') => void;
  onMarkAllNormal: (items: ExteriorItem[]) => void;
}

function ItemStatus({ item }: { item: ExteriorItem }) {
  if (item.scan_status === 'normal') return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Normal
    </span>
  );
  if (item.scan_status === 'needs_detail') return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600">
      <AlertTriangle className="h-3.5 w-3.5" />
      Perlu detail
    </span>
  );
  if (item.scan_status === 'completed') return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Selesai
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
      <Circle className="h-3.5 w-3.5" />
      Belum dicek
    </span>
  );
}

export default function ExteriorQuickScanPanel({
  activeZone,
  items,
  processingPhotoLabel,
  onScanResult,
  onMarkAllNormal
}: ExteriorQuickScanPanelProps) {
  const zoneDefinition = getExteriorZoneDefinition(activeZone);
  const zoneItems = items.filter(item => item.zone_id === activeZone);
  const sharedItems = items.filter(item => item.is_shared_zone_item);
  const visibleItems = [...zoneItems, ...sharedItems];
  const checkedItems = visibleItems.filter(item => item.scan_status !== 'unchecked');
  const pendingItems = visibleItems.filter(item => item.scan_status === 'needs_detail');

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-indigo-600" />
            <h4 className="text-base font-bold text-slate-800">
              Scan Cepat: {zoneDefinition.label}
            </h4>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Tandai kondisi sambil berjalan. Detail masalah dapat dilengkapi setelah keliling unit.
          </p>
        </div>
        <button
          id={`quickscan-normal-all-${activeZone}`}
          type="button"
          onClick={() => onMarkAllNormal(visibleItems)}
          className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
        >
          <CheckCheck className="h-4 w-4" />
          Tandai Semua Normal
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
        <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-600">
          {checkedItems.length}/{visibleItems.length} dicek
        </span>
        <span className="rounded-md bg-amber-50 px-2 py-1 text-amber-700">
          {pendingItems.length} perlu detail
        </span>
        {sharedItems.length > 0 && (
          <span className="rounded-md bg-indigo-50 px-2 py-1 text-indigo-700">
            {sharedItems.length} item bersama
          </span>
        )}
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200">
        {visibleItems.map(item => {
          const damagePhotoLabel = `${item.komponen} > Scan Cepat`;
          const isProcessing = processingPhotoLabel === damagePhotoLabel;
          const hasPhoto = (item.photo_ids || []).length > 0;

          return (
            <div
              key={item.id}
              className={`flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between ${
                item.scan_status === 'needs_detail' ? 'bg-amber-50/70' : 'bg-white'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h5 className="text-xs font-bold text-slate-800">{item.komponen}</h5>
                  {item.is_shared_zone_item && (
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-indigo-600">
                      Bersama
                    </span>
                  )}
                  {hasPhoto && (
                    <span className="flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                      <Camera className="h-3 w-3" />
                      {(item.photo_ids || []).length}
                    </span>
                  )}
                </div>
                <div className="mt-1">
                  <ItemStatus item={item} />
                </div>
              </div>

              <div className="grid shrink-0 grid-cols-2 gap-1.5">
                <button
                  id={`quickscan-normal-${item.id}`}
                  type="button"
                  onClick={() => onScanResult(item, 'normal')}
                  className={`flex h-9 items-center justify-center gap-1 rounded-md border px-2 text-[10px] font-bold ${
                    item.scan_status === 'normal'
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  Normal
                </button>
                <button
                  id={`quickscan-problem-${item.id}`}
                  type="button"
                  onClick={() => onScanResult(item, 'problem')}
                  disabled={processingPhotoLabel !== null}
                  className={`flex h-9 items-center justify-center gap-1 rounded-md border px-2 text-[10px] font-bold disabled:cursor-wait disabled:opacity-60 ${
                    item.scan_status === 'needs_detail'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-amber-200 bg-white text-amber-700 hover:bg-amber-50'
                  }`}
                >
                  {isProcessing ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  Masalah
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
