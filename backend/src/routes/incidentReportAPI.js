import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

const SEVERITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };
const STATUS_RANK = { OPEN: 0, IN_PROGRESS: 1, RESOLVED: 2 };

// Incident queue for maintainers/admins — every open/in-progress/resolved
// report across all labs, sorted so the most urgent, least-handled incidents
// surface first.
router.get('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { status } = req.query;

        const incidentReports = await prisma.incidentReport.findMany({
            where: {
                archiveStatus: 'ACTIVE',
                ...(status && { status }),
            },
            select: {
                id: true,
                title: true,
                severity: true,
                status: true,
                createdAt: true,
                equipment: { select: { id: true, name: true, labId: true, lab: { select: { name: true } } } },
                user: { select: { id: true, email: true, fullName: true } },
            },
        });

        incidentReports.sort((a, b) => {
            const statusDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
            if (statusDiff !== 0) return statusDiff;
            const severityDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
            if (severityDiff !== 0) return severityDiff;
            return new Date(b.createdAt) - new Date(a.createdAt);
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
                severity: true,
                status: true,
                resolutionNotes: true,
                resolvedAt: true,
                userDefinedDataFields: true,
                createdAt: true,
                updatedAt: true,
                user: { select: { id: true, email: true, fullName: true } },
                equipment: { select: { id: true, name: true, labId: true } },
                resolvedBy: { select: { id: true, email: true, fullName: true } },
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
        const { title, description, severity, status, resolutionNotes, userDefinedDataFields } = req.body;

        const data = {
            ...(title !== undefined && { title }),
            ...(description !== undefined && { description }),
            ...(severity !== undefined && { severity }),
            ...(resolutionNotes !== undefined && { resolutionNotes }),
            ...(userDefinedDataFields !== undefined && { userDefinedDataFields }),
        };

        if (status !== undefined) {
            data.status = status;
            if (status === 'RESOLVED') {
                data.resolvedAt = new Date();
                data.resolvedById = req.user.id;
            } else {
                data.resolvedAt = null;
                data.resolvedById = null;
            }
        }

        const incidentReport = await prisma.incidentReport.update({
            where: { id: incidentId },
            data,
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
