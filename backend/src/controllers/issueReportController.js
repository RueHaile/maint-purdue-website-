import { prisma } from "../config/db.js";
import { applyStatusChange } from "../utils/statusChange.js";
import { sendDiscordMessageTo } from "../utils/Discord.js";
import { buildIssueReportedMessage, buildIssueResolvedMessage, buildStatusChangedMessage } from "../utils/discordTemplates.js";

export const createIssueReport = async (req, res) => {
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
            const report = await tx.issueReport.create({
                data: {
                    equipmentId,
                    issueDescription,
                    reportedBy,
                    reportedByUserId: req.user.id,
                    reportedDate: new Date(reportedDate),
                    frequency,
                    stillUsable,
                    notes: notes || null,
                },
            });

            let statusChanged = false;
            let oldStatus = null;
            if (shouldFlag) {
                const statusResult = await applyStatusChange(tx, {
                    equipmentId,
                    newStatus: "MAINTENANCE_REQUIRED",
                    reason: "Auto-flagged from issue report",
                    reportedBy,
                    reportedByUserId: req.user.id,
                    statusDate: new Date(reportedDate),
                });
                statusChanged = statusResult.changed;
                oldStatus = statusResult.oldStatus;
            }

            return { report, statusChanged, oldStatus };
        });

        sendDiscordMessageTo(
            process.env.DISCORD_MAINTAINER_WEBHOOK_URL,
            buildIssueReportedMessage({
                equipment,
                report: result.report,
                statusChanged: result.statusChanged,
            })
        ).catch((err) => console.error("Discord notify failed:", err.message));

        if (result.statusChanged) {
            sendDiscordMessageTo(
                process.env.DISCORD_STATUS_WEBHOOK_URL,
                buildStatusChangedMessage({
                    equipment,
                    oldStatus: result.oldStatus,
                    newStatus: "MAINTENANCE_REQUIRED",
                    reason: "Auto-flagged from issue report",
                    reportedBy,
                    statusDate: reportedDate,
                    notes: null,
                })
            ).catch((err) => console.error("Discord notify failed:", err.message));
        }

        return res.status(201).json(result);
    } catch (error) {
        console.error("Error creating issue report:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const resolveIssueReport = async (req, res) => {
    const { equipmentId, issueReportId } = req.params;

    try {
        const report = await prisma.issueReport.findFirst({
            where: { id: issueReportId, equipmentId },
            include: { equipment: { include: { lab: { select: { name: true } } } } },
        });
        if (!report) {
            return res.status(404).json({ error: "Issue report not found" });
        }

        const updated = await prisma.issueReport.update({
            where: { id: issueReportId },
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
