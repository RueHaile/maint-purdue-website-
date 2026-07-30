import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

// Only admins may browse the user directory or inspect another user's maintenance history.
router.use(authMiddleware, requireRole('ADMIN'));

router.get('/', async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                email: true,
                role: true,
                createdAt: true,
                archiveStatus: true,
                _count: { select: { logs: true } },
            },
            orderBy: { email: 'asc' },
        });

        return res.status(200).json({ users });
    } catch (error) {
        console.error('Error in /api/users route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.get('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                role: true,
                createdAt: true,
                archiveStatus: true,
                logs: {
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                        equipment: { select: { id: true, name: true } },
                    },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        return res.status(200).json({ user });
    } catch (error) {
        console.error('Error in /api/users/:userId route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
