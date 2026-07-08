export type OperationStatus = "OPERATIONAL" | "LIMITED" | "MAINTENANCE_REQUIRED" | "DOWN" | "LOCKED_OUT";
export type StatusColor = "GREEN" | "YELLOW" | "RED";

// Mirrors backend/src/utils/statusColor.js — kept in sync manually since this
// repo has no shared package between frontend/backend.
const STATUS_COLOR_MAP: Record<OperationStatus, StatusColor> = {
    OPERATIONAL: "GREEN",
    LIMITED: "YELLOW",
    MAINTENANCE_REQUIRED: "YELLOW",
    DOWN: "RED",
    LOCKED_OUT: "RED",
};

export const COLOR_TO_STATUS: Record<StatusColor, OperationStatus> = {
    GREEN: "OPERATIONAL",
    YELLOW: "MAINTENANCE_REQUIRED",
    RED: "DOWN",
};

export const COLOR_LABEL: Record<StatusColor, string> = {
    GREEN: "Working",
    YELLOW: "Needs Attention",
    RED: "Down / Out of Order",
};

export function getStatusColor(operationStatus: OperationStatus): StatusColor {
    return STATUS_COLOR_MAP[operationStatus] ?? "RED";
}
