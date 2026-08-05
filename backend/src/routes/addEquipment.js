import { Router } from 'express';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import { computeNextDueDate, parseLocalDate } from '../utils/scheduling.js';

const router = Router();
const prisma = new PrismaClient();

router.use(express.json());

router.post('/', authMiddleware, requireRole('ADMIN'), async (req, res) => {
    try {

        const { equipmentName, labId, userDefinedDataFields, configs } = req.body;

        // Maintenance configurations optionally supplied alongside equipment
        // creation, mirroring how a lab can be created with nested equipment.
        const userConfigs = (configs || []).map((config) => {
            const hasSchedule = Boolean(config.startDate && config.intervalValue && config.intervalUnit);
            const parsedStartDate = hasSchedule ? parseLocalDate(config.startDate) : undefined;
            return {
                name: config.name,
                userDefinedDataFields: config.userDefinedDataFields || {},
                ...(hasSchedule && {
                    startDate: parsedStartDate,
                    intervalValue: Number(config.intervalValue),
                    intervalUnit: config.intervalUnit,
                    tasks: {
                        create: {
                            taskName: config.name,
                            dueDate: computeNextDueDate(parsedStartDate, Number(config.intervalValue), config.intervalUnit),
                        }
                    }
                }),
            };
        });

        const labUpdate = await prisma.Lab.update({
            where: {
                id: labId
            },
            data: {
                equipment: {

                    create: {
                        name: equipmentName,
                        userDefinedDataFields: userDefinedDataFields,
                        configs: {
                            create: [
                                {
                                    name: "other",
                                    userDefinedDataFields: {
                                        description: "Task that do not fit other defined configurations."
                                    },
                                },
                                ...userConfigs,
                            ]
                        }
                    }

                }
            }
        });

        return res.status(200).json({
            a: "success"
        });

    } catch (error) {
        console.error('Error in /addEquipment route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;