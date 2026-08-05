import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { notifyIncidentReport } from '../utils/discordNotifier.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, async (req, res) => {
    try {
        const {
            equipmentId,
            title,
            description,
            eStatus,
            userDefinedDataFields,
        } = req.body;
        const userId = req.user.id;

        const id = uuidv4();

        const equipmentBefore = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            include: { lab: true },
        });

        // The incident report must be added to user.incidentReports and equipment.incidentReports in a single transaction
        const result = await prisma.$transaction(async (tx) => {
            const newIncidentReport = await tx.incidentReport.create({
                data: {
                    id: id,
                    title: title,
                    description: description || undefined,
                    userDefinedDataFields: userDefinedDataFields,
                    user: {
                        connect: { id: userId }
                    },
                    equipment: {
                        connect: { id: equipmentId }
                    }
                }
            });

            // Only staff (not students) can change equipment status from the
            // incident-report form — mirrors the restriction already enforced
            // in the frontend UI.
            if (eStatus && req.user.role !== 'STUDENT') {
                await tx.equipment.update({
                    where: { id: equipmentId },
                    data: { operationStatus: eStatus },
                });
            }

            return newIncidentReport;
        });

        if (equipmentBefore?.lab) {
            const statusChanged = Boolean(eStatus) && req.user.role !== 'STUDENT' && eStatus !== equipmentBefore.operationStatus;
            notifyIncidentReport(prisma, {
                lab: equipmentBefore.lab,
                equipmentName: equipmentBefore.name,
                incidentTitle: title,
                userName: req.user.fullName || req.user.email,
                newStatus: statusChanged ? eStatus : undefined,
                userDefinedDataFields,
            }).catch((err) => console.error('Discord incident notification failed:', err));
        }

        return res.status(201).json({
            message: 'Incident report successfully created.',
            data: result
        });

    } catch (error) {
        console.error('Error in /addIncidentReport route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
