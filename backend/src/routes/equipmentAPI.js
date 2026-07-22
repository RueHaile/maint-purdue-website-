import { Router } from 'express';
import { prisma } from '../config/db.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { getStatusColor } from '../utils/statusColor.js';

const router = Router();

// router.use(authMiddleware);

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
                        userDefinedDataFields: true,
                    }
                },
                logs: {
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                        configuration: { select: { id: true, name: true } },
                        archiveStatus: true
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                },
                configs: {
                    select: {
                        id: true,
                        name: true,
                        createdAt: true,
                        tasks: true
                    },
                    orderBy: {
                        createdAt: 'asc'
                    }
                },
                incidentReports: {
                    select: {
                        id: true,
                        title: true,
                        archiveStatus: true,
                        createdAt: true,
                    },
                    orderBy: { createdAt: 'desc' }
                },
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
