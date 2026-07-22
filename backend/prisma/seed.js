import { PrismaClient, PrivilegeLevel, OperationStatus, CompletionStatus, ArchiveStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    await prisma.incidentReport.deleteMany({});
    await prisma.maintenanceLog.deleteMany({});
    await prisma.scheduledTask.deleteMany({});
    await prisma.maintenanceConfig.deleteMany({});
    await prisma.equipment.deleteMany({});
    await prisma.lab.deleteMany({});
    await prisma.user.deleteMany({});

    const hashedPassword = await bcrypt.hash('Makerspace2026!', 10);

    const admin = await prisma.user.create({
        data: {
            email: 'admin@makerspace.edu',
            password: hashedPassword,
            role: PrivilegeLevel.ADMIN,
            archivedStatus: ArchiveStatus.Active,
        },
    });

    const mentor = await prisma.user.create({
        data: {
            email: 'mentor.jane@makerspace.edu',
            password: hashedPassword,
            role: PrivilegeLevel.PEER_MENTOR,
            archivedStatus: ArchiveStatus.Active,
        },
    });

    const student = await prisma.user.create({
        data: {
            email: 'student.bob@makerspace.edu',
            password: hashedPassword,
            role: PrivilegeLevel.STUDENT,
            archivedStatus: ArchiveStatus.Active,
        },
    });

    const PrintLab3d = await prisma.lab.create({
        data: {
            name: 'Rapid Prototyping & 3D Printing Lab',
            archivedStatus: ArchiveStatus.Active,
            userDefinedDataFields: { roomNumber: 'Room 204', maxCapacity: 25 },
        },
    });

    const woodshop = await prisma.lab.create({
        data: {
            name: 'Woodworking & CNC Shop',
            archivedStatus: ArchiveStatus.Active,
            userDefinedDataFields: { roomNumber: 'Basement B10', dustExtractionSystem: true },
        },
    });

    const prusaPrinter = await prisma.equipment.create({
        data: {
            name: 'Prusa i3 MK3S+ #1',
            operationStatus: OperationStatus.OPERATIONAL,
            archivedStatus: ArchiveStatus.Active,
            labId: PrintLab3d.id,
            userDefinedDataFields: { nozzleDiameterMm: 0.4, filamentType: 'PLA' },
        },
    });

    const cncRouter = await prisma.equipment.create({
        data: {
            name: 'ShopBot PRSalpha CNC',
            operationStatus: OperationStatus.MAINTENANCE_REQUIRED,
            archivedStatus: ArchiveStatus.Active,
            labId: woodshop.id,
            userDefinedDataFields: { bedSize: '4x8 feet', spindleHp: 5.0 },
        },
    });

    const prusaConfig = await prisma.maintenanceConfig.create({
        data: {
            name: 'Monthly 3D Printer Calibration & Cleaning',
            archivedStatus: ArchiveStatus.Active,
            equipmentId: prusaPrinter.id,
            userDefinedDataFields: { estimatedDurationMinutes: 30 },
        },
    });

    const cncConfig = await prisma.maintenanceConfig.create({
        data: {
            name: 'Weekly Spindle & Collet Inspection',
            archivedStatus: ArchiveStatus.Active,
            equipmentId: cncRouter.id,
            userDefinedDataFields: { safetyChecklistRequired: true },
        },
    });

    const pendingTaskPrusa = await prisma.scheduledTask.create({
        data: {
            taskName: 'Calibrate Z-axis & clean print bed',
            status: CompletionStatus.PENDING,
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            archivedStatus: ArchiveStatus.Active,
            configId: prusaConfig.id,
        },
    });

    const completedTaskCNC = await prisma.scheduledTask.create({
        data: {
            taskName: 'Grease linear rails',
            status: CompletionStatus.COMPLETED,
            dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            statusUpdatedAt: new Date(),
            archivedStatus: ArchiveStatus.Active,
            configId: cncConfig.id,
        },
    });

    await prisma.equipment.update({
        where: { id: prusaPrinter.id },
        data: { upcomingScheduledTaskId: pendingTaskPrusa.id },
    });

    await prisma.maintenanceLog.create({
        data: {
            title: 'Completed linear rail greasing on ShopBot',
            archivedStatus: ArchiveStatus.Active,
            equipmentId: cncRouter.id,
            userId: mentor.id,
            scheduledTaskId: completedTaskCNC.id,
            userDefinedDataFields: { greaseTypeUsed: 'Lithium Premium', notes: 'Rails were dry but no signs of scoring.' },
        },
    });

    await prisma.incidentReport.create({
        data: {
            title: 'Extruder jam caused minor filament burn smell',
            archivedStatus: ArchiveStatus.Active,
            equipmentId: prusaPrinter.id,
            userId: student.id,
            userDefinedDataFields: { severity: 'Low', hotendTempCelsius: 215 },
        },
    });
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error(e);
        await prisma.$disconnect();
        process.exit(1);
    });