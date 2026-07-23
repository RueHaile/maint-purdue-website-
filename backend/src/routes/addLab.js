import { Router } from 'express';
import { prisma } from '../config/db.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

// router.use(authMiddleware);
// router.use(requireRole("ADMIN"));

router.post('/', async (req, res) => {
    try {
        const { labName, userDefinedDataFields } = req.body;

        const lab = await prisma.lab.create({
            data: {
                name: labName,
                userDefinedDataFields: userDefinedDataFields
            }
        });

        return res.status(201).json(lab);
    } catch (error) {
        console.error('Error in /api/labs route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
