import { prisma } from "../config/db.js";
import { applyStatusChange } from "../utils/statusChange.js";
import { sendDiscordMessageTo } from "../utils/Discord.js";
import { buildincidentReportedMessage, buildIssueResolvedMessage, buildStatusChangedMessage } from "../utils/discordTemplates.js";

export const createincidentReport = async (req, res) => {
    const { equipmentId } = req.params;
    const { issueDescription, reportedBy, reportedDate, frequency, stillUsable, notes, flagStatus } = req.body;

    try {
        const equipment = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            include: { lab: { select: { name: true } } },
        });
        if (!equipment) {
            return res.status(404).json({ error: "Equipment not found" });
        }

        const shouldFlag = flagStatus !== false && equipment.operationStatus === "OPERATIONAL";

        const result = await prisma.$transaction(async (tx) => {
            const report = await tx.incidentReport.create({
                data: {
                    equipmentId,
                    issueDescription,
                    // reportedBy,
                    // reportedByUserId: req.user.id,
                    // reportedDate: new Date(reportedDate),
                    // frequency,
                    // stillUsable,
                    // notes: notes || null,
                },
            });

            let statusChanged = false;
            let oldStatus = null;
            if (shouldFlag) {
                const statusResult = await applyStatusChange(tx, {
                    equipmentId,
                    // newStatus: "MAINTENANCE_REQUIRED",
                    // reason: "Auto-flagged from issue report",
                    // reportedBy,
                    // reportedByUserId: req.user.id,
                    // statusDate: new Date(reportedDate),
                });
                // statusChanged = statusResult.changed;
                // oldStatus = statusResult.oldStatus;
            }

            return { report, statusChanged, oldStatus };
        });

        sendDiscordMessageTo(
            process.env.DISCORD_MAINTAINER_WEBHOOK_URL,
            buildincidentReportedMessage({
                equipment,
                report: result.report,
                // statusChanged: result.statusChanged,
            })
        ).catch((err) => console.error("Discord notify failed:", err.message));

        if (result.statusChanged) {
            sendDiscordMessageTo(
                process.env.DISCORD_STATUS_WEBHOOK_URL,
                buildStatusChangedMessage({
                    equipment,
                    // oldStatus: result.oldStatus,
                    // newStatus: "MAINTENANCE_REQUIRED",
                    // reason: "Auto-flagged from issue report",
                    // reportedBy,
                    // statusDate: reportedDate,
                    // notes: null,
                })
            ).catch((err) => console.error("Discord notify failed:", err.message));
        }

        return res.status(201).json(result);
    } catch (error) {
        console.error("Error creating issue report:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const resolveincidentReport = async (req, res) => {
    const { equipmentId, incidentReportId } = req.params;

    try {
        const report = await prisma.incidentReport.findFirst({
            where: { id: incidentReportId, equipmentId },
            include: { equipment: { include: { lab: { select: { name: true } } } } },
        });
        if (!report) {
            return res.status(404).json({ error: "Issue report not found" });
        }

        const updated = await prisma.incidentReport.update({
            where: { id: incidentReportId },
            data: { status: "RESOLVED", resolvedAt: new Date(), resolvedByUserId: req.user.id },
        });

        sendDiscordMessageTo(
            process.env.DISCORD_STATUS_WEBHOOK_URL,
            buildIssueResolvedMessage({ equipment: report.equipment, report: updated })
        ).catch((err) => console.error("Discord notify failed:", err.message));

        return res.status(200).json(updated);
    } catch (error) {
        console.error("Error resolving issue report:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};
