import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

// Both export endpoints scope to a lab and, optionally, a single piece of
// equipment within that lab — mirrors the filters exposed in the Export tab.
const buildEquipmentWhere = (labId, equipmentId) => ({
    archiveStatus: 'ACTIVE',
    ...(equipmentId ? { id: equipmentId } : (labId ? { labId } : {})),
});

router.get('/logs', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { labId, equipmentId } = req.query;

        const logs = await prisma.maintenanceLog.findMany({
            where: {
                archiveStatus: 'ACTIVE',
                equipment: buildEquipmentWhere(labId, equipmentId),
            },
            select: {
                title: true,
                description: true,
                timeSpentMinutes: true,
                partsUsed: true,
                cost: true,
                userDefinedDataFields: true,
                createdAt: true,
                user: { select: { email: true, fullName: true } },
                equipment: { select: { name: true, lab: { select: { name: true } } } },
                configuration: { select: { name: true } },
                scheduledTask: { select: { taskName: true, status: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        return res.status(200).json(logs);
    } catch (error) {
        console.error('Error exporting maintenance logs:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.get('/incidents', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { labId, equipmentId } = req.query;

        const incidents = await prisma.incidentReport.findMany({
            where: {
                archiveStatus: 'ACTIVE',
                equipment: buildEquipmentWhere(labId, equipmentId),
            },
            select: {
                title: true,
                description: true,
                severity: true,
                status: true,
                resolutionNotes: true,
                resolvedAt: true,
                userDefinedDataFields: true,
                createdAt: true,
                user: { select: { email: true, fullName: true } },
                equipment: { select: { name: true, lab: { select: { name: true } } } },
                resolvedBy: { select: { email: true, fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        return res.status(200).json(incidents);
    } catch (error) {
        console.error('Error exporting incident reports:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
