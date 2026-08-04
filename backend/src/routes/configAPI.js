import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/:configId', async (req, res) => {
    try {
        const { configId } = req.params;

        const config = await prisma.configuration.findUnique({
            where: { id: configId },
            select: {
                id: true,
                name: true,
                description: true,
                category: true,
                active: true,
                notifyLabOnDue: true,
                userDefinedDataFields: true,
                startDate: true,
                intervalValue: true,
                intervalUnit: true,
                equipment: true,
                tasks: {
                    where: { archiveStatus: 'ACTIVE' },
                    orderBy: { dueDate: 'asc' },
                },
            },
        });

        if (!config) {
            return res.status(404).json({ error: 'Config not found' });
        }

        return res.status(200).json(config);
    } catch (error) {
        console.error('Error fetching config details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.patch('/:configId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { configId } = req.params;
        const { name, description, category, active, notifyLabOnDue, startDate, intervalValue, intervalUnit, userDefinedDataFields } = req.body;

        const config = await prisma.configuration.update({
            where: { id: configId },
            data: {
                ...(name !== undefined && { name }),
                ...(description !== undefined && { description }),
                ...(category !== undefined && { category }),
                ...(active !== undefined && { active: Boolean(active) }),
                ...(notifyLabOnDue !== undefined && { notifyLabOnDue: Boolean(notifyLabOnDue) }),
                ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
                ...(intervalValue !== undefined && { intervalValue: intervalValue === null ? null : Number(intervalValue) }),
                ...(intervalUnit !== undefined && { intervalUnit }),
                ...(userDefinedDataFields !== undefined && { userDefinedDataFields }),
            },
        });

        return res.status(200).json({ config });
    } catch (error) {
        console.error('Error updating config:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.delete('/:configId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { configId } = req.params;

        await prisma.configuration.update({
            where: { id: configId },
            data: { archiveStatus: 'ARCHIVED' },
        });

        return res.status(200).json({ status: 'success' });
    } catch (error) {
        console.error('Error deleting config:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
