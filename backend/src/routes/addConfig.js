import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { computeNextDueDate, parseLocalDate } from '../utils/scheduling.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {

        const { configName, description, notifyLabOnDue, equipmentId, startDate, intervalValue, intervalUnit, userDefinedDataFields } = req.body;

        // A recurring schedule is optional — a config can be added without one.
        const hasSchedule = Boolean(startDate && intervalValue && intervalUnit);
        const parsedStartDate = hasSchedule ? parseLocalDate(startDate) : undefined;

        await prisma.equipment.update({
            where: {
                id: equipmentId
            },
            data: {
                configs: {
                    create: {
                        name: configName,
                        description: description || undefined,
                        notifyLabOnDue: Boolean(notifyLabOnDue),
                        userDefinedDataFields: userDefinedDataFields,
                        ...(hasSchedule && {
                            startDate: parsedStartDate,
                            intervalValue: Number(intervalValue),
                            intervalUnit,
                            tasks: {
                                create: {
                                    taskName: configName,
                                    dueDate: computeNextDueDate(parsedStartDate, Number(intervalValue), intervalUnit),
                                }
                            }
                        }),
                    }

                }
            }
        });

        return res.status(200).json({
            a: "success"
        });

    } catch (error) {
        console.error('Error in /addConfig route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;