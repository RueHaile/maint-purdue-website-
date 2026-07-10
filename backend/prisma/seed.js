import { PrismaClient, OperationStatus, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { recalculateEquipmentMaintenanceDates } from "../src/utils/maintenanceSchedule.js";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "password123";
const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const userData = [
  {
    name: "Alex Admin",
    email: "admin@purdue.edu",
    password: demoPasswordHash,
    role: Role.ADMIN,
  },
  {
    name: "Morgan Mentor",
    email: "mentor@purdue.edu",
    password: demoPasswordHash,
    role: Role.PEER_MENTOR,
  },
  {
    name: "Sam Student",
    email: "student@purdue.edu",
    password: demoPasswordHash,
    role: Role.STUDENT,
  },
];

async function main() {
    // Clear out existing data using a transaction to prevent foreign key constraint issues
    await prisma.$transaction([
        prisma.statusHistory.deleteMany({}),
        prisma.issueReport.deleteMany({}),
        prisma.maintenanceLog.deleteMany({}),
        prisma.maintenanceConfig.deleteMany({}),
        prisma.equipment.deleteMany({}),
        prisma.lab.deleteMany({}),
        prisma.post.deleteMany({}),
        prisma.user.deleteMany({}),
    ]);

    for (const user of userData) {
        await prisma.user.create({ data: user });
    }

    // 1. Rapid Prototyping Lab
    await prisma.lab.create({
        data: {
            name: "Rapid Prototyping Lab",
            userDefinedDataFields: { building: "Engineering Hall", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Ultimaker S5 3D Printer",
                        overview: "Dual-extrusion FDM 3D printer for PLA, ABS, and Nylon prototyping.",
                        dateAcquired: new Date("2024-03-15"),
                        operationStatus: OperationStatus.OPERATIONAL,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Print Bed Calibration",
                                    intervalValue: 1,
                                    intervalUnit: "WEEK",
                                    startDate: new Date("2024-03-15"),
                                    userDefinedDataFields: { notes: "Use isopropyl alcohol for cleaning." },
                                    scheduledTasks: {
                                        create: [
                                            {
                                                maintenanceTask: "Clean print bed and calibrate build plate",
                                                completionStatus: "PENDING"
                                            }
                                        ]
                                    }
                                },
                                {
                                    configName: "Linear Rail Lubrication",
                                    intervalValue: 1,
                                    intervalUnit: "MONTH",
                                    startDate: new Date("2024-03-15"),
                                    userDefinedDataFields: {},
                                    scheduledTasks: {
                                        create: [
                                            {
                                                maintenanceTask: "Lubricate linear rails",
                                                completionStatus: "PENDING"
                                            }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    workPerformed: "Replaced 0.4mm AA print core on Ultimaker.",
                                    performedBy: "Alex Admin",
                                    maintenanceDate: daysAgo(3),
                                    notes: null,
                                }
                            ]
                        }
                    },
                    {
                        equipmentName: "Epilog Fusion Pro 48 Laser Cutter",
                        overview: "120W CO2 laser cutter for acrylic, wood, and anodized aluminum.",
                        dateAcquired: new Date("2023-08-22"),
                        operationStatus: OperationStatus.LIMITED,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Optics Maintenance",
                                    intervalValue: 72,
                                    intervalUnit: "HOUR", // deliberately overdue below
                                    startDate: new Date("2023-08-22"),
                                    userDefinedDataFields: { notes: "Check mirror alignment after cleaning." },
                                    scheduledTasks: {
                                        create: [
                                            {
                                                maintenanceTask: "Clean laser optics and exhaust filter",
                                                completionStatus: "PENDING"
                                            }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    workPerformed: "Mirrors cleaned.",
                                    performedBy: "Morgan Mentor",
                                    maintenanceDate: daysAgo(10), // 10 days ago, interval is 3 days -> overdue
                                    notes: "Focused lens alignment is slightly off, causing minor power drop.",
                                }
                            ]
                        }
                    }
                ]
            }
        }
    });

    // 2. Woodshop and Fabrication Lab
    await prisma.lab.create({
        data: {
            name: "Woodshop and Fabrication",
            userDefinedDataFields: { building: "Innovation Center", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "ShopBot Alpha CNC Router",
                        overview: "Large format router for wood, soft metals, and plastics.",
                        dateAcquired: new Date("2022-11-05"),
                        operationStatus: OperationStatus.DOWN,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Spindle Inspection",
                                    intervalValue: 2,
                                    intervalUnit: "WEEK",
                                    startDate: new Date("2022-11-05"),
                                    userDefinedDataFields: { notes: "Replace collet if signs of wear are present." },
                                    scheduledTasks: {
                                        create: [
                                            {
                                                maintenanceTask: "Collet and spindle inspection",
                                                completionStatus: "PENDING"
                                            }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    workPerformed: "Emergency stop triggered during operation.",
                                    performedBy: "Alex Admin",
                                    maintenanceDate: daysAgo(1),
                                    notes: "Spindle motor axis binding detected. Awaiting technician repair.",
                                }
                            ]
                        }
                    },
                    {
                        // Deliberately has no MaintenanceConfig at all, to exercise the
                        // "No schedule configured" dashboard/calendar case.
                        equipmentName: "Drill Press 3",
                        overview: "Bench-mounted drill press for wood and soft metal.",
                        dateAcquired: new Date("2019-09-01"),
                        operationStatus: OperationStatus.OPERATIONAL,
                    }
                ]
            }
        }
    });

    // 3. Analytical Chemistry Lab
    await prisma.lab.create({
        data: {
            name: "Analytical Chemistry Lab",
            userDefinedDataFields: { building: "Science Center", campus: "North Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Agilent GC/MS System",
                        overview: "Gas chromatograph mass spectrometer for organic compound analysis.",
                        dateAcquired: new Date("2021-05-19"),
                        operationStatus: OperationStatus.MAINTENANCE_REQUIRED,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Ion Source Maintenance",
                                    intervalValue: 3,
                                    intervalUnit: "MONTH",
                                    startDate: new Date("2021-05-19"),
                                    userDefinedDataFields: { notes: "Requires high-vacuum pump-down cycle afterward." },
                                    scheduledTasks: {
                                        create: [
                                            {
                                                maintenanceTask: "Ion source cleaning and filament swap",
                                                completionStatus: "PENDING"
                                            }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    workPerformed: "Background noise calibration failure detected.",
                                    performedBy: "Morgan Mentor",
                                    maintenanceDate: daysAgo(5),
                                    notes: "Filament 1 burnt out; switching to Backup Filament 2 recommended.",
                                }
                            ]
                        }
                    },
                    {
                        equipmentName: "Fume Hood 04",
                        overview: "Constant air volume chemical exhaust hood with digital sash monitoring.",
                        dateAcquired: new Date("2020-01-10"),
                        operationStatus: OperationStatus.OPERATIONAL,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Velocity Calibration",
                                    intervalValue: 365,
                                    intervalUnit: "DAY",
                                    startDate: new Date("2020-01-10"),
                                    userDefinedDataFields: { notes: "Must maintain minimum 100 FPM at standard sash opening." },
                                    scheduledTasks: {
                                        create: [
                                            {
                                                maintenanceTask: "Face velocity calibration test",
                                                completionStatus: "PENDING"
                                            }
                                        ]
                                    }
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                {
                                    workPerformed: "Annual sash safety certification passed.",
                                    performedBy: "Alex Admin",
                                    maintenanceDate: daysAgo(20),
                                    notes: "Sticker applied.",
                                }
                            ]
                        }
                    }
                ]
            }
        }
    });

    // Now that every equipment/config/log exists, link each log to a config
    // (the create-nested blocks above can't cross-reference config ids), then
    // recompute lastMaintenanceDate/nextMaintenanceDue the same way the live
    // app does, so seeded data isn't hand-copied and can silently drift.
    const allEquipment = await prisma.equipment.findMany({
        include: { maintenanceConfigs: true, maintenanceLogs: true },
    });

    for (const equipment of allEquipment) {
        if (equipment.maintenanceConfigs.length > 0 && equipment.maintenanceLogs.length > 0) {
            // Attach each equipment's log(s) to its first config so the
            // per-config due-date math in recalculateEquipmentMaintenanceDates
            // has something to compute against.
            const [firstConfig] = equipment.maintenanceConfigs;
            await prisma.maintenanceLog.updateMany({
                where: { id: { in: equipment.maintenanceLogs.map((log) => log.id) } },
                data: { configId: firstConfig.id },
            });
        }
        await recalculateEquipmentMaintenanceDates(prisma, equipment.id);
    }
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
