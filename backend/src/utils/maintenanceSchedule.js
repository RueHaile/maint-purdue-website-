const HOURS_PER_UNIT = { HOUR: 1, DAY: 24, WEEK: 24 * 7, MONTH: 24 * 30 };

export function intervalToHours(intervalValue, intervalUnit) {
    return intervalValue * (HOURS_PER_UNIT[intervalUnit] ?? 1);
}

// Recalculates the cached lastMaintenanceDate/nextMaintenanceDue fields, both
// per-config and on the parent Equipment (the equipment-level nextMaintenanceDue
// is the earliest of all its configs' due dates, so the whole machine reads as
// overdue until that specific overdue task is completed). `db` accepts either
// the shared prisma client or a $transaction client (same call shape), so this
// can run inside the same transaction as the write that triggered it.
export async function recalculateEquipmentMaintenanceDates(db, equipmentId) {
    const equipment = await db.equipment.findUnique({
        where: { id: equipmentId },
        select: { id: true },
    });
    if (!equipment) return { lastMaintenanceDate: null, nextMaintenanceDue: null };

    const configs = await db.maintenanceConfig.findMany({
        where: { equipmentId },
        select: { id: true, intervalValue: true, intervalUnit: true, startDate: true },
    });

    const lastAgg = await db.maintenanceLog.aggregate({
        where: { equipmentId },
        _max: { maintenanceDate: true },
    });
    const lastMaintenanceDate = lastAgg._max.maintenanceDate ?? null;

    let nextMaintenanceDue = null;
    if (configs.length > 0) {
        const dueDates = await Promise.all(
            configs.map(async (config) => {
                const lastForConfig = await db.maintenanceLog.aggregate({
                    where: { configId: config.id },
                    _max: { maintenanceDate: true },
                });
                const configLastMaintenanceDate = lastForConfig._max.maintenanceDate ?? null;
                const base = configLastMaintenanceDate ?? config.startDate;
                const configNextDue = new Date(
                    base.getTime() + intervalToHours(config.intervalValue, config.intervalUnit) * 3_600_000
                );

                await db.maintenanceConfig.update({
                    where: { id: config.id },
                    data: { lastMaintenanceDate: configLastMaintenanceDate, nextMaintenanceDue: configNextDue },
                });

                return configNextDue;
            })
        );
        nextMaintenanceDue = new Date(Math.min(...dueDates.map((d) => d.getTime())));
    }

    await db.equipment.update({
        where: { id: equipmentId },
        data: { lastMaintenanceDate, nextMaintenanceDue },
    });

    return { lastMaintenanceDate, nextMaintenanceDue };
}
