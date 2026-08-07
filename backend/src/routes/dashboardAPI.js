import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

async function getLabData() {
    const labs = await prisma.lab.findMany({
        select: {
            id: true,
            name: true,
            labOwner: true,
            discordPeerMentorWebhookUrl: true,
            discordMaintenanceWebhookUrl: true,
            equipment: true
        },
    });
    return labs.map(lab => ({
        id: lab.id,
        name: lab.name,
        labOwner: lab.labOwner,
        // Never send the raw webhook URLs to the client (this endpoint is
        // unauthenticated) — just whether one is configured.
        hasDiscordWebhook: Boolean(lab.discordPeerMentorWebhookUrl || lab.discordMaintenanceWebhookUrl),
        equipment: lab.equipment
    }));
}

async function getEquipmentData() {
    const equipment = await prisma.equipment.findMany({
        select: {
            id: true,
            name: true,
            operationStatus: true,
        },
    });

    return equipment.map(item => ({
        id: item.id,
        name: item.equipmentName,
        status: item.operationStatus
    }));
}

router.get('/', async (req, res) => {
    try {
        const [labData, equipmentList] = await Promise.all([
            getLabData(),
            getEquipmentData()
        ]);

        return res.status(200).json({
            labs: labData,
            equipment: equipmentList
        });
    } catch (error) {
        console.error('Error in /api route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Builds calendar events from existing models, no schema changes.
// Note: there's no StatusHistory-equivalent model on this branch.
router.get('/dashboard/calendar', async (req, res) => {
    try {
        const now = new Date();
        const start = req.query.start
            ? new Date(req.query.start)
            : new Date(now.getFullYear(), now.getMonth(), 1);
        const end = req.query.end
            ? new Date(req.query.end)
            : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        const labId = req.query.labId || undefined;

        const [logs, incidents, dueTasks] = await Promise.all([
            prisma.maintenanceLog.findMany({
                where: { createdAt: { gte: start, lte: end }, equipment: { labId } },
                include: { equipment: { select: { id: true, name: true, labId: true } } },
            }),
            prisma.incidentReport.findMany({
                where: { createdAt: { gte: start, lte: end }, equipment: { labId } },
                include: { equipment: { select: { id: true, name: true, labId: true } } },
            }),
            prisma.scheduledTask.findMany({
                where: { dueDate: { gte: start, lte: end }, config: { equipment: { labId } } },
                include: { config: { include: { equipment: { select: { id: true, name: true, labId: true } } } } },
            }),
        ]);

        const events = [
            ...logs.map((log) => ({
                type: 'MAINTENANCE_COMPLETED',
                date: log.createdAt,
                equipmentId: log.equipment.id,
                equipmentName: log.equipment.name,
                taskName: log.title,
            })),
            ...incidents.map((incident) => ({
                type: 'ISSUE_REPORTED',
                date: incident.createdAt,
                equipmentId: incident.equipment.id,
                equipmentName: incident.equipment.name,
                taskName: incident.title,
            })),
            ...dueTasks.map((task) => ({
                type: task.dueDate < now ? 'MAINTENANCE_OVERDUE' : 'MAINTENANCE_DUE',
                date: task.dueDate,
                equipmentId: task.config.equipment.id,
                equipmentName: task.config.equipment.name,
                taskName: task.taskName,
            })),
        ].sort((a, b) => new Date(a.date) - new Date(b.date));

        return res.status(200).json({ events });
    } catch (error) {
        console.error('Error in /api/dashboard/calendar route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;