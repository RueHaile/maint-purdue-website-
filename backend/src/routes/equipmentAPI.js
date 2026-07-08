import { Router } from 'express';
import { prisma } from '../config/db.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { getStatusColor } from '../utils/statusColor.js';

const router = Router();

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
                maintenanceLogs: {
                    select: {
                        id: true,
                        workPerformed: true,
                        performedBy: true,
                        maintenanceDate: true,
                        notes: true,
                        partsUsed: true,
                        createdAt: true,
                        config: { select: { id: true, configName: true } },
                    },
                    orderBy: {
                        maintenanceDate: 'desc'
                    }
                },
                maintenanceConfigs: {
                    select: {
                        id: true,
                        configName: true,
                        intervalValue: true,
                        intervalUnit: true,
                        startDate: true,
                        lastMaintenanceDate: true,
                        nextMaintenanceDue: true,
                        // scheduledTasks: true
                    },
                    orderBy: {
                        createdAt: 'asc'
                    }
                },
                issueReports: {
                    where: { status: 'OPEN' },
                    orderBy: { reportedDate: 'desc' }
                },
                statusHistories: {
                    orderBy: { createdAt: 'desc' },
                    take: 10
                }
            }
        });

        if (!equipment) {
            return res.status(404).json({ error: 'Equipment not found' });
        }

        return res.status(200).json({ ...equipment, color: getStatusColor(equipment.operationStatus) });
    } catch (error) {
        console.error('Error fetching equipment details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;