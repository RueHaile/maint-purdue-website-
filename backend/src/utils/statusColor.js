// Equipment.operationStatus keeps its original 5-value enum; this maps it
// down to the 3-color model (Green/Yellow/Red) used for display, Discord
// messages, and the Update Status form's 3 buttons.
export const STATUS_COLOR_MAP = {
    OPERATIONAL: "GREEN",
    LIMITED: "YELLOW",
    MAINTENANCE_REQUIRED: "YELLOW",
    DOWN: "RED",
    LOCKED_OUT: "RED",
};

// The Update Status form only offers 3 buttons; each writes one canonical
// enum value. LIMITED/LOCKED_OUT remain valid but aren't reachable from
// that form (still handled correctly by STATUS_COLOR_MAP for display).
export const COLOR_TO_STATUS = {
    GREEN: "OPERATIONAL",
    YELLOW: "MAINTENANCE_REQUIRED",
    RED: "DOWN",
};

export const COLOR_EMOJI = {
    GREEN: "\u{1F7E2}",
    YELLOW: "\u{1F7E1}",
    RED: "\u{1F534}",
};

export function getStatusColor(operationStatus) {
    return STATUS_COLOR_MAP[operationStatus] ?? "RED";
}

export function getStatusEmoji(operationStatus) {
    return COLOR_EMOJI[getStatusColor(operationStatus)];
}
