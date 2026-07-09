import { Router } from 'express';
import { prisma } from '../config/db.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.use(authMiddleware);
router.use(requireRole("ADMIN"));

router.post('/', async (req, res) => {
    try {
        const { equipmentName, labId, userDefinedDataFields } = req.body;

        const lab = await prisma.lab.update({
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

        return res.status(201).json({
            a: "success"
        });

    } catch (error) {
        console.error('Error in /addEquipment route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
