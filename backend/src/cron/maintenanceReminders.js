import { prisma } from "../config/db.js";
import { sendDiscordMessageTo } from "../utils/Discord.js";
import { buildMaintenanceReminderMessage } from "../utils/discordTemplates.js";

export async function runMaintenanceReminders() {
    const fiveDaysFromNow = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);

    const dueEquipment = await prisma.equipment.findMany({
        where: { nextMaintenanceDue: { not: null, lte: fiveDaysFromNow } },
        include: { lab: { select: { name: true } } },
        orderBy: { nextMaintenanceDue: "asc" },
    });

    if (dueEquipment.length === 0) {
        return { sent: false, reason: "No equipment due or overdue" };
    }

    const items = dueEquipment.map((eq) => ({
        equipmentName: eq.equipmentName,
        labName: eq.lab?.name ?? "Unknown Lab",
        nextMaintenanceDue: eq.nextMaintenanceDue,
    }));

    const message = buildMaintenanceReminderMessage(items);
    await sendDiscordMessageTo(process.env.DISCORD_PEER_MENTOR_WEBHOOK_URL, message);
    return { sent: true, message };
}
