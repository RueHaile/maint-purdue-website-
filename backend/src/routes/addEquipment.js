import { Router } from 'express';
import { prisma } from '../config/db.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

// router.use(authMiddleware);
// router.use(requireRole("ADMIN"));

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
                        name: equipmentName,
                        userDefinedDataFields: userDefinedDataFields,
                        configs: {
                            create: {
                                name: "other",
                                userDefinedDataFields: {
                                    description: "Task that do not fit other defined configurations."
                                },
                            }
                        }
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
