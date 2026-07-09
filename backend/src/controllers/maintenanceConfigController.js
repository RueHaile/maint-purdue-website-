import { prisma } from "../config/db.js";
import { recalculateEquipmentMaintenanceDates } from "../utils/maintenanceSchedule.js";

export const createMaintenanceConfig = async (req, res) => {
    const { equipmentId, configName, intervalValue, intervalUnit, startDate, userDefinedDataFields } = req.body;

    try {
        const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });
        if (!equipment) {
            return res.status(404).json({ error: "Equipment not found" });
        }

        const config = await prisma.$transaction(async (tx) => {
            const created = await tx.maintenanceConfig.create({
                data: {
                    equipmentId,
                    configName,
                    intervalValue,
                    intervalUnit,
                    ...(startDate !== undefined && { startDate: new Date(startDate) }),
                    userDefinedDataFields: userDefinedDataFields ?? {},
                },
            });
            await recalculateEquipmentMaintenanceDates(tx, equipmentId);
            return created;
        });

        return res.status(201).json(config);
    } catch (error) {
        console.error("Error creating maintenance config:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const updateMaintenanceConfig = async (req, res) => {
    const { configId } = req.params;
    const { configName, intervalValue, intervalUnit, startDate, userDefinedDataFields } = req.body;

    try {
        const config = await prisma.maintenanceConfig.findUnique({ where: { id: configId } });
        if (!config) {
            return res.status(404).json({ error: "Maintenance config not found" });
        }

        const updated = await prisma.$transaction(async (tx) => {
            const result = await tx.maintenanceConfig.update({
                where: { id: configId },
                data: {
                    ...(configName !== undefined && { configName }),
                    ...(intervalValue !== undefined && { intervalValue }),
                    ...(intervalUnit !== undefined && { intervalUnit }),
                    ...(startDate !== undefined && { startDate: new Date(startDate) }),
                    ...(userDefinedDataFields !== undefined && { userDefinedDataFields }),
                },
            });
            await recalculateEquipmentMaintenanceDates(tx, config.equipmentId);
            return result;
        });

        return res.status(200).json(updated);
    } catch (error) {
        console.error("Error updating maintenance config:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const deleteMaintenanceConfig = async (req, res) => {
    const { configId } = req.params;

    try {
        const config = await prisma.maintenanceConfig.findUnique({ where: { id: configId } });
        if (!config) {
            return res.status(404).json({ error: "Maintenance config not found" });
        }

        await prisma.$transaction(async (tx) => {
            await tx.maintenanceConfig.delete({ where: { id: configId } });
            await recalculateEquipmentMaintenanceDates(tx, config.equipmentId);
        });

        return res.status(204).send();
    } catch (error) {
        console.error("Error deleting maintenance config:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};
