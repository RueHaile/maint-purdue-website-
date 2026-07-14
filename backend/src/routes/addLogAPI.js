import { Router } from 'express';
import { OperationStatus, PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/:equipmentId', async (req, res) => {
    try {
        const { equipmentId } = req.params;

        const equipment = await prisma.Equipment.findUnique({
            where: { id: equipmentId },
            include: {
                maintenanceConfigs: {
                    include: {
                        scheduledTasks: true,
                    }
                },
                maintenanceLogs: true,
                lab: {
                    include: {
                        equipment: true
                    }
                }
            },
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