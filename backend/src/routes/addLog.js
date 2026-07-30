import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const {
            logName,
            equipmentId,
            configId,
            scheduledTaskId,
            scheduledTaskStatus,
            userDefinedDataFields,
        } = req.body;
        const userId = req.user.id;

        const id = uuidv4();

        // The log must be added to user.logs and equipment.logs in a single transaction
        const result = await prisma.$transaction(async (tx) => {
            const newLog = await tx.maintenanceLog.create({
                data: {
                    id: id,
                    title: logName,
                    userDefinedDataFields: userDefinedDataFields,
                    scheduledTaskId: scheduledTaskId,
                    user: {
                        connect: { id: userId }
                    },
                    equipment: {
                        connect: { id: equipmentId }
                    },
                    ...(configId && {
                        configuration: {
                            connect: { id: configId }
                        }
                    })
                }
            });

            if (scheduledTaskId) {
                await tx.ScheduledTask.update({
                    where: {
                        id: scheduledTaskId
                    },
                    data: {
                        completionStatus: scheduledTaskStatus,
                    }
                });
            }

            return newLog;
        });

        return res.status(201).json({
            message: 'Log successfully created and task updated.',
            data: result
        });

    } catch (error) {
        console.error('Error in /addLog route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;