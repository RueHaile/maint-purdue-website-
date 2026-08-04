import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

// Incident list for maintainers/admins — every report across all labs,
// most recent first.
router.get('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const incidentReports = await prisma.incidentReport.findMany({
            where: { archiveStatus: 'ACTIVE' },
            select: {
                id: true,
                title: true,
                createdAt: true,
                equipment: { select: { id: true, name: true, labId: true, lab: { select: { name: true } } } },
                user: { select: { id: true, email: true, fullName: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        return res.status(200).json(incidentReports);
    } catch (error) {
        console.error('Error fetching incident report queue:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.get('/:incidentId', async (req, res) => {
    try {
        const { incidentId } = req.params;

        const incidentReport = await prisma.incidentReport.findUnique({
            where: { id: incidentId },
            select: {
                id: true,
                title: true,
                description: true,
                userDefinedDataFields: true,
                createdAt: true,
                updatedAt: true,
                user: { select: { id: true, email: true, fullName: true } },
                equipment: { select: { id: true, name: true, labId: true } },
            },
        });

        if (!incidentReport) {
            return res.status(404).json({ error: 'Incident report not found' });
        }

        return res.status(200).json(incidentReport);
    } catch (error) {
        console.error('Error fetching incident report details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.patch('/:incidentId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { incidentId } = req.params;
        const { title, description, userDefinedDataFields } = req.body;

        const incidentReport = await prisma.incidentReport.update({
            where: { id: incidentId },
            data: {
                ...(title !== undefined && { title }),
                ...(description !== undefined && { description }),
                ...(userDefinedDataFields !== undefined && { userDefinedDataFields }),
            },
        });

        return res.status(200).json({ incidentReport });
    } catch (error) {
        console.error('Error updating incident report:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.delete('/:incidentId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { incidentId } = req.params;

        await prisma.incidentReport.update({
            where: { id: incidentId },
            data: { archiveStatus: 'ARCHIVED' },
        });

        return res.status(200).json({ status: 'success' });
    } catch (error) {
        console.error('Error deleting incident report:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
