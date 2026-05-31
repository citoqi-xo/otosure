/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ChassisItem, ExteriorZoneId } from '../types';
import {
  CHASSIS_FRONT_COMPONENTS,
  CHASSIS_UNDERBODY_COMPONENTS,
  CHASSIS_ZONE_FRONT_COMPONENTS,
  CHASSIS_ZONE_LEFT_COMPONENTS,
  CHASSIS_ZONE_REAR_COMPONENTS,
  CHASSIS_ZONE_RIGHT_COMPONENTS
} from './componentsData';

export type ChassisLocation = 'front' | 'underbody';

const LEGACY_CHASSIS_COMPONENT_ALIASES = new Map([
  ['Pilar Depan Liri', 'Pilar Depan Kiri']
]);

const chassisComponentsByLocation: Record<ChassisLocation, Set<string>> = {
  front: new Set(CHASSIS_FRONT_COMPONENTS),
  underbody: new Set(CHASSIS_UNDERBODY_COMPONENTS)
};

const chassisComponentsByZone: Record<ExteriorZoneId, Set<string>> = {
  front: new Set(CHASSIS_ZONE_FRONT_COMPONENTS),
  left: new Set(CHASSIS_ZONE_LEFT_COMPONENTS),
  rear: new Set(CHASSIS_ZONE_REAR_COMPONENTS),
  right: new Set(CHASSIS_ZONE_RIGHT_COMPONENTS)
};

function normalizeChassisComponentName(componentName: string) {
  return LEGACY_CHASSIS_COMPONENT_ALIASES.get(componentName) || componentName;
}

export function getChassisItemsForLocation(
  items: ChassisItem[],
  location: ChassisLocation
) {
  const targetComponents = chassisComponentsByLocation[location];
  return items.filter(item =>
    targetComponents.has(normalizeChassisComponentName(item.komponen))
  );
}

export function getChassisItemsForZone(
  items: ChassisItem[],
  zoneId: ExteriorZoneId
) {
  const targetComponents = chassisComponentsByZone[zoneId];
  return items.filter(item =>
    targetComponents.has(normalizeChassisComponentName(item.komponen))
  );
}

export function getChassisCountByZone(items: ChassisItem[]): Record<ExteriorZoneId, number> {
  return {
    front: getChassisItemsForZone(items, 'front').length,
    left: getChassisItemsForZone(items, 'left').length,
    rear: getChassisItemsForZone(items, 'rear').length,
    right: getChassisItemsForZone(items, 'right').length
  };
}
