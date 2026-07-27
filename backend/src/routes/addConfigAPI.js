import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

router.get('/:equipmentId', async (req, res) => {
    try {
        const { equipmentId } = req.params;

        const equipment = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            include: {
                lab: {
                    select: {
                        id: true,
                        name: true,
                        userDefinedDataFields: true,
                    }
                },
                logs: {
                    select: {
                        id: true,
                        title: true,
                        createdAt: true,
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                },
                configs: {
                    select: {
                        id: true,
                        name: true,
                    },
                    orderBy: {
                        name: 'desc'
                    }
                }
            }
        });

        if (!equipment) {
            return res.status(404).json({ error: 'Equipment not found' });
        }

        return res.status(200).json(equipment);
    } catch (error) {
        console.error('Error fetching equipment details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.post('/', async (req, res) => {
    try {


        const { configName, equipmentId, maintenanceInterval, userDefinedDataFields } = req.body;

        const equipmentUpdate = await prisma.Equipment.update({
            where: {
                id: equipmentId
            },
            data: {
                maintenanceConfigs: {

                    create: {
                        name: configName,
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