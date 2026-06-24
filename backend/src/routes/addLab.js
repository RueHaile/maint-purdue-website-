import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
    try {



    } catch (error) {
        console.error('Error in /api/addLab route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;