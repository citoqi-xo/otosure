/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AlertTriangle, Car, CheckCircle2, Circle, ScanLine } from 'lucide-react';
import {
  EXTERIOR_ZONE_DEFINITIONS,
  getExteriorZoneDefinition
} from '../data/exteriorZones';
import type {
  ExteriorWorkflow,
  ExteriorZoneId,
  ExteriorZoneMode,
  ExteriorZoneStatus
} from '../types';

interface ExteriorZoneOverviewProps {
  workflow: ExteriorWorkflow;
  activeZone: ExteriorZoneId;
  activeSection?: string;
  chassisCountByZone?: Record<ExteriorZoneId, number>;
  onSelectZone: (zoneId: ExteriorZoneId) => void;
  onModeChange: (mode: ExteriorZoneMode) => void;
}

const STATUS_STYLES: Record<ExteriorZoneStatus, string> = {
  not_started: 'border-slate-200 bg-white text-slate-600',
  needs_detail: 'border-amber-300 bg-amber-50 text-amber-900',
  completed: 'border-emerald-300 bg-emerald-50 text-emerald-900'
};

const STATUS_LABELS: Record<ExteriorZoneStatus, string> = {
  not_started: 'Belum dibuka',
  needs_detail: 'Perlu dilengkapi',
  completed: 'Selesai'
};

const STATUS_FILLS: Record<ExteriorZoneStatus, string> = {
  not_started: '#CBD5E1',
  needs_detail: '#F59E0B',
  completed: '#10B981'
};

const ZONE_REGIONS: Record<ExteriorZoneId, { x: number; y: number; width: number; height: number }> = {
  front: { x: 48, y: 20, width: 144, height: 100 },
  right: { x: 150, y: 105, width: 74, height: 210 },
  rear: { x: 48, y: 300, width: 144, height: 100 },
  left: { x: 16, y: 105, width: 74, height: 210 }
};

function ZoneStatusIcon({ status }: { status: ExteriorZoneStatus }) {
  if (status === 'completed') {
    return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  }
  if (status === 'needs_detail') {
    return <AlertTriangle className="h-4 w-4 text-amber-600" />;
  }
  return <Circle className="h-4 w-4 text-slate-300" />;
}

function TopViewCarDiagram({
  workflow,
  activeZone,
  onSelectZone
}: {
  workflow: ExteriorWorkflow;
  activeZone: ExteriorZoneId;
  onSelectZone: (zoneId: ExteriorZoneId) => void;
}) {
  return (
    <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-4">
      <svg
        viewBox="0 0 240 420"
        className="h-[310px] w-auto max-w-full"
        aria-label="Diagram kendaraan tampak atas dengan empat zona pemeriksaan"
      >
        <rect x="69" y="42" width="102" height="336" rx="42" fill="#FFFFFF" stroke="#64748B" strokeWidth="3" />
        <rect x="82" y="108" width="76" height="190" rx="24" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" />
        <path d="M89 112 L101 81 H139 L151 112" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="2" />
        <path d="M89 294 L101 337 H139 L151 294" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="2" />
        <rect x="56" y="93" width="17" height="52" rx="7" fill="#334155" />
        <rect x="167" y="93" width="17" height="52" rx="7" fill="#334155" />
        <rect x="56" y="276" width="17" height="52" rx="7" fill="#334155" />
        <rect x="167" y="276" width="17" height="52" rx="7" fill="#334155" />
        <line x1="82" y1="202" x2="158" y2="202" stroke="#94A3B8" strokeWidth="2" />
        <line x1="120" y1="108" x2="120" y2="298" stroke="#CBD5E1" strokeWidth="2" />

        {EXTERIOR_ZONE_DEFINITIONS.map(definition => {
          const region = ZONE_REGIONS[definition.id];
          const zone = workflow.zones[definition.id];
          const isActive = definition.id === activeZone;

          return (
            <g
              key={definition.id}
              role="button"
              tabIndex={0}
              aria-label={`${definition.label}: ${STATUS_LABELS[zone.status]}`}
              onClick={() => onSelectZone(definition.id)}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectZone(definition.id);
                }
              }}
              className="cursor-pointer outline-none"
            >
              <rect
                x={region.x}
                y={region.y}
                width={region.width}
                height={region.height}
                rx="16"
                fill={STATUS_FILLS[zone.status]}
                fillOpacity={isActive ? 0.42 : 0.22}
                stroke={isActive ? '#1A2B4A' : STATUS_FILLS[zone.status]}
                strokeWidth={isActive ? 4 : 2}
                strokeDasharray={isActive ? undefined : '6 5'}
              />
              <text
                x={region.x + region.width / 2}
                y={region.y + region.height / 2 + 4}
                textAnchor="middle"
                fill="#0F172A"
                fontSize="11"
                fontWeight="700"
              >
                {definition.shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ExteriorZoneOverview({
  workflow,
  activeZone,
  activeSection,
  chassisCountByZone,
  onSelectZone,
  onModeChange
}: ExteriorZoneOverviewProps) {
  const selectedDefinition = getExteriorZoneDefinition(activeZone);
  const selectedZone = workflow.zones[activeZone];

  return (
    <section className="mb-6 border-y border-slate-200 bg-white py-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Car className="h-5 w-5 text-[#1A2B4A]" />
            <h4 className="text-sm font-bold text-slate-800">Zona Keliling Luar</h4>
          </div>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
            Pilih sisi kendaraan yang sedang diperiksa. Status zona disimpan bersama draft offline.
          </p>
        </div>

        {activeSection === 'exterior' && (
          <div className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(['quick_scan', 'detail'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => onModeChange(mode)}
                className={`flex h-8 items-center gap-1.5 rounded-md px-3 text-[11px] font-bold transition-colors ${
                  selectedZone.mode === mode
                    ? 'bg-[#1A2B4A] text-white shadow-sm'
                    : 'text-slate-500 hover:bg-white'
                }`}
              >
                <ScanLine className="h-3.5 w-3.5" />
                {mode === 'quick_scan' ? 'Scan Cepat' : 'Detail'}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[220px_1fr]">
        <TopViewCarDiagram
          workflow={workflow}
          activeZone={activeZone}
          onSelectZone={onSelectZone}
        />
        <div className="grid grid-cols-2 gap-2">
          {EXTERIOR_ZONE_DEFINITIONS.map(definition => {
            const zone = workflow.zones[definition.id];
            const isActive = definition.id === activeZone;

            return (
              <button
                id={`exterior-zone-${definition.id}`}
                key={definition.id}
                type="button"
                onClick={() => onSelectZone(definition.id)}
                className={`min-h-24 rounded-lg border p-3 text-left transition-all ${
                  STATUS_STYLES[zone.status]
                } ${isActive ? 'ring-2 ring-[#1A2B4A] ring-offset-2' : 'hover:border-slate-400'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{definition.label}</span>
                  <ZoneStatusIcon status={zone.status} />
                </div>
                <p className="mt-3 text-[10px] font-mono font-bold uppercase opacity-70">
                  {STATUS_LABELS[zone.status]}
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {zone.exterior_item_ids.length} eksterior · {zone.paint_component_ids.length} cat
                  {chassisCountByZone && ` · ${chassisCountByZone[definition.id]} rangka`}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-bold text-slate-800">{selectedDefinition.label}:</span>{' '}
          {selectedDefinition.description}
        </p>
        <p className="shrink-0 font-mono text-[11px] font-bold text-amber-700">
          {workflow.pending_detail_item_ids.length} item tertunda
        </p>
      </div>
    </section>
  );
}
