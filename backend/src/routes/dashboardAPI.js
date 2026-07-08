import { Router } from 'express';
import { prisma } from '../config/db.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';
import {
    getDashboardSummary,
    getDashboardCalendar,
    getDashboardIssues,
    exportDashboardExcel,
} from '../controllers/dashboardController.js';

const router = Router();

router.use(authMiddleware);

router.get('/dashboard/summary', getDashboardSummary);
router.get('/dashboard/calendar', getDashboardCalendar);
router.get('/dashboard/issues', getDashboardIssues);
router.get('/dashboard/export.xlsx', requireRole('ADMIN'), exportDashboardExcel);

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