import { prisma } from "../config/db.js";
import { getStatusColor } from "../utils/statusColor.js";
import { sendDiscordMessageTo } from "../utils/Discord.js";
import { buildStatusDigestMessage } from "../utils/discordTemplates.js";

export async function runStatusDigest() {
    const equipmentList = await prisma.equipment.findMany({
        include: { lab: { select: { name: true } } },
    });

    const items = equipmentList.map((eq) => ({
        equipmentName: eq.equipmentName,
        labName: eq.lab?.name ?? "Unknown Lab",
        color: getStatusColor(eq.operationStatus),
    }));

    const message = buildStatusDigestMessage(items);
    await sendDiscordMessageTo(process.env.DISCORD_PEER_MENTOR_WEBHOOK_URL, message);
    return { sent: true, message };
}
