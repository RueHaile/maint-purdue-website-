import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { escalateIfOverdue } from '../utils/scheduling.js';

const router = Router();
const prisma = new PrismaClient();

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
                    where: { archiveStatus: 'ACTIVE' },
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                },
                configs: {
                    where: { archiveStatus: 'ACTIVE' },
                    select: {
                        id: true,
                        name: true,
                        startDate: true,
                        intervalValue: true,
                        intervalUnit: true,
                        tasks: {
                            where: { status: 'PENDING', archiveStatus: 'ACTIVE' },
                            orderBy: { dueDate: 'asc' },
                            take: 1,
                        },
                    },
                    orderBy: {
                        name: 'asc'
                    }
                },
                incidentReports: {
                    where: { archiveStatus: 'ACTIVE' },
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                    }
                }
            }
        });

        if (!equipment) {
            return res.status(404).json({ error: 'Equipment not found' });
        }

        equipment.operationStatus = await escalateIfOverdue(prisma, equipment.id, equipment.operationStatus);

        return res.status(200).json(equipment);
    } catch (error) {
        console.error('Error fetching equipment details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;