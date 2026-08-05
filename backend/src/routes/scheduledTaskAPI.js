import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { parseLocalDate } from '../utils/scheduling.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'));

router.patch('/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { taskName, dueDate, status } = req.body;

        const task = await prisma.scheduledTask.update({
            where: { id: taskId },
            data: {
                ...(taskName !== undefined && { taskName }),
                ...(dueDate !== undefined && { dueDate: parseLocalDate(dueDate) }),
                ...(status !== undefined && { status, statusUpdatedAt: new Date() }),
            },
        });

        return res.status(200).json({ task });
    } catch (error) {
        console.error('Error updating scheduled task:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.delete('/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;

        await prisma.scheduledTask.update({
            where: { id: taskId },
            data: { archiveStatus: 'ARCHIVED' },
        });

        return res.status(200).json({ status: 'success' });
    } catch (error) {
        console.error('Error deleting scheduled task:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
