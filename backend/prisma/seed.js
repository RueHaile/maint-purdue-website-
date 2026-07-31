import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    await prisma.incidentReport.deleteMany({});
    await prisma.maintenanceLog.deleteMany({});
    await prisma.scheduledTask.deleteMany({});
    await prisma.configuration.deleteMany({});
    await prisma.equipment.deleteMany({});
    await prisma.lab.deleteMany({});
    await prisma.user.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const adminUser = await prisma.user.create({
        data: {
            email: 'admin@purdue.edu',
            password: hashedPassword,
            fullName: 'Alex Administrator',
            studentId: 'A00000001',
            role: 'ADMIN',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser = await prisma.user.create({
        data: {
            email: 'student@purdue.edu',
            password: hashedPassword,
            fullName: 'Sam Student',
            studentId: 'A00000002',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    const peerMentorUser = await prisma.user.create({
        data: {
            email: 'peermentor@purdue.edu',
            password: hashedPassword,
            fullName: 'Priya Mentor',
            studentId: 'A00000003',
            role: 'PEER_MENTOR',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser2 = await prisma.user.create({
        data: {
            email: 'student2@purdue.edu',
            password: hashedPassword,
            fullName: 'Jordan Learner',
            studentId: 'A00000004',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser3 = await prisma.user.create({
        data: {
            email: 'student3@purdue.edu',
            password: hashedPassword,
            fullName: 'Riley Scholar',
            studentId: 'A00000005',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    const adminUser2 = await prisma.user.create({
        data: {
            email: 'admin2@purdue.edu',
            password: hashedPassword,
            fullName: 'Morgan Overseer',
            studentId: 'A00000006',
            role: 'ADMIN',
            archiveStatus: 'ACTIVE',
        },
    });

    // Pool of users whose activity gets spread across the seeded maintenance logs
    // so the admin "Users" view has more than two people to browse.
    const allUsers = [adminUser, studentUser, peerMentorUser, studentUser2, studentUser3, adminUser2];

    const rapidPrototypingLab = await prisma.lab.create({
        data: {
            name: 'Rapid Prototyping Lab',
            userDefinedDataFields: { building: 'Potter Engineering Center', room: '118' },
            archiveStatus: 'ACTIVE',
        },
    });

    const woodshopLab = await prisma.lab.create({
        data: {
            name: 'Woodshop & Fabrication Lab',
            userDefinedDataFields: { building: 'Armstrong Hall', room: '012' },
            archiveStatus: 'ACTIVE',
        },
    });

    const electronicsLab = await prisma.lab.create({
        data: {
            name: 'Electronics & PCB Lab',
            userDefinedDataFields: { building: 'WALC', room: '204' },
            archiveStatus: 'ACTIVE',
        },
    });

    const equipmentList = [
        await prisma.equipment.create({
            data: {
                name: 'Prusa MK4 3D Printer',
                labId: rapidPrototypingLab.id,
                operationStatus: 'OPERATIONAL',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Prusa', model: 'MK4', buildVolume: '250x210x220mm' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'Epilog Helix Laser Cutter',
                labId: rapidPrototypingLab.id,
                operationStatus: 'OPERATIONAL',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Epilog', wattage: '60W', bedSize: '24x18in' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'X-Carve Pro CNC Router',
                labId: rapidPrototypingLab.id,
                operationStatus: 'LIMITED',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Inventables', workArea: '4x4ft', spindlePower: '2HP' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'SawStop Professional Table Saw',
                labId: woodshopLab.id,
                operationStatus: 'OPERATIONAL',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'SawStop', bladeSize: '10in', safetySystem: 'Active' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'Laguna 1412 Band Saw',
                labId: woodshopLab.id,
                operationStatus: 'OPERATIONAL',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Laguna', throatCapacity: '14in', motorHP: '1.75HP' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'Jet Edge Sander',
                labId: woodshopLab.id,
                operationStatus: 'MAINTENANCE_REQUIRED',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Jet', beltSize: '6x48in', discSize: '12in' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'Weller WT81 Station',
                labId: electronicsLab.id,
                operationStatus: 'OPERATIONAL',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Weller', powerOutput: '95W', tempRange: '150-450C' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'Keysight Digital Multimeter',
                labId: electronicsLab.id,
                operationStatus: 'OPERATIONAL',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Keysight', resolution: '6.5 digit', category: 'CAT II 600V' },
            },
        }),
        await prisma.equipment.create({
            data: {
                name: 'Rigol DC Power Supply',
                labId: electronicsLab.id,
                operationStatus: 'DOWN',
                archiveStatus: 'ACTIVE',
                userDefinedDataFields: { manufacturer: 'Rigol', channels: '3', maxVoltage: '30V' },
            },
        })
    ];

    let taskCounter = 1;
    let logUserCursor = 0;
    let incidentUserCursor = 0;

    // Each equipment's three configs get a different recurring cadence, to show
    // off the interval flexibility (hours/days/weeks/months all supported).
    const scheduleSpecs = [
        { intervalValue: 30, intervalUnit: 'DAYS' },
        { intervalValue: 2, intervalUnit: 'WEEKS' },
        { intervalValue: 6, intervalUnit: 'MONTHS' },
    ];

    let isFirstEquipment = true;

    for (const eq of equipmentList) {
        const configs = [];
        for (let i = 1; i <= 3; i++) {
            const spec = scheduleSpecs[i - 1];
            const startDate = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
            const config = await prisma.configuration.create({
                data: {
                    name: `${eq.name} - Config Profile ${i}`,
                    equipmentId: eq.id,
                    archiveStatus: 'ACTIVE',
                    userDefinedDataFields: { profileId: i, mode: `Mode-${i}`, preset: `Standard-${i}` },
                    startDate,
                    intervalValue: spec.intervalValue,
                    intervalUnit: spec.intervalUnit,
                },
            });
            configs.push(config);
        }

        const tasks = [];
        for (let i = 0; i < 3; i++) {
            // The first equipment's second task is deliberately left overdue so
            // the lazy MAINTENANCE_REQUIRED escalation has something to catch
            // as soon as its equipment page is loaded.
            const overdueDemo = isFirstEquipment && i === 1;
            const dueDate = overdueDemo
                ? new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
                : new Date(Date.now() + (i + 1) * 7 * 24 * 60 * 60 * 1000);

            const task = await prisma.scheduledTask.create({
                data: {
                    taskName: `${eq.name} - Scheduled Task ${i + 1} (#${taskCounter++})`,
                    status: i === 0 ? 'COMPLETED' : 'PENDING',
                    dueDate,
                    configId: configs[i].id,
                    archiveStatus: 'ACTIVE',
                },
            });
            tasks.push(task);
        }
        isFirstEquipment = false;

        await prisma.equipment.update({
            where: { id: eq.id },
            data: { upcomingScheduledTaskId: tasks[1].id },
        });

        for (let i = 0; i < 3; i++) {
            await prisma.maintenanceLog.create({
                data: {
                    title: `${eq.name} - Maintenance Log ${i + 1}`,
                    equipmentId: eq.id,
                    userId: allUsers[logUserCursor++ % allUsers.length].id,
                    scheduledTaskId: tasks[i].id,
                    configId: configs[i].id,
                    archiveStatus: 'ACTIVE',
                    userDefinedDataFields: { logNumber: i + 1, statusChecked: 'Passed', durationMinutes: (i + 1) * 15 },
                },
            });
        }

        for (let i = 0; i < 3; i++) {
            await prisma.incidentReport.create({
                data: {
                    title: `${eq.name} - Incident Report ${i + 1}`,
                    equipmentId: eq.id,
                    userId: allUsers[incidentUserCursor++ % allUsers.length].id,
                    archiveStatus: 'ACTIVE',
                    userDefinedDataFields: { incidentNum: i + 1, severity: i === 2 ? 'High' : 'Low', notes: 'Routine check flag' },
                },
            });
        }
    }

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser2.id,
            labId: woodshopLab.id,
            reviewingAdminId: adminUser.id,
            status: 'PENDING',
        },
    });

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser3.id,
            labId: electronicsLab.id,
            reviewingAdminId: adminUser2.id,
            status: 'DENIED',
            reviewedAt: new Date(),
        },
    });

    console.log('Maker Space database seeded successfully.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });