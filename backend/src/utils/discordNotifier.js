// Sends the app's Discord notifications: real-time status/log/incident
// messages, plus the daily per-lab digest and global rollup. Every message is
// a fixed template — the only thing that changes per call is the data
// dropped into it. Sending is always fire-and-forget: a bad or missing
// webhook URL, or Discord being unreachable, must never break the request
// that triggered it.

export const STATUS_LABELS = {
    OPERATIONAL: 'Operational',
    LIMITED: 'Limited',
    MAINTENANCE_REQUIRED_OPERATIONAL: 'Maintenance Required — Still in Use',
    MAINTENANCE_REQUIRED_LIMITED: 'Maintenance Required — Still in Limited Use',
    MAINTENANCE_REQUIRED_DOWN: 'Maintenance Required — Down',
    DOWN: 'Down',
    LOCKED_OUT: 'Locked Out',
};

export async function sendDiscordMessage(webhookUrl, content) {
    if (!webhookUrl) return;
    try {
        const res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content }),
        });
        if (!res.ok) {
            console.error(`Discord webhook responded ${res.status} ${res.statusText}`);
        }
    } catch (error) {
        console.error('Failed to send Discord message:', error.message);
    }
}

// userDefinedDataFields covers both ad-hoc fields a user typed in on the spot
// and per-equipment template fields an admin defined ahead of time — from
// here on they're indistinguishable, just extra lines appended to the message.
function formatCustomFieldLines(userDefinedDataFields) {
    if (!userDefinedDataFields) return [];
    return Object.entries(userDefinedDataFields)
        .filter(([key]) => key && key.trim())
        .map(([key, value]) => `${key}: ${value}`);
}

async function getGlobalWebhookUrl(prisma) {
    const settings = await prisma.appSettings.findUnique({ where: { id: 'global' } });
    return settings?.globalStatusWebhookUrl || null;
}

function statusChangeMessage({ labName, equipmentName, statusLabel, userName }) {
    return [
        '🔧 Status Update',
        `Lab: ${labName}`,
        `Equipment: ${equipmentName}`,
        `New Status: ${statusLabel}`,
        `Changed by: ${userName}`,
    ].join('\n');
}

// Fires a status-change notification to every recipient that cares about
// status in real time: the lab's group + owner webhooks, and the global
// webhook, always all three, regardless of what triggered the change.
export async function notifyStatusChange(prisma, { lab, equipmentName, newStatus, userName }) {
    const statusLabel = STATUS_LABELS[newStatus] || newStatus;
    const content = statusChangeMessage({ labName: lab.name, equipmentName, statusLabel, userName });

    const globalWebhookUrl = await getGlobalWebhookUrl(prisma);

    await Promise.all([
        sendDiscordMessage(lab.discordGroupWebhookUrl, content),
        sendDiscordMessage(lab.labOwnerDiscordWebhookUrl, content),
        sendDiscordMessage(globalWebhookUrl, content),
    ]);
}

// Maintenance log message, with an optional status line folded in when the
// same submission also changed the equipment's status — one message to the
// lab's channels, not two. The global webhook doesn't get log messages at
// all, but if status changed it still needs to hear about that in real time,
// so it gets a plain status-change ping on the side.
export async function notifyMaintenanceLog(prisma, { lab, equipmentName, logTitle, userName, newStatus, userDefinedDataFields }) {
    const lines = [
        '🛠️ Maintenance Log',
        `Lab: ${lab.name}`,
        `Equipment: ${equipmentName}`,
        `Log: ${logTitle}`,
        `Logged by: ${userName}`,
    ];

    if (newStatus) {
        lines.push(`New Status: ${STATUS_LABELS[newStatus] || newStatus}`);
    }
    lines.push(...formatCustomFieldLines(userDefinedDataFields));

    const content = lines.join('\n');

    await Promise.all([
        sendDiscordMessage(lab.discordGroupWebhookUrl, content),
        sendDiscordMessage(lab.labOwnerDiscordWebhookUrl, content),
    ]);

    if (newStatus) {
        const globalWebhookUrl = await getGlobalWebhookUrl(prisma);
        const statusContent = statusChangeMessage({
            labName: lab.name, equipmentName, statusLabel: STATUS_LABELS[newStatus] || newStatus, userName,
        });
        await sendDiscordMessage(globalWebhookUrl, statusContent);
    }
}

// Same pattern as notifyMaintenanceLog: one combined message for the lab's
// channels, plus a standalone status ping to global if status changed.
export async function notifyIncidentReport(prisma, { lab, equipmentName, incidentTitle, userName, newStatus, userDefinedDataFields }) {
    const lines = [
        '🚨 Incident Report',
        `Lab: ${lab.name}`,
        `Equipment: ${equipmentName}`,
        `Incident: ${incidentTitle}`,
        `Reported by: ${userName}`,
    ];

    if (newStatus) {
        lines.push(`New Status: ${STATUS_LABELS[newStatus] || newStatus}`);
    }
    lines.push(...formatCustomFieldLines(userDefinedDataFields));

    const content = lines.join('\n');

    await Promise.all([
        sendDiscordMessage(lab.discordGroupWebhookUrl, content),
        sendDiscordMessage(lab.labOwnerDiscordWebhookUrl, content),
    ]);

    if (newStatus) {
        const globalWebhookUrl = await getGlobalWebhookUrl(prisma);
        const statusContent = statusChangeMessage({
            labName: lab.name, equipmentName, statusLabel: STATUS_LABELS[newStatus] || newStatus, userName,
        });
        await sendDiscordMessage(globalWebhookUrl, statusContent);
    }
}

function formatDigestDate(date) {
    return `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`;
}

// Once a day: each lab's group webhook gets a full per-machine status list,
// and the global webhook gets one message with a per-lab status-count rollup.
export async function sendDailyDigests(prisma) {
    const labs = await prisma.lab.findMany({
        where: { archiveStatus: 'ACTIVE' },
        include: { equipment: { where: { archiveStatus: 'ACTIVE' } } },
    });

    const date = formatDigestDate(new Date());
    const globalWebhookUrl = await getGlobalWebhookUrl(prisma);
    const rollupLines = [`🌐 Daily Status Rollup — All Labs (${date})`];

    for (const lab of labs) {
        if (lab.discordGroupWebhookUrl) {
            const digestLines = [`📋 Daily Status Report — ${lab.name} (${date})`];
            for (const eq of lab.equipment) {
                digestLines.push(`${eq.name}: ${STATUS_LABELS[eq.operationStatus] || eq.operationStatus}`);
            }
            if (lab.equipment.length === 0) {
                digestLines.push('No equipment registered.');
            }
            await sendDiscordMessage(lab.discordGroupWebhookUrl, digestLines.join('\n'));
        }

        const counts = {};
        for (const eq of lab.equipment) {
            const label = STATUS_LABELS[eq.operationStatus] || eq.operationStatus;
            counts[label] = (counts[label] || 0) + 1;
        }
        const countsText = Object.entries(counts).map(([label, n]) => `${n} ${label}`).join(', ') || 'No equipment registered';
        rollupLines.push(`${lab.name}: ${countsText}`);
    }

    await sendDiscordMessage(globalWebhookUrl, rollupLines.join('\n'));
}
