import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/:logId', async (req, res) => {
    try {
        const { logId } = req.params;

        const log = await prisma.maintenanceLog.findUnique({
            where: { id: logId },
            select: {
                id: true,
                title: true,
                description: true,
                timeSpentMinutes: true,
                partsUsed: true,
                cost: true,
                userDefinedDataFields: true,
                createdAt: true,
                user: { select: { id: true, email: true, fullName: true } },
                equipment: { select: { id: true, name: true, labId: true } },
                scheduledTask: { select: { id: true, taskName: true, dueDate: true, status: true } },
                configuration: { select: { id: true, name: true } },
            },
        });

        if (!log) {
            return res.status(404).json({ error: 'Log not found' });
        }

        return res.status(200).json(log);
    } catch (error) {
        console.error('Error fetching log details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Maintenance logs are an append-only audit trail — corrections happen by
// adding a new log, not by editing history. There is deliberately no PATCH
// route here; archiving (below) only hides a log, it never rewrites content.
router.delete('/:logId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { logId } = req.params;

        await prisma.maintenanceLog.update({
            where: { id: logId },
            data: { archiveStatus: 'ARCHIVED' },
        });

        return res.status(200).json({ status: 'success' });
    } catch (error) {
        console.error('Error deleting log:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
