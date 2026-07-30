import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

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
                userDefinedDataFields: true,
                equipment: true
            },
            // include: {
            //     equipment: true
            // }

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

export default router;