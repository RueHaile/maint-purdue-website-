// Mirrors the OperationStatus enum in backend/prisma/schema.prisma
export type OperationStatus =
    | 'OPERATIONAL'
    | 'LIMITED'
    | 'MAINTENANCE_REQUIRED_OPERATIONAL'
    | 'MAINTENANCE_REQUIRED_LIMITED'
    | 'MAINTENANCE_REQUIRED_DOWN'
    | 'DOWN'
    | 'LOCKED_OUT';

export const STATUS_LABELS: Record<OperationStatus, string> = {
    OPERATIONAL: 'Operational',
    LIMITED: 'Limited',
    MAINTENANCE_REQUIRED_OPERATIONAL: 'Maintenance Required — Still in Use',
    MAINTENANCE_REQUIRED_LIMITED: 'Maintenance Required — Still in Limited Use',
    MAINTENANCE_REQUIRED_DOWN: 'Maintenance Required — Down',
    DOWN: 'Down',
    LOCKED_OUT: 'Locked Out',
};

// The statuses selectable from the equipment page's status-change button.
export const EQUIPMENT_STATUS_OPTIONS: { value: OperationStatus; label: string }[] = [
    { value: 'OPERATIONAL', label: STATUS_LABELS.OPERATIONAL },
    { value: 'MAINTENANCE_REQUIRED_OPERATIONAL', label: STATUS_LABELS.MAINTENANCE_REQUIRED_OPERATIONAL },
    { value: 'MAINTENANCE_REQUIRED_LIMITED', label: STATUS_LABELS.MAINTENANCE_REQUIRED_LIMITED },
    { value: 'MAINTENANCE_REQUIRED_DOWN', label: STATUS_LABELS.MAINTENANCE_REQUIRED_DOWN },
    { value: 'LOCKED_OUT', label: STATUS_LABELS.LOCKED_OUT },
];

// Semantic badge color per status, mirroring the old dark-theme color coding.
export const STATUS_BADGE_COLORS: Record<OperationStatus, import('../styles/ui').BadgeColor> = {
    OPERATIONAL: 'green',
    LIMITED: 'amber',
    MAINTENANCE_REQUIRED_OPERATIONAL: 'orange',
    MAINTENANCE_REQUIRED_LIMITED: 'orange',
    MAINTENANCE_REQUIRED_DOWN: 'orange',
    DOWN: 'red',
    LOCKED_OUT: 'purple',
};

// Solid (non-pill) button/tile colors for the status-change picker, mirroring
// the old .status-choice-button per-status colors.
export const STATUS_TILE_COLORS: Record<OperationStatus, string> = {
    OPERATIONAL: 'bg-green-600 hover:bg-green-700',
    LIMITED: 'bg-amber-500 hover:bg-amber-600',
    MAINTENANCE_REQUIRED_OPERATIONAL: 'bg-orange-500 hover:bg-orange-600',
    MAINTENANCE_REQUIRED_LIMITED: 'bg-orange-600 hover:bg-orange-700',
    MAINTENANCE_REQUIRED_DOWN: 'bg-orange-700 hover:bg-orange-800',
    DOWN: 'bg-red-600 hover:bg-red-700',
    LOCKED_OUT: 'bg-purple-600 hover:bg-purple-700',
};
