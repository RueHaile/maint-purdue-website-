export type IntervalUnit = 'HOUR' | 'DAY' | 'WEEK' | 'MONTH';

export const INTERVAL_UNIT_OPTIONS: { value: IntervalUnit; label: string }[] = [
    { value: 'HOUR', label: 'Hours' },
    { value: 'DAY', label: 'Days' },
    { value: 'WEEK', label: 'Weeks' },
    { value: 'MONTH', label: 'Months' },
];

export const INTERVAL_UNIT_LABEL: Record<IntervalUnit, string> = {
    HOUR: 'Hours',
    DAY: 'Days',
    WEEK: 'Weeks',
    MONTH: 'Months',
};
