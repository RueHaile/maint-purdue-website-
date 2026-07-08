import ExcelJS from "exceljs";
import { prisma } from "../config/db.js";
import { getStatusColor } from "../utils/statusColor.js";

export const getDashboardSummary = async (req, res) => {
    try {
        const equipmentList = await prisma.equipment.findMany({
            include: {
                lab: { select: { id: true, name: true } },
                issueReports: { where: { status: "OPEN" } },
            },
        });

        const now = new Date();
        const items = equipmentList.map((eq) => {
            const overdue = eq.nextMaintenanceDue ? eq.nextMaintenanceDue < now : false;
            return {
                id: eq.id,
                equipmentName: eq.equipmentName,
                labId: eq.labId,
                labName: eq.lab?.name ?? null,
                operationStatus: eq.operationStatus,
                color: getStatusColor(eq.operationStatus),
                lastMaintenanceDate: eq.lastMaintenanceDate,
                nextMaintenanceDue: eq.nextMaintenanceDue,
                overdue,
                openIssueCount: eq.issueReports.length,
            };
        });

        const counts = items.reduce(
            (acc, item) => {
                acc[item.color.toLowerCase()] += 1;
                if (item.overdue) acc.overdue += 1;
                if (item.nextMaintenanceDue === null) acc.noSchedule += 1;
                acc.openIssues += item.openIssueCount;
                return acc;
            },
            { green: 0, yellow: 0, red: 0, overdue: 0, noSchedule: 0, openIssues: 0 }
        );

        return res.status(200).json({ equipment: items, counts });
    } catch (error) {
        console.error("Error in /dashboard/summary:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getDashboardCalendar = async (req, res) => {
    try {
        const now = new Date();
        const start = req.query.start
            ? new Date(req.query.start)
            : new Date(now.getFullYear(), now.getMonth(), 1);
        const end = req.query.end
            ? new Date(req.query.end)
            : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

        const [logs, issues, statusChanges, dueEquipment] = await Promise.all([
            prisma.maintenanceLog.findMany({
                where: { maintenanceDate: { gte: start, lte: end } },
                include: { equipment: { select: { id: true, equipmentName: true, labId: true } } },
            }),
            prisma.issueReport.findMany({
                where: { reportedDate: { gte: start, lte: end } },
                include: { equipment: { select: { id: true, equipmentName: true, labId: true } } },
            }),
            prisma.statusHistory.findMany({
                where: { statusDate: { gte: start, lte: end } },
                include: { equipment: { select: { id: true, equipmentName: true, labId: true } } },
            }),
            prisma.equipment.findMany({
                where: { nextMaintenanceDue: { gte: start, lte: end } },
                select: { id: true, equipmentName: true, labId: true, nextMaintenanceDue: true },
            }),
        ]);

        const events = [
            ...logs.map((log) => ({
                type: "MAINTENANCE_COMPLETED",
                date: log.maintenanceDate,
                equipmentId: log.equipment.id,
                equipmentName: log.equipment.equipmentName,
                detail: log.workPerformed,
            })),
            ...issues.map((issue) => ({
                type: "ISSUE_REPORTED",
                date: issue.reportedDate,
                equipmentId: issue.equipment.id,
                equipmentName: issue.equipment.equipmentName,
                detail: issue.issueDescription,
            })),
            ...statusChanges.map((sh) => ({
                type: "STATUS_CHANGED",
                date: sh.statusDate,
                equipmentId: sh.equipment.id,
                equipmentName: sh.equipment.equipmentName,
                detail: `${sh.oldStatus} -> ${sh.newStatus}`,
            })),
            ...dueEquipment.map((eq) => ({
                type: eq.nextMaintenanceDue < now ? "MAINTENANCE_OVERDUE" : "MAINTENANCE_DUE",
                date: eq.nextMaintenanceDue,
                equipmentId: eq.id,
                equipmentName: eq.equipmentName,
                detail: "Upcoming scheduled maintenance",
            })),
        ].sort((a, b) => new Date(a.date) - new Date(b.date));

        return res.status(200).json({ events });
    } catch (error) {
        console.error("Error in /dashboard/calendar:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getDashboardIssues = async (req, res) => {
    try {
        const status = req.query.status === "RESOLVED" ? "RESOLVED" : "OPEN";
        const issues = await prisma.issueReport.findMany({
            where: { status },
            include: { equipment: { select: { id: true, equipmentName: true, labId: true, lab: { select: { name: true } } } } },
            orderBy: { reportedDate: "desc" },
        });
        return res.status(200).json({ issues });
    } catch (error) {
        console.error("Error in /dashboard/issues:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const exportDashboardExcel = async (req, res) => {
    try {
        const [equipmentList, logs, issues, statusHistories] = await Promise.all([
            prisma.equipment.findMany({ include: { lab: true } }),
            prisma.maintenanceLog.findMany({ include: { equipment: true, config: true } }),
            prisma.issueReport.findMany({ include: { equipment: true } }),
            prisma.statusHistory.findMany({ include: { equipment: true } }),
        ]);

        const workbook = new ExcelJS.Workbook();

        const eqSheet = workbook.addWorksheet("Equipment");
        eqSheet.columns = [
            { header: "Name", key: "name", width: 30 },
            { header: "Lab", key: "lab", width: 25 },
            { header: "Status", key: "status", width: 20 },
            { header: "Last Maintenance", key: "last", width: 18 },
            { header: "Next Due", key: "next", width: 18 },
            { header: "Date Acquired", key: "acquired", width: 18 },
        ];
        equipmentList.forEach((eq) =>
            eqSheet.addRow({
                name: eq.equipmentName,
                lab: eq.lab?.name,
                status: eq.operationStatus,
                last: eq.lastMaintenanceDate,
                next: eq.nextMaintenanceDue,
                acquired: eq.dateAcquired,
            })
        );

        const logSheet = workbook.addWorksheet("Maintenance Logs");
        logSheet.columns = [
            { header: "Equipment", key: "equipment", width: 30 },
            { header: "Task", key: "task", width: 25 },
            { header: "Work Performed", key: "work", width: 40 },
            { header: "Performed By", key: "by", width: 20 },
            { header: "Date", key: "date", width: 18 },
            { header: "Parts Used", key: "parts", width: 25 },
            { header: "Notes", key: "notes", width: 30 },
        ];
        logs.forEach((log) =>
            logSheet.addRow({
                equipment: log.equipment.equipmentName,
                task: log.config?.configName ?? "General",
                work: log.workPerformed,
                by: log.performedBy,
                date: log.maintenanceDate,
                parts: log.partsUsed.join(", "),
                notes: log.notes,
            })
        );

        const issueSheet = workbook.addWorksheet("Issue Reports");
        issueSheet.columns = [
            { header: "Equipment", key: "equipment", width: 30 },
            { header: "Description", key: "desc", width: 40 },
            { header: "Reported By", key: "by", width: 20 },
            { header: "Date", key: "date", width: 18 },
            { header: "Frequency", key: "freq", width: 15 },
            { header: "Still Usable", key: "usable", width: 12 },
            { header: "Status", key: "status", width: 12 },
            { header: "Notes", key: "notes", width: 30 },
        ];
        issues.forEach((issue) =>
            issueSheet.addRow({
                equipment: issue.equipment.equipmentName,
                desc: issue.issueDescription,
                by: issue.reportedBy,
                date: issue.reportedDate,
                freq: issue.frequency,
                usable: issue.stillUsable ? "Yes" : "No",
                status: issue.status,
                notes: issue.notes,
            })
        );

        const historySheet = workbook.addWorksheet("Status History");
        historySheet.columns = [
            { header: "Equipment", key: "equipment", width: 30 },
            { header: "Old Status", key: "old", width: 20 },
            { header: "New Status", key: "new", width: 20 },
            { header: "Reason", key: "reason", width: 30 },
            { header: "Reported By", key: "by", width: 20 },
            { header: "Date", key: "date", width: 18 },
        ];
        statusHistories.forEach((sh) =>
            historySheet.addRow({
                equipment: sh.equipment.equipmentName,
                old: sh.oldStatus,
                new: sh.newStatus,
                reason: sh.reason,
                by: sh.reportedBy,
                date: sh.statusDate,
            })
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader("Content-Disposition", 'attachment; filename="equipment-export.xlsx"');
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error("Error exporting Excel:", error);
        if (!res.headersSent) {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};
