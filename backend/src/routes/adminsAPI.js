import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();
const prisma = new PrismaClient();

// Any authenticated user can see who the admins are, so a STUDENT can pick
// one when applying to become a peer mentor.
router.get('/', authMiddleware, async (req, res) => {
    try {
        const admins = await prisma.user.findMany({
            where: { role: 'ADMIN' },
            select: { id: true, email: true, fullName: true },
            orderBy: { email: 'asc' },
        });

        return res.status(200).json({ admins });
    } catch (error) {
        console.error('Error in /api/admins route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
