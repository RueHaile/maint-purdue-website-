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

        const {
            labName, labOwner, labOwnerDiscordUserId,
            discordPeerMentorWebhookUrl, discordMaintenanceWebhookUrl, userDefinedDataFields, equipment,
        } = req.body;

        // Each nested equipment item may optionally carry its own maintenance
        // configurations, created together with the lab in one request.
        const equipmentToCreate = (equipment || []).map((eq) => {
            const configs = (eq.configs || []).map((config) => {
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

            return {
                name: eq.name,
                userDefinedDataFields: eq.userDefinedDataFields,
                ...(configs.length > 0 && {
                    configs: { create: configs }
                }),
            };
        });

        await prisma.lab.create({
            data: {
                name: labName,
                labOwner: labOwner || undefined,
                labOwnerDiscordUserId: labOwnerDiscordUserId || undefined,
                discordPeerMentorWebhookUrl: discordPeerMentorWebhookUrl || undefined,
                discordMaintenanceWebhookUrl: discordMaintenanceWebhookUrl || undefined,
                userDefinedDataFields: userDefinedDataFields,
                equipment: {
                    create: equipmentToCreate
                }
            }
        });

        return res.status(201).json({ status: 'success' });

    } catch (error) {
        console.error('Error in /api/addLab route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;