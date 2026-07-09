import { prisma } from "../config/db.js";
import { recalculateEquipmentMaintenanceDates } from "../utils/maintenanceSchedule.js";
import { sendDiscordMessage } from "../utils/Discord.js";
import { buildMaintenanceLoggedMessage } from "../utils/discordTemplates.js";

export const createMaintenanceLog = async (req, res) => {
    const { equipmentId } = req.params;
    const { configId, workPerformed, performedBy, maintenanceDate, notes, partsUsed } = req.body;

    try {
        const equipment = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            include: { lab: { select: { name: true } } },
        });
        if (!equipment) {
            return res.status(404).json({ error: "Equipment not found" });
        }

        let config = null;
        if (configId) {
            config = await prisma.maintenanceConfig.findFirst({ where: { id: configId, equipmentId } });
            if (!config) {
                return res.status(400).json({ error: "Maintenance config does not belong to this equipment" });
            }
        }

        const log = await prisma.$transaction(async (tx) => {
            const created = await tx.maintenanceLog.create({
                data: {
                    equipmentId,
                    configId: configId ?? null,
                    workPerformed,
                    performedBy,
                    maintenanceDate: new Date(maintenanceDate),
                    notes: notes || null,
                    partsUsed: partsUsed ?? [],
                    performedByUserId: req.user.id,
                },
            });
            await recalculateEquipmentMaintenanceDates(tx, equipmentId);
            return created;
        });

        const updatedEquipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });

        sendDiscordMessage(
            buildMaintenanceLoggedMessage({
                equipment,
                log,
                config,
                nextMaintenanceDue: updatedEquipment.nextMaintenanceDue,
            })
        ).catch((err) => console.error("Discord notify failed:", err.message));

        return res.status(201).json({
            log,
            lastMaintenanceDate: updatedEquipment.lastMaintenanceDate,
            nextMaintenanceDue: updatedEquipment.nextMaintenanceDue,
        });
    } catch (error) {
        console.error("Error creating maintenance log:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};
