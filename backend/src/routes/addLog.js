import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { computeNextDueDate, configHasSchedule } from '../utils/scheduling.js';
import { notifyMaintenanceLog } from '../utils/discordNotifier.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const {
            logName,
            description,
            equipmentId,
            configId,
            scheduledTaskId,
            scheduledTaskStatus,
            eStatus,
            userDefinedDataFields,
        } = req.body;
        const userId = req.user.id;

        const id = uuidv4();
        const now = new Date();

        const equipmentBefore = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            include: { lab: true },
        });

        // The log must be added to user.logs and equipment.logs in a single transaction
        const result = await prisma.$transaction(async (tx) => {
            const newLog = await tx.maintenanceLog.create({
                data: {
                    id: id,
                    title: logName,
                    description: description || undefined,
                    userDefinedDataFields: userDefinedDataFields,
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
                    }),
                    ...(scheduledTaskId && {
                        scheduledTask: {
                            connect: { id: scheduledTaskId }
                        }
                    })
                }
            });

            if (eStatus) {
                await tx.equipment.update({
                    where: { id: equipmentId },
                    data: { operationStatus: eStatus },
                });
            }

            // Resolve which ScheduledTask this log is completing: either the one
            // explicitly picked in the form, or (if the user didn't bother with
            // that optional dropdown) whichever task is currently PENDING for
            // the selected config.
            let taskToComplete = null;
            if (scheduledTaskId) {
                taskToComplete = await tx.scheduledTask.findUnique({ where: { id: scheduledTaskId } });
            } else if (configId) {
                taskToComplete = await tx.scheduledTask.findFirst({
                    where: { configId, status: 'PENDING', archiveStatus: 'ACTIVE' },
                    orderBy: { dueDate: 'asc' },
                });
            }

            if (taskToComplete) {
                const newStatus = scheduledTaskId ? (scheduledTaskStatus || 'COMPLETED') : 'COMPLETED';

                await tx.scheduledTask.update({
                    where: { id: taskToComplete.id },
                    data: {
                        status: newStatus,
                        statusUpdatedAt: now,
                    },
                });

                // Roll the schedule forward from the moment this cycle actually
                // completed — not from the original due date — so a late
                // completion doesn't compress the next interval.
                if (newStatus === 'COMPLETED') {
                    const config = await tx.configuration.findUnique({ where: { id: taskToComplete.configId } });
                    if (config && configHasSchedule(config)) {
                        await tx.scheduledTask.create({
                            data: {
                                taskName: taskToComplete.taskName,
                                dueDate: computeNextDueDate(now, config.intervalValue, config.intervalUnit),
                                configId: config.id,
                            },
                        });
                    }
                }
            }

            return newLog;
        });

        if (equipmentBefore?.lab) {
            const statusChanged = Boolean(eStatus) && eStatus !== equipmentBefore.operationStatus;
            notifyMaintenanceLog(prisma, {
                lab: equipmentBefore.lab,
                equipmentName: equipmentBefore.name,
                logTitle: logName,
                userName: req.user.fullName || req.user.email,
                newStatus: statusChanged ? eStatus : undefined,
                userDefinedDataFields,
            }).catch((err) => console.error('Discord maintenance log notification failed:', err));
        }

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
