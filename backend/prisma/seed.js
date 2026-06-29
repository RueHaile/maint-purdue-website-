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
            building: "Engineering Hall",
            campus: "Main Campus",
            equipment: {
                create: [
                    {
                        equipmentName: "Ultimaker S5 3D Printer",
                        overview: "Dual-extrusion FDM 3D printer for PLA, ABS, and Nylon prototyping.",
                        operationStatus: OperationStatus.OPERATIONAL,
                        dateAcquired: new Date("2024-03-15"),
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Clean print bed and calibrate build plate",
                                    maintenanceInterval: 7,
                                    notes: "Use isopropyl alcohol for cleaning.",
                                    scheduledTask: new Date("2026-06-25"), // Explicit scheduled date
                                },
                                {
                                    maintenanceTask: "Lubricate linear rails",
                                    maintenanceInterval: 30,
                                    scheduledTask: new Date("2026-07-15"), // Explicit scheduled date
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { description: "Replaced 0.4mm AA print core on Ultimaker." }
                            ]
                        }
                    },
                    {
                        equipmentName: "Epilog Fusion Pro 48 Laser Cutter",
                        overview: "120W CO2 laser cutter for acrylic, wood, and anodized aluminum.",
                        operationStatus: OperationStatus.LIMITED,
                        dateAcquired: new Date("2023-08-22"),
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Clean laser optics and exhaust filter",
                                    maintenanceInterval: 3,
                                    notes: "Check mirror alignment after cleaning.",
                                    scheduledTask: new Date("2026-06-23"), // Explicit scheduled date
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { description: "Mirrors cleaned. Focused lens alignment is slightly off, causing minor power drop." }
                            ]
                        }
                    }
                ]
            }
        },
    });

    await prisma.lab.create({
        data: {
            name: "Woodshop and Fabrication",
            building: "Innovation Center",
            campus: "Main Campus",
            equipment: {
                create: [
                    {
                        equipmentName: "ShopBot Alpha CNC Router",
                        overview: "Large format router for wood, soft metals, and plastics.",
                        operationStatus: OperationStatus.DOWN,
                        dateAcquired: new Date("2022-11-05"),
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Collet and spindle inspection",
                                    maintenanceInterval: 14,
                                    notes: "Replace collet if signs of wear are present.",
                                    scheduledTask: new Date("2026-07-01"), // Explicit scheduled date
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { description: "Emergency stop triggered during operation. Spindle motor axis binding detected. Awaiting technician repair." }
                            ]
                        }
                    }
                ]
            }
        },
    });

    await prisma.lab.create({
        data: {
            name: "Analytical Chemistry Lab",
            building: "Science Center",
            campus: "North Campus",
            equipment: {
                create: [
                    {
                        equipmentName: "Agilent GC/MS System",
                        overview: "Gas chromatograph mass spectrometer for organic compound analysis.",
                        operationStatus: OperationStatus.MAINTENANCE_REQUIRED,
                        dateAcquired: new Date("2021-05-19"),
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Ion source cleaning and filament swap",
                                    maintenanceInterval: 90,
                                    notes: "Requires high-vacuum pump-down cycle afterward.",
                                    scheduledTask: new Date("2026-08-15"), // Explicit scheduled date
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { description: "Background noise calibration failure detected. Filament 1 burnt out; switching to Backup Filament 2 recommended." }
                            ]
                        }
                    },
                    {
                        equipmentName: "Fume Hood 04",
                        overview: "Constant air volume chemical exhaust hood with digital sash monitoring.",
                        operationStatus: OperationStatus.OPERATIONAL,
                        dateAcquired: new Date("2020-01-10"),
                        maintenanceConfigs: {
                            create: [
                                {
                                    maintenanceTask: "Face velocity calibration test",
                                    maintenanceInterval: 365,
                                    notes: "Must maintain minimum 100 FPM at standard sash opening.",
                                    scheduledTask: new Date("2027-01-10"), // Explicit scheduled date
                                }
                            ]
                        },
                        maintenanceLogs: {
                            create: [
                                { description: "Annual sash safety certification passed. Sticker applied." }
                            ]
                        }
                    }
                ]
            }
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
