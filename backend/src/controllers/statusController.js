import { prisma } from "../config/db.js";
import { COLOR_TO_STATUS } from "../utils/statusColor.js";
import { applyStatusChange } from "../utils/statusChange.js";
import { sendDiscordMessageTo } from "../utils/Discord.js";
import { buildStatusChangedMessage } from "../utils/discordTemplates.js";

export const updateEquipmentStatus = async (req, res) => {
    const { equipmentId } = req.params;
    const { color, reason, reportedBy, statusDate, notes } = req.body;

    try {
        const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });
        if (!equipment) {
            return res.status(404).json({ error: "Equipment not found" });
        }

        const newStatus = COLOR_TO_STATUS[color];

        const result = await prisma.$transaction((tx) =>
            applyStatusChange(tx, {
                equipmentId,
                newStatus,
                reason,
                reportedBy,
                reportedByUserId: req.user.id,
                notes,
                statusDate: new Date(statusDate),
            })
        );

        if (result.changed) {
            sendDiscordMessageTo(
                process.env.DISCORD_STATUS_WEBHOOK_URL,
                buildStatusChangedMessage({
                    equipment,
                    oldStatus: result.oldStatus,
                    newStatus,
                    reason,
                    reportedBy,
                    statusDate,
                    notes,
                })
            ).catch((err) => console.error("Discord notify failed:", err.message));
        }

        return res.status(200).json(result);
    } catch (error) {
        console.error("Error updating status:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};
