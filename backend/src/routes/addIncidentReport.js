import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', authMiddleware, async (req, res) => {
    try {
        const {
            equipmentId,
            title,
            description,
            severity,
            eStatus,
            userDefinedDataFields,
        } = req.body;
        const userId = req.user.id;

        const id = uuidv4();

        // The incident report must be added to user.incidentReports and equipment.incidentReports in a single transaction
        const result = await prisma.$transaction(async (tx) => {
            const newIncidentReport = await tx.incidentReport.create({
                data: {
                    id: id,
                    title: title,
                    description: description || undefined,
                    severity: severity || undefined,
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
