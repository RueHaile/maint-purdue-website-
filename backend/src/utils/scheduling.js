import { addHours, addDays, addWeeks, addMonths } from 'date-fns';

// HTML <input type="date"> values are plain "YYYY-MM-DD" strings with no
// timezone. Handing one to `new Date(...)` parses it as UTC midnight, which
// renders as the previous day in any timezone behind UTC. Parsing the
// components directly keeps the date on the calendar day the user picked.
export function parseLocalDate(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
}

// Computes the next due date for a recurring maintenance task, anchored to
// whenever the last cycle actually completed (not the original start date),
// so the schedule rolls forward from real completions.
export function computeNextDueDate(fromDate, intervalValue, intervalUnit) {
    switch (intervalUnit) {
        case 'HOURS':
            return addHours(fromDate, intervalValue);
        case 'DAYS':
            return addDays(fromDate, intervalValue);
        case 'WEEKS':
            return addWeeks(fromDate, intervalValue);
        case 'MONTHS':
            return addMonths(fromDate, intervalValue);
        default:
            throw new Error(`Unknown interval unit: ${intervalUnit}`);
    }
}

export function configHasSchedule(config) {
    return Boolean(config.intervalValue && config.intervalUnit);
}

// Lazily flips equipment to MAINTENANCE_REQUIRED once it has an overdue
// pending task — computed on read, same as the existing calendar endpoint's
// overdue detection, so no cron job is needed. Never downgrades a status
// someone deliberately set (DOWN, LOCKED_OUT), only escalates from
// OPERATIONAL/LIMITED.
export async function escalateIfOverdue(prisma, equipmentId, currentStatus) {
    if (currentStatus !== 'OPERATIONAL' && currentStatus !== 'LIMITED') {
        return currentStatus;
    }

    const overdueTask = await prisma.scheduledTask.findFirst({
        where: {
            status: 'PENDING',
            archiveStatus: 'ACTIVE',
            dueDate: { lt: new Date() },
            config: { equipmentId, archiveStatus: 'ACTIVE' },
        },
    });

    if (!overdueTask) {
        return currentStatus;
    }

    const escalatedStatus = currentStatus === 'LIMITED'
        ? 'MAINTENANCE_REQUIRED_LIMITED'
        : 'MAINTENANCE_REQUIRED_OPERATIONAL';

    await prisma.equipment.update({
        where: { id: equipmentId },
        data: { operationStatus: escalatedStatus },
    });

    return escalatedStatus;
}
