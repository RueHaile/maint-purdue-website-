import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const prisma = new PrismaClient();

router.post('/', async (req, res) => {
    try {
        const {
            userId,
            equipmentId,
            title,
            userDefinedDataFields,
        } = req.body;

        const id = uuidv4();

        // The incident report must be added to user.incidentReports and equipment.incidentReports in a single transaction
        const result = await prisma.$transaction(async (tx) => {
            const newIncidentReport = await tx.IncidentReport.create({
                data: {
                    id: id,
                    title: title,
                    userDefinedDataFields: userDefinedDataFields,
                    user: {
                        connect: { id: userId }
                    },
                    equipment: {
                        connect: { id: equipmentId }
                    }
                }
            });

            return newIncidentReport;
        });

        return res.status(201).json({
            message: 'Log successfully created and task updated.',
            data: result
        });

    } catch (error) {
        console.error('Error in /addIncidentReport route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;