import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Spreads seeded activity across real calendar days instead of everything
// landing at the exact instant the seed script ran.
function daysAgo(n) {
    return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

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

    const peerMentorUser2 = await prisma.user.create({
        data: {
            email: 'peermentor2@purdue.edu',
            password: hashedPassword,
            fullName: 'Jamie Peer',
            studentId: 'A00000007',
            role: 'PEER_MENTOR',
            archiveStatus: 'ACTIVE',
        },
    });

    const peerMentorUser3 = await prisma.user.create({
        data: {
            email: 'peermentor3@purdue.edu',
            password: hashedPassword,
            fullName: 'Casey Guide',
            studentId: 'A00000008',
            role: 'PEER_MENTOR',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser4 = await prisma.user.create({
        data: {
            email: 'student4@purdue.edu',
            password: hashedPassword,
            fullName: 'Taylor Fixit',
            studentId: 'A00000009',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser5 = await prisma.user.create({
        data: {
            email: 'student5@purdue.edu',
            password: hashedPassword,
            fullName: 'Morgan Pupil',
            studentId: 'A00000010',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    const studentUser6 = await prisma.user.create({
        data: {
            email: 'student6@purdue.edu',
            password: hashedPassword,
            fullName: 'Drew Freshman',
            studentId: 'A00000011',
            role: 'STUDENT',
            archiveStatus: 'ACTIVE',
        },
    });

    // Pool of users whose activity gets spread across the seeded maintenance logs
    // so the admin "Users" view has more than two people to browse.
    const allUsers = [
        adminUser, studentUser, peerMentorUser, studentUser2, studentUser3, adminUser2,
        peerMentorUser2, peerMentorUser3, studentUser4, studentUser5, studentUser6,
    ];

    // Wires up whatever Discord webhook is configured in the environment so
    // that seeding this lab produces a real, working notification target for
    // local testing.
    const rapidPrototypingLab = await prisma.lab.create({
        data: {
            name: 'Rapid Prototyping Lab',
            userDefinedDataFields: { building: 'Potter Engineering Center', room: '118' },
            archiveStatus: 'ACTIVE',
            discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL || null,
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
                operationStatus: 'MAINTENANCE_REQUIRED_LIMITED',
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

    // Base day-offsets (most recent last) that logs/incidents get created at,
    // shifted a bit per equipment so seeded activity reads as having happened
    // over real time rather than all piling up on the day the seed ran.
    const logDaysAgoBase = [58, 39, 21, 6];
    const incidentDaysAgoBase = [75, 33, 14, 2];

    let eqIndex = 0;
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

        // 4 logs per equipment: the first 3 tie back to a scheduled task/config
        // (one per config, matching scheduleSpecs), the 4th is general
        // maintenance not tied to anything, since that's a real usage pattern.
        const severities = ['Low', 'Medium', 'High'];
        for (let i = 0; i < 4; i++) {
            await prisma.maintenanceLog.create({
                data: {
                    title: `${eq.name} - Maintenance Log ${i + 1}`,
                    equipmentId: eq.id,
                    userId: allUsers[logUserCursor++ % allUsers.length].id,
                    ...(i < 3 && { scheduledTaskId: tasks[i].id, configId: configs[i].id }),
                    archiveStatus: 'ACTIVE',
                    createdAt: daysAgo(logDaysAgoBase[i] + eqIndex * 3),
                    userDefinedDataFields: { logNumber: i + 1, statusChecked: 'Passed', durationMinutes: (i + 1) * 15 },
                },
            });
        }

        for (let i = 0; i < 4; i++) {
            await prisma.incidentReport.create({
                data: {
                    title: `${eq.name} - Incident Report ${i + 1}`,
                    equipmentId: eq.id,
                    userId: allUsers[incidentUserCursor++ % allUsers.length].id,
                    archiveStatus: 'ACTIVE',
                    createdAt: daysAgo(incidentDaysAgoBase[i] + eqIndex * 3),
                    userDefinedDataFields: { incidentNum: i + 1, severity: severities[i % severities.length], notes: 'Routine check flag' },
                },
            });
        }
        eqIndex++;
    }

    // Each admin builds their own peer mentor application form — the
    // applicant fills whichever admin's form they picked when applying.
    const adminUserFields = await Promise.all([
        prisma.peerMentorApplicationField.create({
            data: { adminId: adminUser.id, label: 'Why do you want to be a peer mentor?', fieldType: 'TEXTAREA', required: true, order: 0 },
        }),
        prisma.peerMentorApplicationField.create({
            data: { adminId: adminUser.id, label: 'Relevant experience', fieldType: 'TEXTAREA', required: false, order: 1 },
        }),
        prisma.peerMentorApplicationField.create({
            data: { adminId: adminUser.id, label: 'Hours available per week', fieldType: 'NUMBER', required: true, order: 2 },
        }),
    ]);

    const adminUser2Fields = await Promise.all([
        prisma.peerMentorApplicationField.create({
            data: { adminId: adminUser2.id, label: 'Describe your experience with this lab\'s equipment', fieldType: 'TEXTAREA', required: true, order: 0 },
        }),
        prisma.peerMentorApplicationField.create({
            data: { adminId: adminUser2.id, label: 'Preferred shift', fieldType: 'SELECT', required: true, options: 'Morning, Afternoon, Evening', order: 1 },
        }),
    ]);

    // Answers are snapshotted as {fieldId, label, fieldType, value} — the
    // same shape the real application route builds — so the review UI can
    // render them without a live join back to PeerMentorApplicationField.
    const snapshotResponses = (fields, values) =>
        fields.map((field, i) => ({ fieldId: field.id, label: field.label, fieldType: field.fieldType, value: values[i] }));

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser2.id,
            labId: woodshopLab.id,
            reviewingAdminId: adminUser.id,
            status: 'PENDING',
            responses: snapshotResponses(adminUserFields, [
                'I love helping other students learn to use the woodshop safely.',
                'Two years on the high school stage crew building sets.',
                '6',
            ]),
        },
    });

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser3.id,
            labId: electronicsLab.id,
            reviewingAdminId: adminUser2.id,
            status: 'DENIED',
            reviewedAt: new Date(),
            responses: snapshotResponses(adminUser2Fields, [
                'Only basic soldering experience so far.',
                'Evening',
            ]),
        },
    });

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser4.id,
            labId: rapidPrototypingLab.id,
            reviewingAdminId: adminUser.id,
            status: 'APPROVED',
            reviewedAt: new Date(),
            responses: snapshotResponses(adminUserFields, [
                'I want to help other makers get comfortable with the 3D printers.',
                'Built and maintained a personal Prusa printer for two years.',
                '10',
            ]),
        },
    });

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser5.id,
            labId: electronicsLab.id,
            reviewingAdminId: adminUser2.id,
            status: 'PENDING',
            responses: snapshotResponses(adminUser2Fields, [
                'Comfortable with multimeters, oscilloscopes, and PCB rework.',
                'Morning',
            ]),
        },
    });

    await prisma.peerMentorApplication.create({
        data: {
            applicantId: studentUser6.id,
            labId: woodshopLab.id,
            reviewingAdminId: adminUser.id,
            status: 'PENDING',
            responses: snapshotResponses(adminUserFields, [
                'I want to give back after all the help I got as a freshman.',
                'None yet, but eager to learn.',
                '4',
            ]),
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