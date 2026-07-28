import { Router } from 'express';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import cors from 'cors';

const router = Router();
const prisma = new PrismaClient();

router.use(express.json());

router.post('/', async (req, res) => {
    try {

        const { labName, userDefinedDataFields, equipment } = req.body;

        await prisma.lab.create({
            data: {
                name: labName,
                userDefinedDataFields: userDefinedDataFields,
                equipment: {
                    create: equipment || []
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