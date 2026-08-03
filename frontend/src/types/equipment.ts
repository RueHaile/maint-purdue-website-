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
