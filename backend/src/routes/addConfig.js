import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {

        const { configName, description, category, notifyLabOnDue, equipmentId, startDate, intervalValue, intervalUnit, userDefinedDataFields } = req.body;

        // A recurring schedule is optional — a config can be added without one.
        const hasSchedule = Boolean(startDate && intervalValue && intervalUnit);

        await prisma.equipment.update({
            where: {
                id: equipmentId
            },
            data: {
                configs: {
                    create: {
                        name: configName,
                        description: description || undefined,
                        category: category || undefined,
                        notifyLabOnDue: Boolean(notifyLabOnDue),
                        userDefinedDataFields: userDefinedDataFields,
                        ...(hasSchedule && {
                            startDate: new Date(startDate),
                            intervalValue: Number(intervalValue),
                            intervalUnit,
                            tasks: {
                                create: {
                                    taskName: configName,
                                    dueDate: new Date(startDate),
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