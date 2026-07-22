import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    // 1. Clean up existing data to prevent unique constraint violations
    await prisma.incidentReport.deleteMany({});
    await prisma.maintenanceLog.deleteMany({});
    await prisma.scheduledTask.deleteMany({});
    await prisma.configuration.deleteMany({});
    await prisma.equipment.deleteMany({});
    await prisma.lab.deleteMany({});
    await prisma.user.deleteMany({});

    // 2. Create Users
    const adminUser = await prisma.user.create({
        data: {
            email: 'admin@lab.com',
            password: 'hashed_password_here',
            role: 'ADMIN',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser = await prisma.user.create({
        data: {
            email: 'student@lab.com',
            password: 'hashed_password_here',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    // 3. Create Labs
    const chemistryLab = await prisma.lab.create({
        data: {
            name: 'Chemistry Lab A',
            userDefinedDataFields: { building: 'Science Hall', room: '302' },
            archiveStatus: 'ACTIVE',
        },
    });

    const physicsLab = await prisma.lab.create({
        data: {
            name: 'Physics Lab B',
            userDefinedDataFields: { building: 'Einstein Wing', room: '105' },
            archiveStatus: 'ACTIVE',
        },
    });

    // 4. Create Equipment linked to Labs
    const massSpectrometer = await prisma.equipment.create({
        data: {
            name: 'Mass Spectrometer X1',
            labId: chemistryLab.id,
            operationStatus: 'OPERATIONAL',
            archiveStatus: 'ACTIVE',
            userDefinedDataFields: { manufacturer: 'SciCorp', model: '2026-X' },
        },
    });

    const oscilloscope = await prisma.equipment.create({
        data: {
            name: 'Digital Oscilloscope P2',
            labId: physicsLab.id,
            operationStatus: 'LIMITED',
            archiveStatus: 'ACTIVE',
            userDefinedDataFields: { calibrationDue: '2026-12-31' },
        },
    });

    // 5. Create Configurations linked to Equipment
    const chemConfig = await prisma.configuration.create({
        data: {
            name: 'High Sensitivity Mode',
            equipmentId: massSpectrometer.id,
            archiveStatus: 'ACTIVE',
            userDefinedDataFields: { voltage: '5V', pressure: 'low' },
        },
    });

    // 6. Create Scheduled Tasks linked to Configurations
    const calibrationTask = await prisma.scheduledTask.create({
        data: {
            taskName: 'Bi-weekly Calibration Check',
            status: 'PENDING',
            dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            configId: chemConfig.id,
            archiveStatus: 'ACTIVE',
        },
    });

    // Update upcoming scheduled task link on equipment
    await prisma.equipment.update({
        where: { id: massSpectrometer.id },
        data: { upcomingScheduledTaskId: calibrationTask.id },
    });

    // 7. Create Maintenance Logs
    await prisma.maintenanceLog.create({
        data: {
            title: 'Routine Sensor Cleaning',
            equipmentId: massSpectrometer.id,
            userId: adminUser.id,
            scheduledTaskId: calibrationTask.id,
            archiveStatus: 'ACTIVE',
            userDefinedDataFields: { partsReplaced: 'none', durationMinutes: 45 },
        },
    });

    // 8. Create Incident Reports
    await prisma.incidentReport.create({
        data: {
            title: 'Voltage Fluctuations Detected',
            equipmentId: oscilloscope.id,
            userId: studentUser.id,
            archiveStatus: 'ACTIVE',
            userDefinedDataFields: { severity: 'Medium', impact: 'Screen flickers' },
        },
    });

    console.log('Database seeded successfully.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });