import { getStatusEmoji } from "./statusColor.js";

const dateFmt = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" });
const fmtDate = (date) => (date ? dateFmt.format(new Date(date)) : "N/A");
const readableStatus = (status) => status.replace(/_/g, " ");

export function buildMaintenanceLoggedMessage({ equipment, log, config, nextMaintenanceDue }) {
    const partsLine = log.partsUsed?.length ? `\nParts used: ${log.partsUsed.join(", ")}` : "";
    const notesLine = log.notes ? `\nNotes: ${log.notes}` : "";
    return `\u{1F527} **Maintenance Logged** — ${equipment.equipmentName} (${equipment.lab?.name ?? "Unknown Lab"})
Task: ${config?.configName ?? "General maintenance"}
Performed by: ${log.performedBy} on ${fmtDate(log.maintenanceDate)}
Work: ${log.workPerformed}${partsLine}${notesLine}
Next due: ${nextMaintenanceDue ? fmtDate(nextMaintenanceDue) : "No schedule configured"}`;
}

export function buildIssueReportedMessage({ equipment, report, statusChanged }) {
    const notesLine = report.notes ? `\nNotes: ${report.notes}` : "";
    const flipLine = statusChanged ? "\n⚠️ Status auto-updated to YELLOW (Needs Attention)" : "";
    return `\u{1F7E1} **Issue Reported** — ${equipment.equipmentName} (${equipment.lab?.name ?? "Unknown Lab"})
Reported by: ${report.reportedBy} on ${fmtDate(report.reportedDate)}
Frequency: ${report.frequency} | Still usable: ${report.stillUsable ? "Yes" : "No"}
Description: ${report.issueDescription}${notesLine}${flipLine}`;
}

export function buildIssueResolvedMessage({ equipment, report }) {
    return `\u{2705} **Issue Resolved** — ${equipment.equipmentName} (${equipment.lab?.name ?? "Unknown Lab"})
Issue: ${report.issueDescription}
Resolved on ${fmtDate(report.resolvedAt)}`;
}

export function buildStatusChangedMessage({ equipment, oldStatus, newStatus, reason, reportedBy, statusDate, notes }) {
    const notesLine = notes ? `\nNotes: ${notes}` : "";
    return `\u{1F4CB} **Status Changed** — ${equipment.equipmentName}: ${readableStatus(oldStatus)} ${getStatusEmoji(oldStatus)} → ${readableStatus(newStatus)} ${getStatusEmoji(newStatus)}
Reason: ${reason ?? "No reason provided"}
Reported by: ${reportedBy} on ${fmtDate(statusDate)}${notesLine}`;
}

export function buildStatusDigestMessage(equipmentList) {
    const total = equipmentList.length;
    const notGreen = equipmentList.filter((e) => e.color !== "GREEN");

    if (notGreen.length === 0) {
        return `✅ All equipment operational — ${total}/${total} machines green.`;
    }

    const yellow = notGreen.filter((e) => e.color === "YELLOW");
    const red = notGreen.filter((e) => e.color === "RED");
    const lines = [`⚠️ **Equipment Status Digest — ${dateFmt.format(new Date())}**`];
    if (yellow.length) {
        lines.push(`\u{1F7E1} Needs Attention: ${yellow.map((e) => `${e.equipmentName} (${e.labName})`).join(", ")}`);
    }
    if (red.length) {
        lines.push(`\u{1F534} Down: ${red.map((e) => `${e.equipmentName} (${e.labName})`).join(", ")}`);
    }
    return lines.join("\n");
}

export function buildMaintenanceReminderMessage(dueList) {
    const today = new Date();
    const lines = [`\u{1F527} **Maintenance Due Reminder — ${dateFmt.format(today)}**`];
    for (const item of dueList) {
        const due = new Date(item.nextMaintenanceDue);
        const diffDays = Math.round((due.getTime() - today.getTime()) / 86_400_000);
        const status = diffDays < 0
            ? `**OVERDUE by ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? "" : "s"}**`
            : `due in ${diffDays} day${diffDays === 1 ? "" : "s"}`;
        lines.push(`- ${item.equipmentName} (${item.labName}): ${status} (${fmtDate(item.nextMaintenanceDue)})`);
    }
    return lines.join("\n");
}
