import { Router } from 'express';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import cors from 'cors';

const router = Router();
const prisma = new PrismaClient();

router.use(express.json());

router.post('/', async (req, res) => {
    try {

        const { equipmentName, labId, userDefinedDataFields } = req.body;

        const labUpdate = await prisma.Lab.update({
            where: {
                id: labId
            },
            data: {
                equipment: {

                    create: {
                        equipmentName: equipmentName,
                        userDefinedDataFields: userDefinedDataFields,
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