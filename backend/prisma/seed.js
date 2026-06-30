import { PrismaClient, OperationStatus, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "password123";
const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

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

    await prisma.lab.create({
        data: {
            name: "Rapid Prototyping Lab",
            userDefinedDataFields: { building: "Engineering Hall", campus: "Main Campus" },
            equipment: {
                create: [
                    {
                        equipmentName: "Ultimaker S5 3D Printer",
                        userDefinedDataFields: {
                            overview: "Dual-extrusion FDM 3D printer for PLA, ABS, and Nylon prototyping.",
                            dateAcquired: "2024-03-15" // Moved here since it's not in the Prisma schema
                        },
                        operationStatus: OperationStatus.OPERATIONAL,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Print Bed Calibration",
                                    maintenanceIntervalHours: 168n, // 7 days * 24 hours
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
                                    maintenanceIntervalHours: 720n, // 30 days * 24 hours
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
                                    logName: "Replaced 0.4mm AA print core on Ultimaker.",
                                    userDefinedDataFields: {}
                                }
                            ]
                        }
                    },
                    {
                        equipmentName: "Epilog Fusion Pro 48 Laser Cutter",
                        userDefinedDataFields: {
                            overview: "120W CO2 laser cutter for acrylic, wood, and anodized aluminum.",
                            dateAcquired: "2023-08-22"
                        },
                        operationStatus: OperationStatus.LIMITED,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Optics Maintenance",
                                    maintenanceIntervalHours: 72n, // 3 days * 24 hours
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
                                    logName: "Mirrors cleaned.",
                                    userDefinedDataFields: { notes: "Focused lens alignment is slightly off, causing minor power drop." }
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
                        userDefinedDataFields: {
                            overview: "Large format router for wood, soft metals, and plastics.",
                            dateAcquired: "2022-11-05"
                        },
                        operationStatus: OperationStatus.DOWN,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Spindle Inspection",
                                    maintenanceIntervalHours: 336n, // 14 days * 24 hours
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
                                    logName: "Emergency stop triggered during operation.",
                                    userDefinedDataFields: { details: "Spindle motor axis binding detected. Awaiting technician repair." }
                                }
                            ]
                        }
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
                        userDefinedDataFields: {
                            overview: "Gas chromatograph mass spectrometer for organic compound analysis.",
                            dateAcquired: "2021-05-19"
                        },
                        operationStatus: OperationStatus.MAINTENANCE_REQUIRED,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Ion Source Maintenance",
                                    maintenanceIntervalHours: 2160n, // 90 days * 24 hours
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
                                    logName: "Background noise calibration failure detected.",
                                    userDefinedDataFields: { recommendation: "Filament 1 burnt out; switching to Backup Filament 2 recommended." }
                                }
                            ]
                        }
                    },
                    {
                        equipmentName: "Fume Hood 04",
                        userDefinedDataFields: {
                            overview: "Constant air volume chemical exhaust hood with digital sash monitoring.",
                            dateAcquired: "2020-01-10"
                        },
                        operationStatus: OperationStatus.OPERATIONAL,
                        maintenanceConfigs: {
                            create: [
                                {
                                    configName: "Velocity Calibration",
                                    maintenanceIntervalHours: 8760n, // 365 days * 24 hours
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
                                    logName: "Annual sash safety certification passed.",
                                    userDefinedDataFields: { notes: "Sticker applied." }
                                }
                            ]
                        }
                    }
                ]
            }
        }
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
