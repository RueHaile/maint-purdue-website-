import { Router } from 'express';
import { OperationStatus, PrismaClient } from '@prisma/client';
import { escalateIfOverdue } from '../utils/scheduling.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { notifyStatusChange } from '../utils/discordNotifier.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/:equipmentId', authMiddleware, async (req, res) => {
    try {
        const { equipmentId } = req.params;
        const isStudent = req.user.role === 'STUDENT';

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

        // Students get equipment + lab detail only — maintenance history and
        // incident reports are staff-only, both here and in the UI.
        if (isStudent) {
            delete equipment.configs;
            delete equipment.logs;
            delete equipment.incidentReports;
        }

        return res.status(200).json(equipment);
    } catch (error) {
        console.error('Error fetching equipment details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.patch('/:equipmentId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { equipmentId } = req.params;
        const { operationStatus, name, userDefinedDataFields } = req.body;

        if (operationStatus !== undefined && !Object.values(OperationStatus).includes(operationStatus)) {
            return res.status(400).json({ error: 'Invalid operation status' });
        }

        const before = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            select: { operationStatus: true },
        });

        const equipment = await prisma.equipment.update({
            where: { id: equipmentId },
            data: {
                ...(operationStatus !== undefined && { operationStatus }),
                ...(name !== undefined && { name }),
                ...(userDefinedDataFields !== undefined && { userDefinedDataFields }),
            },
            include: { lab: true },
        });

        if (operationStatus !== undefined && operationStatus !== before?.operationStatus) {
            notifyStatusChange(prisma, {
                lab: equipment.lab,
                equipmentName: equipment.name,
                newStatus: equipment.operationStatus,
                userName: req.user.fullName || req.user.email,
            }).catch((err) => console.error('Discord status notification failed:', err));
        }

        return res.status(200).json({ equipment });
    } catch (error) {
        console.error('Error updating equipment status:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;