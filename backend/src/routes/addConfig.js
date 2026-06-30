import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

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
                        configName: configName,
                        maintenanceIntervalHours: Number(maintenanceInterval),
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