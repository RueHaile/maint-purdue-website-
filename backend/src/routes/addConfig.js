import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {


        const { configName, equipmentId, maintenanceInterval, userDefinedDataFields } = req.body;

        const equipmentUpdate = await prisma.Equipment.update({
            where: {
                id: equipmentId
            },
            data: {
                configs: {
                    create: {
                        name: configName,
                        userDefinedDataFields: userDefinedDataFields,
                    }

                }
            }
        });

        return res.status(200).json({
            a: "success"
        });

    } catch (error) {
        console.error('Error in /addEquipment route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;