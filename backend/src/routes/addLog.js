import { Router } from 'express';
import { OperationStatus, PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const prisma = new PrismaClient();

router.post('/', async (req, res) => {
    try {
        // let containsST = false
        // try {
        //     const { logName, equipmentId, configId, scheduledTaskId, scheduledTaskStatus, eStatus, userDefinedDataFields } = req.body;
        //     containsST = true
        // }
        // if(containsST){

        // }
        const { logName, equipmentId, configId, scheduledTaskId, scheduledTaskStatus, eStatus, userDefinedDataFields } = req.body;

        const id = uuidv4();

        const equipmentUpdate = await prisma.Equipment.update({
            where: {
                id: equipmentId
            },
            data: {
                operationStatus: eStatus,
                maintenanceLogs: {
                    create: {
                        id: id,
                        logName: logName,
                        userDefinedDataFields: userDefinedDataFields,
                        configId: configId,
                        scheduledTaskId: scheduledTaskId
                    }
                }
            }
        });
        if (scheduledTaskId) {
            const scheduledTaskUpdate = await prisma.ScheduledTask.update({
                where: {
                    id: scheduledTaskId
                },
                data: {
                    maintenanceLogId: id,
                    completionStatus: scheduledTaskStatus,
                    maintenanceLogId: id
                }
            });
        }


        // if (scheduledTaskId && scheduledTaskStatus && scheduledTaskStatus == "PENDING") {
        //     {
        //         const equipmentStatus = (await prisma.Equipment.findUnique({
        //             where: { id: equipmentId },
        //             select: {
        //                 operationStatus: true
        //             }
        //         }))

        //         if (equipmentStatus == "MAINTENANCE_REQUIRED") {
        //             const equipmentUpdate = await prisma.Equipment.update({
        //                 where: {
        //                     id: equipmentId
        //                 },
        //                 data: {
        //                     operationStatus: "OPERATIONAL"
        //                 }
        //             });
        //         }
        //     }

        //     return res.status(200).json({
        //         a: "success"
        //     });

        // }
    } catch (error) {
        console.error('Error in /addEquipment route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;