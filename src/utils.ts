/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Grade, PaintComponent, ExteriorItem, InteriorItem, MechanicalItem, ChassisItem } from './types';

/**
 * Format number to Indonesian Rupiah (e.g. Rp 76.000.000)
 */
export function formatRupiah(amount: number | undefined): string {
  if (amount === undefined || isNaN(amount)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount).replace(/\s/g, '');
}

/**
 * Format KM with dot separator
 */
export function formatKM(km: number | undefined): string {
  if (km === undefined || isNaN(km)) return '0';
  return new Intl.NumberFormat('id-ID').format(km);
}

/**
 * Parse string no_polisi to uppercase and auto spaced formatted
 * Example: b1234abc -> B 1234 ABC
 */
export function formatNoPolisi(val: string): string {
  let cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // Match prefix, number, and suffix
  const match = cleaned.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/);
  if (match) {
    return `${match[1]} ${match[2]}${match[3] ? ' ' + match[3] : ''}`;
  }
  return cleaned;
}

/**
 * Paint thickness evaluation logic
 * - Normal: rata-rata nilai <= 145 mikron
 * - Tidak Normal: rata-rata nilai > 145 mikron,
 *   ATAU selisih nilai absolut komponen vs rata-rata total > 30
 */
export function evaluatePaintComponent(
  compValue: number,
  totalAverage: number
): 'Normal' | 'TidakNormal' {
  if (compValue > 145) return 'TidakNormal';
  if (Math.abs(compValue - totalAverage) > 30) return 'TidakNormal';
  return 'Normal';
}

/**
 * Auto-calculate Grade for Exterior
 */
export function calculateExteriorGrade(items: ExteriorItem[]): Grade {
  const assessed = items.filter(i => !i.tidak_dinilai);
  const issues = assessed.filter(i => i.kondisi !== 'Normal');
  const count = issues.length;
  if (count === 0) return 'A';

  const maxLevel = Math.max(...issues.map(i => i.level_kerusakan || 0), 0);

  // If there's heavy damage or structural damage:
  if (maxLevel === 4) return 'D'; // >15 or level 4 is D
  if (assessed.some(i => i.komponen === 'Keseluruhan Eksterior' && (i.level_kerusakan || 0) >= 3)) {
    return 'E'; // Severe structural damage
  }

  if (count > 15 || maxLevel >= 4) {
    return 'D';
  } else if (count >= 6 || maxLevel === 3) {
    return 'C';
  } else if (count >= 1 && count <= 5 && maxLevel <= 2) {
    return 'B';
  }

  return 'B';
}

/**
 * Auto-calculate Grade for Interior
 */
export function calculateInteriorGrade(items: InteriorItem[]): Grade {
  const assessed = items.filter(i => !i.tidak_dinilai);
  const issues = assessed.filter(i => i.kondisi !== 'Normal');
  const count = issues.length;
  if (count === 0) return 'A';

  const maxLevel = Math.max(...issues.map(i => i.level_kerusakan || 0), 0);

  if (assessed.some(i => i.komponen === 'Keseluruhan Interior' && (i.level_kerusakan || 0) >= 3)) {
    return 'E'; // Severe internal structural issues
  }

  if (count > 15 || maxLevel >= 4) {
    return 'D';
  } else if (count >= 6 || maxLevel === 3) {
    return 'C';
  } else if (count >= 1 && count <= 5 && maxLevel <= 2) {
    return 'B';
  }

  return 'B';
}

/**
 * Auto-calculate Grade for Mechanical & Engine
 * A: Semua Normal
 * B: 1-3 item tidak normal, tidak kritis
 * C: 4-8 item tidak normal, ATAU 1 item kritis
 * D: >8 item tidak normal, ATAU >1 item kritis
 */
export function calculateMechanicalGrade(items: MechanicalItem[]): Grade {
  const assessed = items.filter(i => !i.tidak_dinilai);
  const issues = assessed.filter(i => i.kondisi !== 'Normal');
  const count = issues.length;
  if (count === 0) return 'A';

  // Define critical engine components
  const criticalComponents = [
    "Engine Core", "Elektrikal Jok", "EPS (Electronic Power Steering)", "Disc Brake",
    "Getaran & Suara Mesin", "Oli Mesin", "Radiator dan Selang Pendingin", "Turbo Charger"
  ];

  const criticalIssuesCount = issues.filter(i => criticalComponents.includes(i.komponen)).length;

  if (count > 8 || criticalIssuesCount > 1) {
    return 'D';
  } else if (count >= 4 || criticalIssuesCount === 1) {
    return 'C';
  } else if (count >= 1 && count <= 3 && criticalIssuesCount === 0) {
    return 'B';
  }

  return 'B';
}

/**
 * Auto-calculate Grade for Chassis
 * A: Semua Normal (bebas tabrak)
 * B: 1-2 item minor
 * C: 3-5 item atau ada tanda perbaikan
 * D: Kerusakan signifikan
 * E: Kerusakan berat / bekas kecelakaan besar
 */
export function calculateChassisGrade(items: ChassisItem[], bebasTabrak: boolean): Grade {
  if (!bebasTabrak) return 'E'; // Not bebas_tabrak triggers E
  const assessed = items.filter(i => !i.tidak_dinilai);
  const issues = assessed.filter(i => i.kondisi !== 'Normal');
  const count = issues.length;
  if (count === 0) return 'A';

  // Major/critical chassis structural points
  const majorChassisComponents = [
    "Pilar Depan Kanan", "Pilar Depan Liri", "Pilar Tengah Kanan", "Pilar Tengah Kiri",
    "Rangka Bawah dan Samping"
  ];

  const majorIssuesCount = issues.filter(i => majorChassisComponents.includes(i.komponen)).length;

  if (majorIssuesCount > 1) {
    return 'E';
  } else if (majorIssuesCount === 1 || count > 5) {
    // signifikan
    return 'D';
  } else if (count >= 3 && count <= 5) {
    return 'C';
  } else if (count >= 1 && count <= 2) {
    return 'B';
  }

  return 'B';
}

/**
 * Calculate Grand Total Grade based on 4 parts
 */
export function calculateGrandTotalGrade(
  ext: Grade,
  int: Grade,
  mech: Grade,
  cha: Grade
): Grade {
  const gradePoints: Record<Grade, number> = {
    'A': 4,
    'B': 3,
    'C': 2,
    'D': 1,
    'E': 0
  };

  const points = [gradePoints[ext], gradePoints[int], gradePoints[mech], gradePoints[cha]];
  const average = points.reduce((a, b) => a + b, 0) / 4;

  const pointToGrade = (avg: number): Grade => {
    if (avg >= 3.5) return 'A';
    if (avg >= 2.5) return 'B';
    if (avg >= 1.5) return 'C';
    if (avg >= 0.5) return 'D';
    return 'E';
  };

  let computed = pointToGrade(average);

  // If any critical category is extremely low (D or E), cap the total grade maximum at C
  if ((ext === 'D' || interiorIsLow(int) || mech === 'D' || cha === 'D') && (computed === 'A' || computed === 'B')) {
    computed = 'C';
  }

  if (cha === 'E' || ext === 'E') {
    return 'E'; // Heavy structural damage automatically cascades
  }

  return computed;
}

function interiorIsLow(g: Grade): boolean {
  return g === 'D' || g === 'E';
}
