import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

async function getLabData() {
    const labs = await prisma.lab.findMany({
        select: {
            id: true,
            name: true,
            equipment: true
        },
    });
    return labs.map(lab => ({
        id: lab.id,
        name: lab.name,
        equipment: lab.equipment
    }));
}

async function getEquipmentData() {
    const equipment = await prisma.equipment.findMany({
        select: {
            id: true,
            equipmentName: true,
            operationStatus: true,
        },
    });

    return equipment.map(item => ({
        id: item.id,
        name: item.equipmentName,
        status: item.operationStatus
    }));
}

router.get('/', async (req, res) => {
    try {
        const [labData, equipmentList] = await Promise.all([
            getLabData(),
            getEquipmentData()
        ]);

        return res.status(200).json({
            labs: labData,
            equipment: equipmentList
        });
    } catch (error) {
        console.error('Error in /api route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;