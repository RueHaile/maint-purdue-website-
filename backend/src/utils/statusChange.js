// Pure DB helper — no Discord side effects, so it's reusable from both the
// Update Status controller and the Issue Report auto-flip path without risking
// duplicate Discord messages for the same user action.
export async function applyStatusChange(tx, { equipmentId, newStatus, reason, reportedBy, reportedByUserId, notes, statusDate }) {
    const equipment = await tx.equipment.findUnique({ where: { id: equipmentId } });
    if (!equipment) {
        throw new Error("Equipment not found");
    }

    const oldStatus = equipment.operationStatus;

    const history = await tx.statusHistory.create({
        data: {
            equipmentId,
            oldStatus,
            newStatus,
            reason: reason ?? null,
            notes: notes ?? null,
            reportedBy,
            reportedByUserId: reportedByUserId ?? null,
            statusDate: statusDate ?? new Date(),
        },
    });

    const changed = oldStatus !== newStatus;
    if (changed) {
        await tx.equipment.update({ where: { id: equipmentId }, data: { operationStatus: newStatus } });
    }

    return { history, oldStatus, newStatus, changed, equipment };
}
