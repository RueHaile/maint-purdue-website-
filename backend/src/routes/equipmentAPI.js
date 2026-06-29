import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

router.get('/:equipmentId', async (req, res) => {
    try {
        const { equipmentId } = req.params;

        const equipment = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            include: {
                lab: {
                    select: {
                        id: true,
                        name: true,
                        building: true,
                        campus: true,
                    }
                },
                // Maps perfectly to your maintenanceLogs MaintenanceLog[] array
                maintenanceLogs: {
                    select: {
                        id: true,
                        description: true,
                        createdAt: true,
                    },
                    orderBy: {
                        createdAt: 'desc' // Newest logs at the top
                    }
                },
                maintenanceConfigs: {
                    select: {
                        id: true,
                        maintenanceTask: true,
                        maintenanceInterval: true,
                        notes: true,
                        scheduledTask: true
                    },
                    orderBy: {
                        maintenanceInterval: 'desc'
                    }
                }
            }
        });

        if (!equipment) {
            return res.status(404).json({ error: 'Equipment not found' });
        }

        return res.status(200).json(equipment);
    } catch (error) {
        console.error('Error fetching equipment details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;